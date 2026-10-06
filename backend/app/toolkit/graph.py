"""LangGraph workflow for a merchant-side agent whose PayPal tool calls go through the guard.

    agent -> guard_check -> (human_approval ->) execute -> guard_check ... -> finish

`guard.check` has no side effects, so it is safe in the node before the pause; everything that
changes anything happens in `execute`, after the person answered.
"""

import json
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from typing import Any, Literal, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from app.schemas import RunStatus
from app.store import Store
from app.toolkit.demo import SCENARIOS, custom_calls
from mandatepay_guard import Approval, Guard, GuardPolicy, ToolCall, Verdict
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
    calls: list[dict[str, Any]]
    index: int
    current: dict[str, Any] | None
    approval: dict[str, Any] | None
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


def build_toolkit_graph(deps: ToolkitDeps, checkpointer=None):
    store = deps.store

    async def agent(state: ToolkitState) -> ToolkitState:
        run_id = state["run_id"]
        script = SCENARIOS.get(state.get("scenario") or "")
        try:
            if state.get("custom"):
                calls = custom_calls(state["custom"])
            elif script:
                calls = script["calls"]
            elif deps.planner is None:
                raise RuntimeError("No model is configured for free-form tasks.")
            else:
                calls = (await deps.planner(state["task"]))[:MAX_CALLS]
        except Exception as exc:
            reason = f"The agent could not plan: {str(exc) or type(exc).__name__}"
            return {"status": RunStatus.FAILED.value, "reason": reason, "calls": []}
        store.emit("agent_plan", {"calls": calls}, run_id)
        return {"calls": calls, "index": 0, "results": []}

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
        return {"current": call.model_dump(mode="json")}

    def human_approval(state: ToolkitState) -> ToolkitState:
        # Nothing may come before interrupt(): this node runs again from the top on resume.
        answer = interrupt({"call": state["current"]})
        return {"approval": answer}

    def execute(state: ToolkitState) -> ToolkitState:
        call = ToolCall.model_validate(state["current"])
        answer = state.get("approval")
        approval = None
        if answer:
            # The approval is tied to the call and facts the person was shown.
            approval = Approval(
                approved=answer["approved"],
                approver=answer.get("approver", "operator"),
                note=answer.get("note", ""),
                call_id=call.id,
                facts_id=call.facts_id,
            )
        raw = deps.guard(state["run_id"]).execute(call, approval)
        planned = state["calls"][state["index"]]
        result = {"tool": call.tool, "why": planned.get("why", ""), **_outcome(raw)}
        return {
            "results": [*state.get("results", []), result],
            "index": state["index"] + 1,
            "approval": None,
            "current": None,
        }

    def finish(state: ToolkitState) -> ToolkitState:
        outcomes = [r["outcome"] for r in state.get("results", [])]
        blocked = [r for r in state.get("results", []) if r["outcome"] in ("denied", "rejected")]
        if blocked:
            reason = " ".join(blocked[0]["reasons"])
            return {"status": RunStatus.DENIED.value, "reason": reason}
        if any(o in ("failed", "unknown", "in_progress") for o in outcomes):
            return {"status": RunStatus.FAILED.value, "reason": "A PayPal call did not go through."}
        return {"status": RunStatus.COMPLETED.value}

    def after_agent(state: ToolkitState) -> Literal["guard_check", "finish", "__end__"]:
        if state.get("status") == RunStatus.FAILED.value:
            return END
        return "guard_check" if state["calls"] else "finish"

    def after_check(state: ToolkitState) -> Literal["human_approval", "execute"]:
        verdict = state["current"]["decision"]["verdict"]
        return "human_approval" if verdict == Verdict.REVIEW else "execute"

    def after_execute(state: ToolkitState) -> Literal["guard_check", "finish"]:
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
    graph.add_edge("human_approval", "execute")
    graph.add_conditional_edges("execute", after_execute)
    graph.add_edge("finish", END)
    return graph.compile(checkpointer=checkpointer)
