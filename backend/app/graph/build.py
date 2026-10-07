"""LangGraph workflow: plan -> assess risk -> (pay | ask a human | deny)."""

import asyncio
import time
from collections import defaultdict
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import timedelta
from typing import Any, Literal, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from app import routing
from app.catalog import MERCHANTS, OFFERS
from app.payments.gateway import PaymentError, PaymentGateway
from app.planner import Planner, PlannerError, custom_intent, model_usage
from app.policy.engine import evaluate
from app.policy.signing import Signer
from app.schemas import Decision, Mandate, Receipt, RunStatus, SpendIntent, Verdict, utcnow
from app.store import Store


class RunState(TypedDict, total=False):
    run_id: str
    task: str
    mandate_id: str
    scenario: str | None
    custom: dict[str, Any] | None
    # Sent with the request by whoever made it. Read by conditional rules, nothing else.
    fields: dict[str, str]
    intent: dict[str, Any]
    # What the conditional rules made of the decision, and the answers collected so far.
    routing: dict[str, Any]
    approvals: list[dict[str, Any]]
    # Every time a step of the route was handed to another group, and whether the last
    # answer was one of those.
    forwards: list[dict[str, Any]]
    forwarded: bool
    # A refusal that asks for the purchase to be fixed and asked again.
    returned: bool
    # What the model that planned reported about itself. Absent when no model planned.
    usage: dict[str, Any]
    decision: dict[str, Any]
    approval: dict[str, Any]
    receipt: dict[str, Any]
    status: str
    reason: str


@dataclass
class Deps:
    store: Store
    signer: Signer
    gateway: PaymentGateway
    scripted_planner: Planner
    llm_planner: Planner | None = None
    # Conditional rules on top of the mandate: (intent, decision, fields, run id) -> routing
    # outcome. The run id is the run asking, which its own history never counts.
    route_payment: (
        Callable[[dict[str, Any], dict[str, Any], dict[str, str], str], dict[str, Any]] | None
    ) = None
    # One payment at a time per mandate, so two runs cannot both spend the same budget.
    mandate_locks: defaultdict[str, asyncio.Lock] = field(
        default_factory=lambda: defaultdict(asyncio.Lock)
    )


def _authorized_by(approval: dict[str, Any] | None) -> str:
    """Who let a payment through, for the receipt: the rules, a person, or a key."""
    if not approval:
        return "policy"
    approver = approval["approver"]
    # A key already says what it is; only a person is marked as one.
    return approver if approver.startswith("key:") else f"human:{approver}"


def assess(deps: Deps, intent: SpendIntent) -> Decision:
    """Evaluate an intent using only trusted context: store, registry and listed prices."""
    mandate = deps.store.get_mandate(intent.mandate_id)
    if mandate is None:
        raise LookupError(f"Mandate '{intent.mandate_id}' not found")
    merchant = MERCHANTS.get(intent.merchant_id)
    offer = OFFERS.get(intent.offer_id or "")
    quote = offer.price if offer and offer.merchant_id == intent.merchant_id else None
    now = utcnow()
    midnight = now.replace(hour=0, minute=0, second=0, microsecond=0)
    return evaluate(
        intent,
        mandate,
        signature_valid=deps.signer.verify(mandate),
        spent_today=deps.store.spent(mandate.id, since=midnight),
        spent_total=deps.store.spent(mandate.id),
        quoted_amount=quote,
        registered_payee=merchant.payee if merchant else None,
        merchant_known=merchant is not None,
        merchant_purchases_last_hour=deps.store.merchant_payment_count(
            mandate.id, intent.merchant_id, since=now - timedelta(hours=1)
        ),
        now=now,
    )


def judge_alone(intent: SpendIntent, mandate: Mandate) -> Decision:
    """Evaluate an intent against a mandate as if it were the only purchase ever made.

    Used to compare two versions of a mandate on past intents: spend history is left out so
    that the comparison shows what the limits do, not what happened to be spent before.
    """
    merchant = MERCHANTS.get(intent.merchant_id)
    offer = OFFERS.get(intent.offer_id or "")
    return evaluate(
        intent,
        mandate,
        quoted_amount=offer.price if offer and offer.merchant_id == intent.merchant_id else None,
        registered_payee=merchant.payee if merchant else None,
        merchant_known=merchant is not None,
        now=intent.created_at,
    )


def _reason(decision: Decision, level: Verdict) -> str:
    return " ".join(r.message for r in decision.rules if r.outcome is level)


def build_graph(deps: Deps, checkpointer=None):
    store = deps.store

    async def agent_planner(state: RunState) -> RunState:
        run_id = state["run_id"]
        store.emit("agent_planning", {"task": state["task"]}, run_id)
        mandate = store.get_mandate(state["mandate_id"])
        if mandate is None:
            return {"status": RunStatus.FAILED.value, "reason": "Mandate not found."}
        planner = deps.scripted_planner if state.get("scenario") else deps.llm_planner
        usage = None
        if state.get("custom"):
            intent = custom_intent(mandate, state["custom"])
        elif planner is None:
            return {"status": RunStatus.FAILED.value, "reason": "No LLM planner configured."}
        else:
            started = time.monotonic()
            # Only a planner that asks a model has something to report about one.
            measured = getattr(planner, "plan_measured", None)
            try:
                if measured:
                    intent, said = await measured(state["task"], mandate, state.get("scenario"))
                    usage = model_usage(said, started)
                else:
                    intent = await planner.plan(state["task"], mandate, state.get("scenario"))
            except PlannerError as exc:
                return {"status": RunStatus.FAILED.value, "reason": str(exc)}
        payload = intent.model_dump(mode="json")
        store.emit("spend_intent", payload | ({"usage": usage} if usage else {}), run_id)
        return {"intent": payload} | ({"usage": usage} if usage else {})

    def risk_analyzer(state: RunState) -> RunState:
        decision = assess(deps, SpendIntent.model_validate(state["intent"]))
        payload = decision.model_dump(mode="json")
        store.emit("risk_decision", payload, state["run_id"])
        routed = {"verdict": payload["verdict"], "rule": None, "route": [], "reasons": []}
        if deps.route_payment:
            routed = deps.route_payment(
                state["intent"], payload, state.get("fields") or {}, state["run_id"]
            )
            # Rules that only observe: what each would have done, and nothing done.
            for watched in routed.get("observing") or []:
                seen = {"action": "pay", "base": payload["verdict"], "would": watched["verdict"]}
                store.emit("rule_observed", seen | {"rule": watched["rule"]}, state["run_id"])
            would = routed.get("observed")
            if would and (would["verdict"] != payload["verdict"] or would["route"]):
                seen = {"action": "pay", "base": payload["verdict"], "would": would["verdict"]}
                store.emit("rule_observed", seen | {"rule": would["rule"]}, state["run_id"])
            elif routed["rule"]:
                store.emit(
                    "rule_applied",
                    {k: routed[k] for k in ("verdict", "rule", "route")},
                    state["run_id"],
                )
        return {"decision": payload, "routing": routed, "approvals": []}

    def human_approval(state: RunState) -> RunState:
        # Everything before interrupt() re-runs on resume, so keep it free of side effects.
        answer = interrupt({"intent": state["intent"], "decision": state["decision"]})
        if answer.get("action") == "forward":
            # Nobody decided: the step goes to another group and the run pauses here again.
            route, kept, forwards, entry = routing.hand_over(
                (state.get("routing") or {}).get("route") or [],
                state.get("approvals") or [],
                state.get("forwards") or [],
                answer["to"],
                answer["by"],
                answer.get("note", ""),
            )
            store.emit("approval_forwarded", entry, state["run_id"])
            return {
                "routing": (state.get("routing") or {}) | {"route": route},
                "approvals": kept,
                "forwards": forwards,
                "forwarded": True,
            }
        store.emit("human_decision", answer, state["run_id"])
        approvals = [*state.get("approvals", []), answer]
        names = [a.get("approver", "operator") for a in approvals if a["approved"]]
        # The receipt names everyone who approved. A refusal names who refused.
        people = ", ".join(names) if answer["approved"] else ""
        return {
            "approval": answer | {"approver": people or answer.get("approver")},
            "approvals": approvals,
            "forwarded": False,
        }

    async def payment_executor(state: RunState) -> RunState:
        intent = SpendIntent.model_validate(state["intent"])
        async with deps.mandate_locks[intent.mandate_id]:
            return await pay(state, intent)

    async def pay(state: RunState, intent: SpendIntent) -> RunState:
        run_id = state["run_id"]
        existing = store.get_payment(intent.id)
        if existing:
            return {"receipt": existing.model_dump(mode="json"), "status": RunStatus.PAID.value}

        # The mandate may have been revoked or spent by another run since the decision.
        # A human approval covers REVIEW rules; an automatic one covers nothing.
        approval = state.get("approval")
        recheck = assess(deps, intent)
        blocking = Verdict.DENY if approval or recheck.verdict is Verdict.DENY else Verdict.REVIEW
        if recheck.verdict is Verdict.DENY or (not approval and recheck.verdict is Verdict.REVIEW):
            reason = _reason(recheck, blocking)
            store.emit("payment_blocked", {"reason": reason}, run_id)
            return {"status": RunStatus.DENIED.value, "reason": reason}

        payee = MERCHANTS[intent.merchant_id].payee
        try:
            result = await deps.gateway.pay(
                payee=payee,
                amount=intent.amount,
                currency=intent.currency,
                note=intent.description,
                idempotency_key=intent.id,
            )
        except PaymentError as exc:
            store.emit("payment_failed", {"error": str(exc)}, run_id)
            return {"status": RunStatus.FAILED.value, "reason": str(exc)}

        receipt = Receipt(
            intent_id=intent.id,
            run_id=run_id,
            mandate_id=intent.mandate_id,
            merchant_id=intent.merchant_id,
            payee=payee,
            amount=intent.amount,
            currency=intent.currency,
            provider=result.provider,
            provider_payment_id=result.payment_id,
            provider_status=result.status,
            authorized_by=_authorized_by(approval),
            delivered_to=result.receiver if result.receiver != payee else None,
        )
        receipt.signature = deps.signer.sign(receipt)
        store.save_payment(receipt)
        payload = receipt.model_dump(mode="json")
        store.emit("payment_executed", payload, run_id)
        return {"receipt": payload, "status": RunStatus.PAID.value}

    def deny(state: RunState) -> RunState:
        approval = state.get("approval")
        back = bool(approval and approval.get("returned"))
        if back:
            reason = f"Sent back by {approval['approver']}: {approval.get('note', '').strip()}"
        elif approval:
            reason = f"Rejected by {approval['approver']}. {approval.get('note', '')}".strip()
        elif (state.get("routing") or {}).get("verdict") == Verdict.DENY and (
            state["decision"]["verdict"] != Verdict.DENY
        ):
            reason = " ".join(state["routing"]["reasons"])
        else:
            reason = _reason(Decision.model_validate(state["decision"]), Verdict.DENY)
        flag = {"returned": True} if back else {}
        store.emit("payment_blocked", {"reason": reason} | flag, state["run_id"])
        return {"status": RunStatus.DENIED.value, "reason": reason} | flag

    def after_planner(state: RunState) -> Literal["risk_analyzer", "__end__"]:
        return "risk_analyzer" if "intent" in state else END

    def after_risk(state: RunState) -> Literal["payment_executor", "human_approval", "deny"]:
        return {
            Verdict.ALLOW: "payment_executor",
            Verdict.REVIEW: "human_approval",
            Verdict.DENY: "deny",
        }[Verdict((state.get("routing") or state["decision"])["verdict"])]

    def after_human(state: RunState) -> Literal["payment_executor", "human_approval", "deny"]:
        if state.get("forwarded"):
            return "human_approval"
        answers = state.get("approvals") or [state["approval"]]
        if not answers[-1]["approved"]:
            return "deny"
        route = (state.get("routing") or {}).get("route") or []
        needed = sum(stage["approvals"] for stage in route)
        # Keep asking until every step of the route has its people.
        return "human_approval" if len(answers) < needed else "payment_executor"

    graph = StateGraph(RunState)
    graph.add_node("agent_planner", agent_planner)
    graph.add_node("risk_analyzer", risk_analyzer)
    graph.add_node("human_approval", human_approval)
    graph.add_node("payment_executor", payment_executor)
    graph.add_node("deny", deny)
    graph.add_edge(START, "agent_planner")
    graph.add_conditional_edges("agent_planner", after_planner)
    graph.add_conditional_edges("risk_analyzer", after_risk)
    graph.add_conditional_edges("human_approval", after_human)
    graph.add_edge("payment_executor", END)
    graph.add_edge("deny", END)
    return graph.compile(checkpointer=checkpointer)
