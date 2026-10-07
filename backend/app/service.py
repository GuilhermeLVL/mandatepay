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


class RunConflict(Exception):
    pass


class KeyNameTaken(Exception):
    """An active key already has this name."""


class NotYourDecision(Exception):
    """The person answering is not who this step of the route is waiting for."""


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

    def save_routing(self, doc: routing.Routing, by: str) -> routing.Routing:
        # What is saved was just read and checked whole: nothing in it is unreadable any more.
        doc = doc.model_copy(update={"unreadable": []})
        self.store.set_config("routing", doc.model_dump_json())
        summary = {
            "by": by,
            "groups": {g.name: g.members for g in doc.groups},
            "customers": len(doc.customers),
            "rules": [
                {"name": r.name, "then": r.then, "enabled": r.enabled, "observe": r.observe}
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
    ) -> dict[str, Any]:
        """Judge and record a request. Runs in one go, with no await: two copies of a request
        are therefore judged one after the other, and the second sees the first."""
        run_id = new_id("run")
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
        self.store.create_run(run_id, RunStatus.RUNNING, record)
        self.store.emit("run_started", self._started(record, started_by), run_id)
        try:
            decision, routed = self._judge_request(agent, data, run_id)
        except Exception as exc:
            log.exception("request %s could not be judged", run_id)
            self.store.update_run(run_id, RunStatus.FAILED, reason=str(exc))
            self.store.emit("run_failed", {"error": str(exc)}, run_id)
            return self.store.get_run(run_id)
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

    def _finish_request(self, run_id: str, status: RunStatus, state: dict[str, Any]) -> None:
        self.store.update_run(run_id, status, **state)
        finished = {"status": status, "reason": state.get("reason")}
        self.store.emit("run_finished", finished, run_id)

    def _answer_request(self, run: dict[str, Any], answer: ApprovalRequest) -> None:
        """One answer to a waiting request: it ends it, or the route asks for the next person."""
        run_id = run["id"]
        given = answer.model_dump()
        approvals = [*(run.get("approvals") or []), given]
        needed = routing.slots((run.get("routing") or {}).get("route") or [])
        if not answer.approved:
            reviewed = {"approved": False, "approver": answer.approver, "note": answer.note}
            self.store.emit("request_reviewed", reviewed, run_id)
            state = {
                "approvals": approvals,
                "decided_by": answer.approver,
                "reason": f"Rejected by {answer.approver}. {answer.note}".strip(),
            }
            self._finish_request(run_id, RunStatus.DENIED, state)
            return
        if needed:
            step = {"approver": answer.approver, "group": needed[len(approvals) - 1]}
            self.store.emit("approval_recorded", step | {"of": len(needed)}, run_id)
        if len(approvals) < len(needed):
            self.store.update_run(run_id, RunStatus.AWAITING_APPROVAL, approvals=approvals)
            self.store.emit("approval_requested", {"action": run["action"]}, run_id)
            return
        people = ", ".join(a["approver"] for a in approvals)
        reviewed = {"approved": True, "approver": people, "note": answer.note}
        self.store.emit("request_reviewed", reviewed, run_id)
        state = {"approvals": approvals, "decided_by": people, "reason": f"Approved by {people}."}
        self._finish_request(run_id, RunStatus.COMPLETED, state)

    def resolve(self, run_id: str, answer: ApprovalRequest, *, system: bool = False) -> None:
        run = self.store.get_run(run_id) or {}
        routed = (run.get("current") or {}).get("routing") or run.get("routing") or {}
        route = routed.get("route") or []
        needed = routing.slots(route)
        if needed and not system:
            # A routed request is answered step by step, each by a different member of the
            # group that step belongs to.
            given = [a["approver"] for a in run.get("approvals") or [] if a["approved"]]
            group = needed[min(len(given), len(needed) - 1)]
            if answer.approver in given:
                raise NotYourDecision(f"{answer.approver} already approved this request")
            # A key is never a member of a group, even when a group lists a name like its own.
            is_key = answer.approver.startswith("key:")
            if is_key or answer.approver not in self.get_routing().members(group):
                raise NotYourDecision(f"This step is for the {group} group")
        if not self.store.claim_run(run_id, RunStatus.AWAITING_APPROVAL, _RESUMING):
            raise RunConflict(f"Run '{run_id}' is not awaiting approval")
        if run.get("kind") == "request":
            self._answer_request(run, answer)
            return
        self._spawn(self.drive(run_id, Command(resume=answer.model_dump())))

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

        state = {k: v for k, v in snapshot.values.items() if k not in ("run_id", "status")}
        if snapshot.next:
            state["waiting_since"] = utcnow().isoformat()
            self.store.update_run(run_id, RunStatus.AWAITING_APPROVAL, **state)
            waiting = (
                {"intent_id": state["intent"]["id"]}
                if "intent" in state
                else {"tool": state["current"]["tool"]}
            )
            self.store.emit("approval_requested", waiting, run_id)
            # Announce it once per request, not once per step of a route.
            if self.notifier and not state.get("approvals"):
                self._spawn(self._announce(run_id))
            return
        status = snapshot.values.get("status", RunStatus.FAILED)
        self.store.update_run(run_id, status, **state)
        self.store.emit("run_finished", {"status": status, "reason": state.get("reason")}, run_id)
        receipt = state.get("receipt")
        if receipt and receipt["provider_status"] not in SETTLED:
            self._spawn(self.settle(run_id, receipt["intent_id"]))

    async def _announce(self, run_id: str) -> None:
        payload = notify.notice(self.store.get_run(run_id), self.console_url)
        try:
            ok = await self.notifier(payload)
        except Exception as exc:
            ok = False
            log.warning("notice for %s failed: %s", run_id, exc)
        self.store.emit("notification_sent" if ok else "notification_failed", {}, run_id)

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
