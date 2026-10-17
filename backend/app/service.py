"""Runtime that drives graph runs and keeps the run table in sync with the checkpoints."""

import asyncio
import json
import logging
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

from langgraph.types import Command

from app import agents, dossier, keys, notify, routing
from app.graph.build import Deps, build_graph, judge_alone
from app.payments import record as record_of
from app.payments.gateway import SETTLED, PaymentError
from app.schemas import (
    ApiKey,
    ApprovalRequest,
    KeyCreate,
    Mandate,
    MandateChanges,
    MandateCreate,
    RunCreate,
    RunStatus,
    SpendIntent,
    ToolkitRunCreate,
    Verdict,
    new_id,
    utcnow,
)
from app.toolkit.graph import ToolkitDeps, build_toolkit_graph  # noqa: E402

log = logging.getLogger(__name__)

_RESUMING = "resuming"
# How often one request may be sent again.
RERUNS = 5
# Why a run ended that was in the middle of its work when the server went down.
STOPPED = "The server stopped while this run was working."


class NoPayment(Exception):
    """The run made no payment, so no provider holds a record of it."""


class RunConflict(Exception):
    pass


class KeyNameTaken(Exception):
    """An active key already has this name."""


class NotYourDecision(Exception):
    """The person answering is not who this step of the route is waiting for."""


class BadAnswer(Exception):
    """An answer that says something this request cannot take."""


def _waiting(run: dict[str, Any]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """The route a run is on, and the approvals it has so far."""
    # A support request keeps its route on the call that stopped; the others, on the run.
    routed = (run.get("current") or {}).get("routing") or run.get("routing") or {}
    return routed.get("route") or [], [a for a in run.get("approvals") or [] if a["approved"]]


def _lowest(approvals: list[dict[str, Any]]) -> Decimal | None:
    """The smallest amount any of these approvals was given for."""
    return min((Decimal(a["amount"]) for a in approvals if a.get("amount")), default=None)


class Runtime:
    settle_interval = 3.0
    settle_attempts = 20

    def __init__(
        self,
        deps: Deps,
        checkpointer,
        toolkit: ToolkitDeps | None = None,
        approval_ttl: timedelta | None = None,
        notifier: notify.Notifier | None = None,
        console_url: str = "",
    ) -> None:
        self.deps = deps
        self.notifier = notifier
        self.console_url = console_url
        # The store is handed over as two readers, called only if a rule tests earlier requests.
        deps.route_payment = lambda intent, decision, fields=None, run_id=None: (
            routing.assess_payment(
                intent,
                decision,
                self.get_routing(),
                fields,
                run_id=run_id,
                events=deps.store.events,
                runs=deps.store.list_runs,
            )
        )
        self.approval_ttl = approval_ttl
        self.store = deps.store
        self.graph = build_graph(deps, checkpointer)
        self.toolkit = toolkit
        if toolkit:
            toolkit.get_routing = self.get_routing
        self.toolkit_graph = build_toolkit_graph(toolkit, checkpointer) if toolkit else None
        self._tasks: set[asyncio.Task] = set()

    # -- mandates ---------------------------------------------------------------
    def create_mandate(self, data: MandateCreate) -> Mandate:
        mandate = Mandate(**data.model_dump())
        mandate.signature = self.deps.signer.sign(mandate)
        self.store.save_mandate(mandate)
        self.store.emit("mandate_created", mandate.model_dump(mode="json"))
        return mandate

    def revoke_mandate(self, mandate_id: str) -> Mandate | None:
        mandate = self.store.get_mandate(mandate_id)
        if mandate is None:
            return None
        mandate.revoked = True
        mandate.signature = self.deps.signer.sign(mandate)
        self.store.save_mandate(mandate)
        self.store.emit("mandate_revoked", {"mandate_id": mandate_id})
        return mandate

    # -- keys -------------------------------------------------------------------
    def create_key(self, data: KeyCreate, by: str) -> tuple[ApiKey, str]:
        """Store a new key and return it with its secret, which is kept nowhere."""
        # The log names a key by its name, so two live keys may not answer to the same one.
        if any(k.name == data.name and k.status() == "active" for k in self.store.list_keys()):
            raise KeyNameTaken(f"There is already an active key named '{data.name}'")
        secret = keys.new_secret()
        now = utcnow()
        key = ApiKey(
            name=data.name,
            prefix=secret[:12],
            last4=secret[-4:],
            hash=keys.digest(secret),
            # In the order the scopes are defined, each once.
            scopes=[s for s in keys.SCOPES if s in data.scopes],
            agent=data.agent,
            created_by=by,
            created_at=now,
            expires_at=now + timedelta(days=data.expires_in_days),
        )
        self.store.save_key(key)
        self.store.emit("key_created", key.summary() | {"by": by})
        return key, secret

    def revoke_key(self, key_id: str, by: str) -> ApiKey | None:
        revoked_now = False

        def revoke(key: ApiKey) -> ApiKey | None:
            nonlocal revoked_now
            if key.revoked_at:
                return None
            revoked_now = True
            return key.model_copy(update={"revoked_at": utcnow()})

        key = self.store.change_key(key_id, revoke)
        if key is not None and revoked_now:
            self.store.emit("key_revoked", key.summary() | {"by": by})
        return key

    # -- customers, groups and conditional rules --------------------------------
    def get_routing(self) -> routing.Routing:
        saved = self.store.get_config("routing")
        return routing.load(saved) if saved else routing.Routing()

    def _stranded(self, doc: routing.Routing) -> str | None:
        """Why saving `doc` would leave a waiting request with nobody to answer it, if so.

        A step is answered by members of its group, read when the answer comes. A group that
        is renamed or removed, or left with fewer people than a waiting step still needs,
        would leave the request to time out. Only what the change makes worse is refused: a
        request that was already short of people does not stand in the way of other edits.
        """
        old = {g.name: set(g.members) for g in self.get_routing().groups}
        new = {g.name: set(g.members) for g in doc.groups}
        found: dict[str, tuple[int, str]] = {}
        for run in self.store.list_runs(RunStatus.AWAITING_APPROVAL):
            route, approvals = _waiting(run)
            at = routing.waiting_stage(route, len(approvals))
            if at is None:
                continue
            index, before = at
            given = {a["approver"] for a in approvals}
            # What each group still owes: the rest of the step that waits, and later steps.
            needed: dict[str, int] = {}
            for stage in route[index:]:
                needed[stage["group"]] = needed.get(stage["group"], 0) + stage["approvals"]
            needed[route[index]["group"]] -= len(approvals) - before
            for group, people in needed.items():
                if group not in old:
                    continue
                left = len(new.get(group, set()) - given)
                if group not in new:
                    why = "which would no longer exist"
                elif left < people and left < len(old[group] - given):
                    why = f"which would have {left} of the {people} people it still needs"
                else:
                    continue
                count, said = found.get(group, (0, why))
                found[group] = (count + 1, said)
                break
        if not found:
            return None
        group, (count, why) = next(iter(found.items()))
        waiting = "1 request is" if count == 1 else f"{count} requests are"
        return (
            f"{waiting} waiting for the {group} group, {why}. Answer or forward what waits first."
        )

    def save_routing(self, doc: routing.Routing, by: str) -> routing.Routing:
        stranded = self._stranded(doc)
        if stranded:
            raise RunConflict(stranded)
        # What is saved was just read and checked whole: nothing in it is unreadable any more.
        doc = doc.model_copy(update={"unreadable": []})
        self.store.set_config("routing", doc.model_dump_json())
        summary = {
            "by": by,
            "groups": {g.name: g.members for g in doc.groups},
            "customers": len(doc.customers),
            "rules": [
                {
                    "name": r.name,
                    "then": r.then,
                    "enabled": r.enabled,
                    "observe": r.observe,
                    "origin": r.origin,
                }
                for r in doc.rules
            ],
        }
        self.store.emit("routing_changed", summary)
        return doc

    # -- registered agents -------------------------------------------------------
    def list_agents(self) -> list[agents.RegisteredAgent]:
        return agents.load(self.store.get_config("agents"))

    def get_agent(self, agent_id: str) -> agents.RegisteredAgent | None:
        return next((a for a in self.list_agents() if a.id == agent_id), None)

    def save_agent(self, agent_id: str, data: agents.AgentSave, by: str) -> agents.RegisteredAgent:
        known = self.list_agents()
        old = next((a for a in known if a.id == agent_id), None)
        more = {"created_at": old.created_at} if old else {}
        agent = agents.RegisteredAgent(id=agent_id, **data.model_dump(), **more)
        # A changed agent keeps its place in the list, which is the order they were added in.
        saved = [agent if a.id == agent_id else a for a in known] if old else [*known, agent]
        self.store.set_config("agents", agents.dump(saved))
        self.store.emit("agent_saved", agent.model_dump(mode="json") | {"by": by})
        return agent

    def remove_agent(self, agent_id: str, by: str) -> agents.RegisteredAgent | None:
        """Take an agent out of the registry. What it asked before stays in the history."""
        known = self.list_agents()
        agent = next((a for a in known if a.id == agent_id), None)
        if agent is None:
            return None
        self.store.set_config("agents", agents.dump([a for a in known if a.id != agent_id]))
        self.store.emit("agent_removed", {"id": agent.id, "name": agent.name, "by": by})
        return agent

    def seed_demo(self) -> None:
        if self.store.get_config("routing") is None:
            self.store.set_config("routing", routing.demo().model_dump_json())
        if self.store.list_mandates():
            return
        self.create_mandate(
            MandateCreate(
                name="Infrastructure agent budget",
                max_per_transaction=Decimal("300"),
                daily_budget=Decimal("400"),
                total_budget=Decimal("1000"),
                auto_approve_below=Decimal("20"),
                allowed_merchants=["datafeed", "cloudhost"],
                expires_at=utcnow() + timedelta(days=30),
            )
        )

    def reset_demo(self, policy, archive_dir: Path) -> None:
        """Back to a first visit: no runs, a fresh budget, the default rules, a new log.

        The log being replaced is written to `archive_dir` first, and the new log opens with an
        entry saying how long the old one was and what its last hash was. Starting over leaves
        a trace; it does not make history disappear.
        """
        if self._tasks:
            raise RunConflict("An agent is still working. Try again in a moment.")
        old = self.store.events()
        archive_dir.mkdir(parents=True, exist_ok=True)
        name = f"audit-{utcnow():%Y%m%dT%H%M%S%f}.json"
        body = {"events": [e.model_dump(mode="json") | {"ts": e.ts.isoformat()} for e in old]}
        (archive_dir / name).write_text(json.dumps(body), encoding="utf-8")
        marker = {
            "previous_entries": len(old),
            "previous_last_hash": old[-1].hash if old else None,
            "archived_to": name,
        }
        self.store.reset()
        if self.toolkit:
            self.toolkit.set_policy(policy)
            self.toolkit._guards.clear()
            for forget in (
                getattr(self.toolkit.state, "clear", None),
                getattr(self.toolkit.api, "reset", None),
            ):
                if forget:
                    forget()
        self.store.emit("demo_reset", marker)
        self.seed_demo()

    def simulate(self, mandate: Mandate, changes: MandateChanges) -> dict[str, Any]:
        """Replay every past intent of a mandate against changed limits. Nothing is saved."""
        candidate = mandate.model_copy(update=changes.model_dump(exclude_none=True))
        rows = []
        for run in reversed(self.store.list_runs()):
            if run.get("mandate_id") != mandate.id or not run.get("intent"):
                continue
            intent = SpendIntent.model_validate(run["intent"])
            rows.append(
                {
                    "run_id": run["id"],
                    "task": run["task"],
                    "merchant_id": intent.merchant_id,
                    "amount": str(intent.amount),
                    "currency": intent.currency,
                    "before": judge_alone(intent, mandate).verdict,
                    "after": judge_alone(intent, candidate).verdict,
                }
            )
        count = lambda key: {v.value: sum(r[key] is v for r in rows) for v in Verdict}  # noqa: E731
        return {
            "total": len(rows),
            "before": count("before"),
            "after": count("after"),
            "runs": rows,
        }

    # -- runs -------------------------------------------------------------------
    def _spawn(self, coro) -> None:
        task = asyncio.create_task(coro)
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

    @staticmethod
    def _started(record: dict[str, Any], started_by: str | None) -> dict[str, Any]:
        """What the log says when a run starts: the request, and the key that sent it if any."""
        return record | {"started_by": started_by} if started_by else record

    def start_run(self, data: RunCreate, started_by: str | None = None) -> dict[str, Any]:
        run_id = new_id("run")
        record = data.model_dump(mode="json")
        run = self.store.create_run(run_id, RunStatus.RUNNING, record)
        self.store.emit("run_started", self._started(record, started_by), run_id)
        self._spawn(self.drive(run_id, {"run_id": run_id, **record}))
        return run

    def start_toolkit_run(
        self, data: ToolkitRunCreate, started_by: str | None = None
    ) -> dict[str, Any]:
        """Start a merchant-side agent run whose PayPal tool calls go through the guard."""
        run_id = new_id("run")
        record = {"kind": "toolkit", **data.model_dump(mode="json")}
        reset = getattr(self.toolkit.api, "reset", None)
        if reset:
            reset()  # simulated dispute and invoice start fresh for each run
        if data.custom:
            # A dispute of its own, so nothing started later changes it under a pending approval.
            record["custom"]["dispute_id"] = self.toolkit.api.add_dispute(
                data.custom.dispute_amount, data.custom.delivered, data.custom.customer_email
            )
        run = self.store.create_run(run_id, RunStatus.RUNNING, record)
        self.store.emit("run_started", self._started(record, started_by), run_id)
        state = {k: v for k, v in record.items() if k != "kind"}
        self._spawn(self.drive(run_id, {"run_id": run_id, **state}))
        return run

    # -- requests of registered agents -------------------------------------------
    # Nothing is executed for these, so there is no graph: a request is judged once, and what
    # is waiting lives in the run table alone. That is what makes it answerable after a restart.
    @staticmethod
    def _sent(agent: agents.RegisteredAgent, data: agents.RequestCreate) -> dict[str, Any]:
        """A request as it is judged and recorded, with the currency it left out filled in."""
        return data.model_dump(mode="json") | {
            "amount": None if data.amount is None else str(data.amount),
            "currency": data.currency or agent.currency,
        }

    def _judge_request(
        self,
        agent: agents.RegisteredAgent,
        data: agents.RequestCreate,
        run_id: str | None = None,
        trace: list[dict[str, Any]] | None = None,
    ) -> tuple[dict[str, Any], dict[str, Any]]:
        """The base verdict on a request, and what the conditional rules made of it."""
        decision = agents.judge(agent, data)
        routed = routing.assess_request(
            self._sent(agent, data),
            decision,
            self.get_routing(),
            trace=trace,
            run_id=run_id,
            events=self.store.events,
            runs=self.store.list_runs,
        )
        return decision, routed

    def preview_request(
        self, agent: agents.RegisteredAgent, data: agents.RequestCreate
    ) -> dict[str, Any]:
        """What would become of a request. Nothing is kept."""
        trace: list[dict[str, Any]] = []
        _, routed = self._judge_request(agent, data, trace=trace)
        answer = {key: routed[key] for key in ("verdict", "reasons", "route", "rule")}
        return answer | {"trace": trace}

    def start_request(
        self,
        agent: agents.RegisteredAgent,
        data: agents.RequestCreate,
        started_by: str | None = None,
        *,
        run_id: str | None = None,
        again: dict[str, Any] | None = None,
        note: str = "",
        identified: bool = True,
    ) -> dict[str, Any]:
        """Judge and record a request. Runs in one go, with no await: two copies of a request
        are therefore judged one after the other, and the second sees the first."""
        run_id = run_id or new_id("run")
        sent = self._sent(agent, data)
        record = {
            "kind": "request",
            **{k: sent[k] for k in ("agent", "action", "summary", "amount", "currency")},
            # Under the names the other kinds of run use, for whoever reads all three alike.
            "task": sent["summary"],
            "counterparty": sent["recipient"],
            "message": sent["message"],
            "fields": sent["fields"],
        }
        # Only what was said: a request that names no cost or earlier run has neither key.
        more = {"usage": sent["usage"], "follows": sent["follows"], "rerun_note": note}
        if again:
            # `again` is the run this one is a copy of, sent by a person and not by the agent.
            # Who stands behind the name is settled now and kept: a key revoked later, or
            # its name taken by a key of someone else, must not change who sent this.
            more |= {
                "rerun_of": again["id"],
                "rerun_by": started_by,
                "rerun_person": self._person(started_by),
            }
        record |= {k: v for k, v in more.items() if v}
        self.store.create_run(run_id, RunStatus.RUNNING, record)
        self.store.emit("run_started", self._started(record, started_by), run_id)
        try:
            decision, routed = self._judge_request(agent, data, run_id)
        except Exception as exc:
            log.exception("request %s could not be judged", run_id)
            self.store.update_run(run_id, RunStatus.FAILED, reason=str(exc))
            self.store.emit("run_failed", {"error": str(exc)}, run_id)
            return self.store.get_run(run_id)
        if again:
            routed = self._held_to(routed, again, started_by, identified)
        action, verdict = sent["action"], routed["verdict"]
        decided = {
            "verdict": verdict,
            "reasons": routed["reasons"],
            "action": action,
            "amount": sent["amount"],
            "currency": sent["currency"],
            "recipient": sent["recipient"],
            "signals": dossier.text_signals(sent["message"]),
        }
        self.store.emit("request_decided", decided, run_id)
        # The same entries the other agents leave about the rules.
        seen = {"action": action, "base": decision["verdict"]}
        for watched in routed.get("observing") or []:
            mark = seen | {"would": watched["verdict"], "rule": watched["rule"]}
            self.store.emit("rule_observed", mark, run_id)
        would, blocked = routed.get("observed"), routed.get("blocked")
        if blocked:
            self.store.emit("rule_blocked", blocked | {"action": action}, run_id)
        if would and (would["verdict"] != decision["verdict"] or would["route"]):
            mark = seen | {"would": would["verdict"], "rule": would["rule"]}
            self.store.emit("rule_observed", mark, run_id)
        elif routed["rule"]:
            applied = {k: routed[k] for k in ("verdict", "rule", "route")}
            self.store.emit("rule_applied", applied | {"action": action}, run_id)

        state: dict[str, Any] = {
            "decision": decision,
            "routing": routed,
            "approvals": [],
            "decided_by": "",
            "reason": " ".join(routed["reasons"]),
        }
        if verdict == Verdict.ALLOW:
            # The one way through with nobody looking: inside the limit, and no rule stopped it.
            self._finish_request(run_id, RunStatus.COMPLETED, state | {"decided_by": "rules"})
        elif verdict == Verdict.DENY:
            self._finish_request(run_id, RunStatus.DENIED, state | {"decided_by": "rules"})
        else:
            state["waiting_since"] = utcnow().isoformat()
            self.store.update_run(run_id, RunStatus.AWAITING_APPROVAL, **state)
            self.store.emit("approval_requested", {"action": action}, run_id)
            if self.notifier:
                self._spawn(self._announce(run_id))
        return self.store.get_run(run_id)

    def _held_to(
        self, routed: dict[str, Any], first: dict[str, Any], by: str | None, identified: bool
    ) -> dict[str, Any]:
        """What judging made of a copy, held to what the request it copies needed.

        A copy is sent by a person, as any agent they pick. It therefore never goes through
        alone, and never with fewer people than the first one was waiting for: sending a
        request again as an agent with a wider limit would otherwise be a way past its route.
        """
        # The route the first one had when it was copied, a forwarded step included.
        before = (first.get("routing") or {}).get("route") or []
        route = routing.at_least(before, routed.get("route") or [])
        if routed["verdict"] == Verdict.DENY:
            # Refused, and nobody is asked. It still carries the route, so that a copy of
            # this copy is held to it: a refusal in the middle of a chain sheds nothing.
            return routed | {"route": route}
        reasons = list(routed["reasons"])
        if routed["verdict"] == Verdict.ALLOW:
            reasons.append(f"Sent again by {by}: it waits for a person.")
        if before and route != (routed.get("route") or []):
            groups = ", then ".join(s["group"] for s in before)
            reasons.append(f"It keeps the approvals the first request needed: {groups}.")
        if identified:
            # Whoever sent it again does not approve it, which can leave a group short. The
            # copy is made all the same: it can be handed to another group, or refused.
            doc, asked = self.get_routing(), {}
            for stage in route:
                asked[stage["group"]] = asked.get(stage["group"], 0) + stage["approvals"]
            for group, people in asked.items():
                left = [m for m in set(doc.members(group)) if not self._same_person(m, by)]
                if len(left) < people:
                    reasons.append(
                        f"The {group} group has too few people left to approve this; "
                        "hand it to another group."
                    )
        return routed | {"verdict": Verdict.REVIEW.value, "reasons": reasons, "route": route}

    def _finish_request(self, run_id: str, status: RunStatus, state: dict[str, Any]) -> None:
        self.store.update_run(run_id, status, **state)
        finished = {"status": status, "reason": state.get("reason")}
        self.store.emit("run_finished", finished, run_id)

    def _answer_request(self, run: dict[str, Any], answer: ApprovalRequest) -> None:
        """One answer to a waiting request: it ends it, hands it on, or asks the next person."""
        run_id = run["id"]
        if answer.action == "forward":
            self._forward_request(run, answer)
            return
        approvals = [*(run.get("approvals") or []), answer.given()]
        needed = routing.slots((run.get("routing") or {}).get("route") or [])
        if not answer.approved:
            back = answer.action == "return"
            reviewed = {"approved": False, "approver": answer.approver, "note": answer.note}
            reviewed |= {"returned": True} if back else {}
            self.store.emit("request_reviewed", reviewed, run_id)
            state = {
                "approvals": approvals,
                "decided_by": answer.approver,
                "reason": f"Rejected by {answer.approver}. {answer.note}".strip(),
            }
            if back:
                # A no that says what to fix. The agent and the console tell it from a plain no.
                state |= {
                    "returned": True,
                    "reason": f"Sent back by {answer.approver}: {answer.note.strip()}",
                }
            self._finish_request(run_id, RunStatus.DENIED, state)
            return
        # A yes to less than was asked. The lowest anyone said is what the yes is for.
        asked, lowest = run.get("amount"), _lowest(approvals)
        less = lowest is not None and asked is not None and lowest < Decimal(asked)
        lower = {"approved_amount": str(lowest)} if less else {}
        if needed:
            step = {"approver": answer.approver, "group": needed[len(approvals) - 1]}
            step |= {"amount": str(answer.amount)} if answer.amount is not None else {}
            self.store.emit("approval_recorded", step | {"of": len(needed)}, run_id)
        if len(approvals) < len(needed):
            # Whoever answers next gets the whole time to answer, as after a hand-over.
            waiting = {"approvals": approvals, "waiting_since": utcnow().isoformat()} | lower
            self.store.update_run(run_id, RunStatus.AWAITING_APPROVAL, **waiting)
            self.store.emit("approval_requested", {"action": run["action"]}, run_id)
            return
        people = ", ".join(a["approver"] for a in approvals)
        reviewed = {"approved": True, "approver": people, "note": answer.note}
        self.store.emit("request_reviewed", reviewed | lower, run_id)
        reason = f"Approved by {people}."
        if less:
            cur = run.get("currency")
            reason = f"Approved by {people} for {lowest} {cur} instead of {asked} {cur}."
        state = {"approvals": approvals, "decided_by": people, "reason": reason} | lower
        self._finish_request(run_id, RunStatus.COMPLETED, state)

    def _forward_request(self, run: dict[str, Any], answer: ApprovalRequest) -> None:
        """Hand the step a request is waiting on to another group. It goes on waiting."""
        run_id = run["id"]
        route, kept, forwards, entry = routing.hand_over(
            (run.get("routing") or {}).get("route") or [],
            run.get("approvals") or [],
            run.get("forwards") or [],
            answer.forward_to,
            answer.approver,
            answer.note,
        )
        state: dict[str, Any] = {
            "routing": (run.get("routing") or {}) | {"route": route},
            "approvals": kept,
            "forwards": forwards,
            # The new group gets the whole time to answer.
            "waiting_since": utcnow().isoformat(),
        }
        if run.get("approved_amount"):
            # An amount said with an approval that was dropped goes with it.
            lowest = _lowest(kept)
            state["approved_amount"] = None if lowest is None else str(lowest)
        self.store.update_run(run_id, RunStatus.AWAITING_APPROVAL, **state)
        self.store.emit("approval_forwarded", entry, run_id)
        self.store.emit("approval_requested", {"action": run["action"]}, run_id)
        if self.notifier:
            self._spawn(self._announce(run_id))

    def may_answer(
        self,
        run: dict[str, Any],
        approver: str,
        *,
        approving: bool = False,
        identified: bool = True,
    ) -> None:
        """Refuse whoever the step this run is waiting on is not for.

        A routed request is answered step by step, each by a different member of the group
        that step belongs to. One with no route is answered by anyone, once. `approving` adds
        what holds for a yes only. `identified` is False where nobody signs in and the name
        is whatever the caller wrote.
        """
        # Whoever sent a request again never approves the copy, at any step and whatever its
        # route: one member of a group could otherwise bring back what a colleague refused
        # and let it through. Without sign-in there is no telling who is who.
        again_by = self._sent_again_by(run)
        if approving and identified and again_by and self._same_person(again_by, approver):
            raise NotYourDecision(
                "The person who sent a request again cannot be the one to approve it"
            )
        route, approvals = _waiting(run)
        needed = routing.slots(route)
        if not needed:
            return
        given = [a["approver"] for a in approvals]
        group = needed[min(len(given), len(needed) - 1)]
        if approver in given:
            raise NotYourDecision(f"{approver} already approved this request")
        # A key is never a member of a group, even when a group lists a name like its own.
        if approver.startswith("key:") or approver not in self.get_routing().members(group):
            raise NotYourDecision(f"This step is for the {group} group")
        index = routing.waiting_stage(route, len(given))[0]
        handed = [f for f in run.get("forwards") or [] if f.get("step") == index]
        if approving and approver in [f.get("by") for f in handed]:
            # Handing a step on says someone else should decide. Choosing the group and then
            # answering as one of it would be picking who approves alongside oneself.
            raise NotYourDecision(f"{approver} handed this step on and cannot approve it")

    def _person(self, name: str | None) -> str | None:
        """Who stands behind a name in the log: for a key, the person who created it."""
        if not name or not name.startswith("key:"):
            return name
        # Newest first, so a name used again after a revocation means the key that holds it.
        key = next((k for k in self.store.list_keys() if f"key:{k.name}" == name), None)
        return key.created_by if key else name

    def _sent_again_by(self, run: dict[str, Any]) -> str | None:
        """The person who sent this copy, as settled when it was made."""
        return run.get("rerun_person") or self._person(run.get("rerun_by"))

    def _same_person(self, one: str | None, other: str | None) -> bool:
        """Whether two names are one person: the same name, or a person and a key of theirs."""
        return one == other or self._person(one) == self._person(other)

    def _check_forward(
        self, run: dict[str, Any], to: str, by: str, identified: bool = True
    ) -> None:
        """Whether the step that is waiting may go to the group `to`. Changes nothing."""
        route, approvals = _waiting(run)
        at = routing.waiting_stage(route, len(approvals))
        index, before = at or (0, 0)
        doc = self.get_routing()
        if to not in [g.name for g in doc.groups]:
            raise BadAnswer(f"There is no group '{to}'")
        if at and route[index]["group"] == to:
            raise BadAnswer(f"This step is already for the {to} group")
        handed = [f for f in run.get("forwards") or [] if f.get("step") == index]
        if len(handed) >= routing.FORWARDS_PER_STEP:
            raise RunConflict(
                f"This step was already forwarded {routing.FORWARDS_PER_STEP} times. "
                "Approve it, reject it or send it back."
            )
        # The step keeps asking for as many people as before, and nobody answers twice: the
        # new group needs that many who have not approved an earlier step, for this step and
        # for any later one that is already theirs. Whoever handed this step on, now or
        # before, is not one of them.
        new = routing.hand_over(route, approvals, [], to, "")[0]
        asked = sum(s["approvals"] for s in new[index:] if s["group"] == to)
        out = {a["approver"] for a in approvals[:before]} | {f.get("by") for f in handed} | {by}
        free = set(doc.members(to)) - out
        if identified and self._sent_again_by(run):
            # Nor is whoever sent the request again, who never approves the copy.
            free = {m for m in free if not self._same_person(m, self._sent_again_by(run))}
        if len(free) < asked:
            raise BadAnswer(
                f"The {to} group has {len(free)} people who can still approve this, "
                f"and it would need {asked}"
            )

    def _check_amount(self, run: dict[str, Any], amount: Decimal) -> None:
        """Whether a request may be approved for `amount` instead of what it asked."""
        if run.get("kind") != "request":
            # This server carries those out itself, with the amount the rules were shown.
            raise RunConflict("Only a request of a registered agent can be approved for less")
        if run.get("amount") is None:
            raise RunConflict("This request names no amount to approve less of")
        if amount > Decimal(run["amount"]):
            raise BadAnswer(
                f"The amount approved cannot be above what was asked "
                f"({run['amount']} {run.get('currency')})"
            )

    def resolve(
        self,
        run_id: str,
        answer: ApprovalRequest,
        *,
        system: bool = False,
        identified: bool = True,
    ) -> None:
        run = self.store.get_run(run_id) or {}
        if not system:
            yes = answer.action == "approve"
            self.may_answer(run, answer.approver, approving=yes, identified=identified)
        if run.get("status") == RunStatus.AWAITING_APPROVAL:
            # Checked whole before anything is touched: an answer that does not fit changes
            # nothing, and the request goes on waiting.
            if answer.action == "forward":
                self._check_forward(run, answer.forward_to, answer.approver, identified)
            if answer.amount is not None:
                self._check_amount(run, answer.amount)
        if not self.store.claim_run(run_id, RunStatus.AWAITING_APPROVAL, _RESUMING):
            raise RunConflict(f"Run '{run_id}' is not awaiting approval")
        if run.get("kind") == "request":
            self._answer_request(run, answer)
            return
        resume = answer.given()
        if answer.action == "forward":
            # The graph holds the route: it is handed over there, and the run pauses again.
            resume = {
                "action": "forward",
                "to": answer.forward_to,
                "by": answer.approver,
                "note": answer.note,
            }
        self._spawn(self.drive(run_id, Command(resume=resume)))

    # -- what comes after an answer -----------------------------------------------
    def run_again(
        self,
        run: dict[str, Any],
        agent: agents.RegisteredAgent,
        by: str,
        note: str = "",
        *,
        identified: bool = True,
    ) -> dict[str, Any]:
        """Send a request again, as `agent`. `by` is who asks for it.

        The copy is judged from nothing, and then held to more: it always waits for a person,
        for at least the people the first one was waiting for (see `_held_to`). A request
        that was still waiting is closed first, which only whoever may answer its step can
        do, so there are never two of it and the approvals it had collected do not carry over.
        """
        if run.get("kind") != "request":
            raise RunConflict("Only a request of a registered agent can be sent again")
        if run.get("superseded_by"):
            # It was closed by its own copy. A second copy would be two of one request.
            raise RunConflict(
                f"This request was already replaced by {run['superseded_by']}. "
                "Send that one again instead."
            )
        made = [r for r in self.store.list_runs() if r.get("rerun_of") == run["id"]]
        if len(made) >= RERUNS:
            raise RunConflict(f"This request was already sent again {RERUNS} times")
        waiting = run["status"] == RunStatus.AWAITING_APPROVAL
        if waiting:
            self.may_answer(run, by, identified=identified)
        data = agents.RequestCreate(
            agent=agent.id,
            action=run["action"],
            summary=run["summary"],
            amount=run.get("amount"),
            currency=run.get("currency"),
            recipient=run.get("counterparty"),
            message=run.get("message") or "",
            fields=run.get("fields") or {},
            follows=run.get("follows"),
        )
        new = new_id("run")
        if waiting:
            if not self.store.claim_run(run["id"], RunStatus.AWAITING_APPROVAL, _RESUMING):
                raise RunConflict(f"Run '{run['id']}' is not awaiting approval")
            # Refused before the new one is judged, so it is not history its own replacement
            # could be a repeat of.
            closed = {"superseded_by": new, "by": by, "note": note}
            self.store.emit("request_superseded", closed, run["id"])
            state = {
                "decided_by": by,
                "superseded_by": new,
                "reason": f"Replaced by a new request ({new}).",
            }
            self._finish_request(run["id"], RunStatus.DENIED, state)
        return self.start_request(
            agent, data, by, run_id=new, again=run, note=note, identified=identified
        )

    def report_outcome(
        self, run: dict[str, Any], data: agents.OutcomeReport, by: str | None
    ) -> dict[str, Any]:
        """Record what the agent says happened after the yes. The decision stays what it was."""
        if run.get("kind") != "request" or run["status"] != RunStatus.COMPLETED:
            raise RunConflict("Only a request that got a yes has an outcome to report")
        if run.get("outcome"):
            raise RunConflict("The outcome of this request was already reported")
        said = data.model_dump(mode="json")
        outcome = {k: said[k] for k in ("executed", "reference", "error")}
        outcome |= {"at": utcnow().isoformat(), "reported_by": by}
        if said["usage"]:
            outcome["usage"] = said["usage"]
        self.store.update_run(run["id"], run["status"], outcome=outcome)
        self.store.emit("request_outcome", outcome, run["id"])
        return self.store.get_run(run["id"])

    def expire_stale(self, now: datetime | None = None) -> list[str]:
        """Refuse every request that has waited longer than allowed. Returns the run ids."""
        if not self.approval_ttl:
            return []
        now = now or utcnow()
        hours = self.approval_ttl.total_seconds() / 3600
        expired = []
        for run in self.store.list_runs(RunStatus.AWAITING_APPROVAL):
            since = datetime.fromisoformat(run.get("waiting_since") or run["created_at"])
            if now - since <= self.approval_ttl:
                continue
            answer = ApprovalRequest(
                approved=False, approver="timeout", note=f"No answer in {hours:g} hours."
            )
            try:
                self.resolve(run["id"], answer, system=True)
            except RunConflict:
                continue  # someone answered in the meantime
            self.store.emit("approval_expired", {"waited_since": since.isoformat()}, run["id"])
            expired.append(run["id"])
        return expired

    async def expire_loop(self, every: float = 60) -> None:
        while True:
            self.expire_stale()
            await asyncio.sleep(every)

    async def drive(self, run_id: str, graph_input: Any) -> None:
        """Run the graph until it finishes or pauses on a human approval."""
        config = {"configurable": {"thread_id": run_id}}
        run = self.store.get_run(run_id) or {}
        graph = self.toolkit_graph if run.get("kind") == "toolkit" else self.graph
        try:
            await graph.ainvoke(graph_input, config)
            snapshot = await graph.aget_state(config)
        except Exception as exc:
            log.exception("run %s crashed", run_id)
            self.store.update_run(run_id, RunStatus.FAILED, reason=str(exc))
            self.store.emit("run_failed", {"error": str(exc)}, run_id)
            return

        # `forwarded` is the graph's own note of what the last answer was.
        inner = ("run_id", "status", "forwarded")
        state = {k: v for k, v in snapshot.values.items() if k not in inner}
        if snapshot.next:
            state["waiting_since"] = utcnow().isoformat()
            self.store.update_run(run_id, RunStatus.AWAITING_APPROVAL, **state)
            waiting = (
                {"intent_id": state["intent"]["id"]}
                if "intent" in state
                else {"tool": state["current"]["tool"]}
            )
            self.store.emit("approval_requested", waiting, run_id)
            # Announce it once per request, not once per step of a route, and again when a
            # step went to another group.
            handed = snapshot.values.get("forwarded")
            if self.notifier and (handed or not state.get("approvals")):
                self._spawn(self._announce(run_id))
            return
        self._record_end(run_id, snapshot.values.get("status", RunStatus.FAILED), state)

    def _record_end(self, run_id: str, status: str, state: dict[str, Any]) -> None:
        """Write how a graph run ended to the run table and the log."""
        self.store.update_run(run_id, status, **state)
        self.store.emit("run_finished", {"status": status, "reason": state.get("reason")}, run_id)
        receipt = state.get("receipt")
        if receipt and receipt["provider_status"] not in SETTLED:
            self._spawn(self.settle(run_id, receipt["intent_id"]))

    async def recover(self) -> None:
        """Put right, at startup, the runs a stop of the server left in the middle.

        An answer first claims a run (`resuming`) and only then resumes it. Stopped in
        between, the run would stay claimed: no longer waiting, so nobody could answer it and
        it would never time out. Where the checkpoint still holds the pause the answer never
        arrived, and the run waits again. A run that was `running` has no task behind it any
        more and is marked failed. Each leaves an entry in the log.
        """
        for run in self.store.list_runs(_RESUMING):
            run_id = run["id"]
            if run.get("kind") == "request":
                # No graph: the request is as it was before the answer.
                paused, values = True, {}
            else:
                graph = self.toolkit_graph if run.get("kind") == "toolkit" else self.graph
                snapshot = await graph.aget_state({"configurable": {"thread_id": run_id}})
                paused = any(task.interrupts for task in snapshot.tasks)
                values = {} if snapshot.next else snapshot.values
            if paused:
                self.store.claim_run(run_id, _RESUMING, RunStatus.AWAITING_APPROVAL)
                recovered = {"status": RunStatus.AWAITING_APPROVAL}
                self.store.emit("run_recovered", recovered, run_id)
            elif values.get("status"):
                # The graph got to its end and only the run table was not told.
                inner = ("run_id", "status", "forwarded")
                state = {k: v for k, v in values.items() if k not in inner}
                self.store.emit("run_recovered", {"status": values["status"]}, run_id)
                self._record_end(run_id, values["status"], state)
            else:
                self._stopped(run_id)
        for run in self.store.list_runs(RunStatus.RUNNING):
            self._stopped(run["id"])

    def _stopped(self, run_id: str) -> None:
        self.store.update_run(run_id, RunStatus.FAILED, reason=STOPPED)
        self.store.emit("run_failed", {"error": STOPPED}, run_id)

    async def _announce(self, run_id: str) -> None:
        payload = notify.notice(self.store.get_run(run_id), self.console_url)
        try:
            ok = await self.notifier(payload)
        except Exception as exc:
            ok = False
            log.warning("notice for %s failed: %s", run_id, exc)
        self.store.emit("notification_sent" if ok else "notification_failed", {}, run_id)

    async def provider_record(self, run_id: str) -> dict[str, Any]:
        """What the provider recorded for the payment of a run, beside this server's side.

        Read from the provider each time it is asked: nothing is kept, so it is never older
        than the moment it is shown. Raises PaymentError when the provider does not give it.
        """
        run = self.store.get_run(run_id)
        if run is None:
            raise KeyError(run_id)
        receipt = run.get("receipt")
        if not receipt:
            raise NoPayment("This run made no payment, so there is no record to read.")
        record = await self.deps.gateway.record(receipt["provider_payment_id"])
        check = record_of.crosscheck(run, record)
        return {
            "record": record.model_dump(mode="json"),
            "check": check,
            # Nothing the provider said disagrees with what was approved here.
            "matches": all(row["match"] is not False for row in check),
        }

    async def settle(self, run_id: str, intent_id: str) -> None:
        """Follow a payment the provider accepted but has not finished processing."""
        receipt = self.store.get_payment(intent_id)
        for _ in range(self.settle_attempts):
            await asyncio.sleep(self.settle_interval)
            try:
                status = await self.deps.gateway.status(receipt.provider_payment_id)
            except PaymentError as exc:
                log.warning("could not read payment status for %s: %s", run_id, exc)
                continue
            if status == receipt.provider_status:
                continue
            receipt.provider_status = status
            receipt.signature = self.deps.signer.sign(receipt)
            self.store.update_payment(receipt)
            self.store.update_run(run_id, RunStatus.PAID, receipt=receipt.model_dump(mode="json"))
            self.store.emit(
                "payment_status",
                {"provider": receipt.provider, "status": status, "signature": receipt.signature},
                run_id,
            )
            if status in SETTLED:
                return

    async def wait_idle(self) -> None:
        while self._tasks:
            await asyncio.gather(*self._tasks, return_exceptions=True)
