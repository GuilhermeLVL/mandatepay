"""LangGraph workflow for a merchant-side agent whose PayPal tool calls go through the guard.

    agent -> guard_check -> (human_approval ->) execute -> guard_check ... -> finish

`guard.check` has no side effects, so it is safe in the node before the pause; everything that
changes anything happens in `execute`, after the person answered.
"""

import json
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from typing import Any, Literal, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from app import routing
from app.planner import model_usage
from app.schemas import RunStatus
from app.store import Store
from app.toolkit.demo import SCENARIOS, custom_calls
from mandatepay_guard import Approval, Guard, GuardPolicy, Risk, ToolCall, Verdict
from mandatepay_guard.guard import Runner
from mandatepay_guard.state import GuardState

MAX_CALLS = 6

# Planner for free-form tasks: customer message in, list of {tool, params, why} out.
ToolPlanner = Callable[[str], Awaitable[list[dict[str, Any]]]]


class ToolkitState(TypedDict, total=False):
    run_id: str
    task: str
    scenario: str | None
    custom: dict[str, Any] | None
    # Sent with the request by whoever made it. Read by conditional rules, nothing else.
    fields: dict[str, str]
    calls: list[dict[str, Any]]
    index: int
    current: dict[str, Any] | None
    approval: dict[str, Any] | None
    # Answers collected so far for the call that is waiting, when its route asks for several.
    approvals: list[dict[str, Any]]
    # Every time the waiting call's step was handed to another group, and whether the last
    # answer was one of those.
    forwards: list[dict[str, Any]]
    forwarded: bool
    # A refusal that asks for the task to be fixed and asked again.
    returned: bool
    # What the model that planned reported about itself. Absent when no model planned.
    usage: dict[str, Any]
    # For the record of the run: who or what decided its last action, and its amount.
    decided_by: str
    amount: str | None
    counterparty: str | None
    results: list[dict[str, Any]]
    status: str
    reason: str


@dataclass
class ToolkitDeps:
    store: Store
    api: Runner
    policy: GuardPolicy
    state: GuardState
    planner: ToolPlanner | None = None
    # Customers, groups and conditional rules in force. Read at each check.
    get_routing: Callable[[], routing.Routing] = routing.Routing
    _guards: dict[str, Guard] = field(default_factory=dict)

    def set_policy(self, policy: GuardPolicy) -> None:
        """New rules for runs started from now on; a run already under way keeps its own."""
        self.policy = policy

    def guard(self, run_id: str) -> Guard:
        """One guard per run: the run id is the idempotency scope, so it survives a restart."""
        if run_id not in self._guards:
            self._guards[run_id] = Guard(
                self.api,
                self.policy,
                audit=lambda event, payload: self.store.emit(event, payload, run_id),
                scope=run_id,
                state=self.state,
            )
        return self._guards[run_id]


def _outcome(raw: str) -> dict[str, Any]:
    """Turn what the guard returned into something the console can show."""
    try:
        body = json.loads(raw)
    except ValueError:
        body = None
    if isinstance(body, dict) and body.get("executed") in (False, None) and "tool" in body:
        if body.get("status") in ("denied", "rejected", "failed", "unknown", "in_progress"):
            reasons = body.get("reasons") or [body.get("error", "")]
            return {"outcome": body["status"], "reasons": [r for r in reasons if r]}
    return {"outcome": "executed", "reasons": [], "result": raw[:600]}


def _route(state: "ToolkitState") -> list[dict[str, Any]]:
    """Steps of approval the waiting call needs. A call paused before routing existed has none."""
    return ((state.get("current") or {}).get("routing") or {}).get("route") or []


def build_toolkit_graph(deps: ToolkitDeps, checkpointer=None):
    store = deps.store

    async def agent(state: ToolkitState) -> ToolkitState:
        run_id = state["run_id"]
        script = SCENARIOS.get(state.get("scenario") or "")
        usage = None
        try:
            if state.get("custom"):
                calls = custom_calls(state["custom"])
            elif script:
                calls = script["calls"]
            elif deps.planner is None:
                raise RuntimeError("No model is configured for free-form tasks.")
            else:
                started = time.monotonic()
                # Only a planner that asks a model has something to report about one.
                measured = getattr(deps.planner, "measured", None)
                if measured:
                    calls, said = await measured(state["task"])
                    usage = model_usage(said, started)
                else:
                    calls = await deps.planner(state["task"])
                calls = calls[:MAX_CALLS]
        except Exception as exc:
            reason = f"The agent could not plan: {str(exc) or type(exc).__name__}"
            return {"status": RunStatus.FAILED.value, "reason": reason, "calls": []}
        told = {"usage": usage} if usage else {}
        store.emit("agent_plan", {"calls": calls} | told, run_id)
        return {"calls": calls, "index": 0, "results": []} | told

    def guard_check(state: ToolkitState) -> ToolkitState:
        planned = state["calls"][state["index"]]
        # A typed task is a customer message; a scripted one says whether its own is. The
        # guard traces recipients back to that text.
        script = SCENARIOS.get(state.get("scenario") or "")
        if script:
            untrusted = [script["task"]] if script.get("untrusted") else []
        else:
            untrusted = [state["task"]]
        call = deps.guard(state["run_id"]).check(
            planned["tool"], planned.get("params") or {}, untrusted=untrusted
        )
        current = call.model_dump(mode="json")
        # The conditional rules look at the guard's verdict and may route, refuse or except.
        current["routing"] = routing.assess(
            current, dict(state), store.events(), deps.get_routing(), runs=store.list_runs
        )
        # Rules that only observe: what each would have done, and nothing done.
        for watched in current["routing"].get("observing") or []:
            seen = {"action": call.tool, "base": current["decision"]["verdict"]}
            seen |= {"would": watched["verdict"], "rule": watched["rule"]}
            store.emit("rule_observed", seen, state["run_id"])
        would = current["routing"].get("observed")
        blocked = current["routing"].get("blocked")
        decided_by = current["routing"].get("rule")
        if blocked:
            # An exception that a protection stopped did not decide anything: it is logged as
            # that, so it is never counted as a use of the rule.
            store.emit("rule_blocked", blocked | {"action": call.tool}, state["run_id"])
        if would and (would["verdict"] != current["decision"]["verdict"] or would["route"]):
            seen = {"action": call.tool, "base": current["decision"]["verdict"]}
            seen |= {"would": would["verdict"], "rule": would["rule"]}
            store.emit("rule_observed", seen, state["run_id"])
        elif decided_by and decided_by != (blocked or {}).get("rule"):
            applied = {k: current["routing"][k] for k in ("verdict", "rule", "route")}
            store.emit("rule_applied", applied | {"action": call.tool}, state["run_id"])
        return {"current": current, "approvals": [], "forwards": []}

    def human_approval(state: ToolkitState) -> ToolkitState:
        # Nothing may come before interrupt(): this node runs again from the top on resume.
        answer = interrupt({"call": state["current"]})
        if answer.get("action") == "forward":
            # Nobody decided: the step goes to another group and the run pauses here again.
            route, kept, forwards, entry = routing.hand_over(
                _route(state),
                state.get("approvals") or [],
                state.get("forwards") or [],
                answer["to"],
                answer["by"],
                answer.get("note", ""),
            )
            store.emit("approval_forwarded", entry, state["run_id"])
            current = state["current"]
            routed = (current.get("routing") or {}) | {"route": route}
            return {
                "current": current | {"routing": routed},
                "approvals": kept,
                "forwards": forwards,
                "forwarded": True,
            }
        approvals = [*state.get("approvals", []), answer]
        needed = routing.slots(_route(state))
        if answer["approved"] and needed:
            step = {"approver": answer.get("approver"), "group": needed[len(approvals) - 1]}
            store.emit("approval_recorded", step | {"of": len(needed)}, state["run_id"])
        return {"approval": answer, "approvals": approvals, "forwarded": False}

    def _stopped(call: ToolCall, status: str, reasons: list[str], answer=None) -> str:
        """A call the conditional rules or a person stopped where the guard alone would not."""
        run_id = call_run[call.id]
        store.emit("tool_call_decided", call.model_dump(mode="json", exclude={"untrusted"}), run_id)
        flag = {"returned": True} if answer and answer.get("returned") else {}
        if answer:
            reviewed = {"id": call.id, "approved": False, "approver": answer.get("approver")}
            reviewed |= {"note": answer.get("note", "")} | flag
            store.emit("tool_call_reviewed", reviewed, run_id)
        blocked = {"id": call.id, "tool": call.tool, "status": status, "reasons": reasons}
        blocked |= flag
        store.emit("tool_call_blocked", blocked, run_id)
        return json.dumps({"status": status, "executed": False, "tool": call.tool} | blocked)

    call_run: dict[str, str] = {}

    def execute(state: ToolkitState) -> ToolkitState:
        call = ToolCall.model_validate(state["current"])
        call_run[call.id] = state["run_id"]
        route = state["current"].get("routing") or {}
        answers = state.get("approvals") or []
        last = answers[-1] if answers else None
        base = call.decision.verdict
        if route.get("verdict") == Verdict.DENY and base is not Verdict.DENY:
            raw = _stopped(call, "denied", route["reasons"])
        elif last and last.get("returned"):
            # Sent back to be fixed: it does not run, whatever the base rules made of it.
            note = f"Sent back by {last.get('approver')}: {last.get('note', '').strip()}"
            raw = _stopped(call, "rejected", [note], last)
        elif last and not last["approved"] and base is Verdict.ALLOW:
            # A rule sent to a person something the base policy allows, and they said no.
            note = f"Rejected by {last.get('approver')}. {last.get('note', '')}".strip()
            raw = _stopped(call, "rejected", [note], last)
        else:
            approval = None
            if route.get("exception"):
                # Let through by a rule: recorded as such, never as a person's decision.
                approval = Approval(approved=True, approver=f"rule:{route['rule']['name']}")
            elif last:
                names = [a.get("approver", "operator") for a in answers if a["approved"]]
                approval = Approval(
                    approved=last["approved"],
                    approver=", ".join(names) if last["approved"] else last.get("approver", ""),
                    note=last.get("note", ""),
                )
            if approval:
                # The approval is tied to the call and facts the person was shown.
                approval = approval.model_copy(
                    update={"call_id": call.id, "facts_id": call.facts_id}
                )
            raw = deps.guard(state["run_id"]).execute(call, approval)
        planned = state["calls"][state["index"]]
        result = {"tool": call.tool, "why": planned.get("why", ""), **_outcome(raw)}
        if last and last.get("returned"):
            result["returned"] = True
        decided: ToolkitState = {}
        if call.risk is not Risk.READ:
            people = ", ".join(a.get("approver", "") for a in answers)
            decided = {
                "decided_by": people or "rules",
                "amount": None if call.facts.amount is None else f"{call.facts.amount:.2f}",
                "counterparty": route.get("subject"),
            }
        return {
            "results": [*state.get("results", []), result],
            "index": state["index"] + 1,
            "approval": None,
            "approvals": [],
            "current": None,
            **decided,
        }

    def finish(state: ToolkitState) -> ToolkitState:
        outcomes = [r["outcome"] for r in state.get("results", [])]
        blocked = [r for r in state.get("results", []) if r["outcome"] in ("denied", "rejected")]
        if blocked:
            reason = " ".join(blocked[0]["reasons"])
            flag = {"returned": True} if blocked[0].get("returned") else {}
            return {"status": RunStatus.DENIED.value, "reason": reason} | flag
        if any(o in ("failed", "unknown", "in_progress") for o in outcomes):
            return {"status": RunStatus.FAILED.value, "reason": "A PayPal call did not go through."}
        return {"status": RunStatus.COMPLETED.value}

    def after_agent(state: ToolkitState) -> Literal["guard_check", "finish", "__end__"]:
        if state.get("status") == RunStatus.FAILED.value:
            return END
        return "guard_check" if state["calls"] else "finish"

    def after_check(state: ToolkitState) -> Literal["human_approval", "execute"]:
        verdict = state["current"]["routing"]["verdict"]
        return "human_approval" if verdict == Verdict.REVIEW else "execute"

    def after_human(state: ToolkitState) -> Literal["human_approval", "execute"]:
        if state.get("forwarded"):
            return "human_approval"
        answers = state["approvals"]
        needed = len(routing.slots(_route(state)))
        # One refusal ends it; otherwise keep asking until every step of the route is filled.
        if not answers[-1]["approved"] or len(answers) >= needed:
            return "execute"
        return "human_approval"

    def after_execute(state: ToolkitState) -> Literal["guard_check", "finish"]:
        # A person said no, or sent it back: the run ends there. The calls planned after it
        # are neither asked about nor carried out.
        if state["results"][-1]["outcome"] == "rejected":
            return "finish"
        return "guard_check" if state["index"] < len(state["calls"]) else "finish"

    graph = StateGraph(ToolkitState)
    graph.add_node("agent", agent)
    graph.add_node("guard_check", guard_check)
    graph.add_node("human_approval", human_approval)
    graph.add_node("execute", execute)
    graph.add_node("finish", finish)
    graph.add_edge(START, "agent")
    graph.add_conditional_edges("agent", after_agent)
    graph.add_conditional_edges("guard_check", after_check)
    graph.add_conditional_edges("human_approval", after_human)
    graph.add_conditional_edges("execute", after_execute)
    graph.add_edge("finish", END)
    return graph.compile(checkpointer=checkpointer)
