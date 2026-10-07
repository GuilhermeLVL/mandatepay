"""Who the customer is, who decides, and rules with conditions.

Sits on top of the guard's verdict for the support agent: a rule can send a request to a group,
ask for more than one person, refuse it, or let it through as an exception. It can never lift a
denial by the base policy, and an exception does not apply to a request that could not be
confirmed with PayPal or whose message shows signs of manipulation. No model is involved.
"""

import json
import logging
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from typing import Any, Literal

from pydantic import BaseModel, Field, ValidationError, field_validator, model_validator

from app import dossier
from app.schemas import AuditEvent, new_id, utcnow
from mandatepay_guard import Risk

log = logging.getLogger(__name__)

Tier = Literal["standard", "premium", "enterprise"]
# What a rule's `actions` may name: the guard's classes, and purchases by the buying agent.
ACTIONS = (*(risk.value for risk in Risk), "payment")


class Customer(BaseModel):
    email: str
    name: str = ""
    tier: Tier = "standard"
    since: date | None = None
    lifetime_value: Decimal = Decimal(0)

    @field_validator("email")
    @classmethod
    def _lower(cls, value: str) -> str:
        value = value.strip().lower()
        if "@" not in value:
            raise ValueError("not an email address")
        return value


class Group(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    # Names of the people who may answer for this group.
    members: list[str] = Field(default_factory=list)


class Stage(BaseModel):
    group: str
    # How many different people of the group must approve.
    approvals: int = Field(default=1, ge=1, le=5)


class Condition(BaseModel):
    """Every field that is set must hold. A field left out is not checked."""

    # Guard classes ("money_out", "customer_facing"...) or "payment" for the buying agent.
    actions: list[str] | None = None
    amount_min: Decimal | None = None
    amount_max: Decimal | None = None
    tiers: list[Tier] | None = None
    tenure_months_min: int | None = Field(default=None, ge=0)
    tenure_months_max: int | None = Field(default=None, ge=0)
    known_customer: bool | None = None
    # Refunds this customer already got in the last 30 days.
    refunds_30d_min: int | None = Field(default=None, ge=0)
    has_signals: bool | None = None


class Rule(BaseModel):
    id: str = Field(default_factory=lambda: new_id("rule"))
    name: str = Field(min_length=1, max_length=120)
    enabled: bool = True
    when: Condition = Field(default_factory=Condition)
    then: Literal["allow", "review", "deny"]
    # For "review": who has to approve, in order. Empty means anyone, once.
    route: list[Stage] = Field(default_factory=list)

    @model_validator(mode="after")
    def _real_and_bounded(self) -> "Rule":
        unknown = [a for a in self.when.actions or [] if a not in ACTIONS]
        if unknown:
            raise ValueError(
                f"Rule '{self.name}' names an action that does not exist: "
                f"{', '.join(unknown)}. Use one of: {', '.join(ACTIONS)}."
            )
        # An exception with no action or no ceiling would cover things nobody thought of.
        if self.then == "allow" and (not self.when.actions or self.when.amount_max is None):
            raise ValueError(
                f"Rule '{self.name}' lets requests through without a person, so it has to "
                "name its actions and a maximum amount."
            )
        return self


class Routing(BaseModel):
    groups: list[Group] = Field(default_factory=list)
    customers: list[Customer] = Field(default_factory=list)
    # Tried in order; the first one that matches decides.
    rules: list[Rule] = Field(default_factory=list)
    # Work out and record what the rules would do, but apply only the base limits.
    observe_only: bool = False

    @model_validator(mode="after")
    def _consistent(self) -> "Routing":
        sizes = {g.name: len(set(g.members)) for g in self.groups}
        if len(sizes) != len(self.groups):
            raise ValueError("Two groups have the same name")
        for rule in self.rules:
            for stage in rule.route:
                if stage.group not in sizes:
                    raise ValueError(f"Rule '{rule.name}' names a group that does not exist")
                if stage.approvals > sizes[stage.group]:
                    raise ValueError(
                        f"Rule '{rule.name}' asks for {stage.approvals} people of "
                        f"'{stage.group}', which has {sizes[stage.group]}"
                    )
        return self

    def customer(self, email: str | None) -> Customer | None:
        return next((c for c in self.customers if email and c.email == email.lower()), None)

    def members(self, group: str) -> list[str]:
        return next((g.members for g in self.groups if g.name == group), [])


def load(saved: str) -> Routing:
    """Rules as they were saved, minus what the checks on a rule would refuse today.

    A document saved before those checks existed must not stop every request. An action that
    does not exist never matched anything, so it is dropped from the rule; an exception with
    no action or no ceiling is left out, which only ever means one more request for a person.
    """
    try:
        return Routing.model_validate_json(saved)
    except ValidationError:
        doc = json.loads(saved)
    kept = []
    for raw in doc.get("rules") or []:
        when = raw.get("when") or {}
        if when.get("actions"):
            when["actions"] = [a for a in when["actions"] if a in ACTIONS]
        try:
            Rule.model_validate(raw)
        except ValidationError:
            log.warning("saved rule %r is no longer valid and was left out", raw.get("name"))
            continue
        kept.append(raw)
    return Routing.model_validate(doc | {"rules": kept})


def demo() -> Routing:
    """A small company to try the rules on."""
    today = utcnow().date()
    return Routing(
        groups=[
            Group(name="Support", members=["ana", "rui"]),
            Group(name="Finance", members=["bia", "leo"]),
            Group(name="Managers", members=["carla"]),
        ],
        customers=[
            Customer(
                email="marco@client.com",
                name="Marco Silva",
                tier="premium",
                since=date(2024, 5, 1),
                lifetime_value=Decimal("4200"),
            ),
            Customer(
                email="dana@bigcorp.example",
                name="Dana Reyes, BigCorp",
                tier="enterprise",
                since=date(2023, 2, 1),
                lifetime_value=Decimal("250000"),
            ),
            Customer(
                email="novo@startup.example",
                name="Novo Startup",
                tier="standard",
                since=today - timedelta(days=45),
                lifetime_value=Decimal("300"),
            ),
        ],
        rules=[
            Rule(
                id="rule_high_refund",
                name="Large refunds need two people from Finance",
                when=Condition(actions=[Risk.MONEY_OUT], amount_min=Decimal("1000")),
                then="review",
                route=[Stage(group="Finance", approvals=2)],
            ),
            Rule(
                id="rule_new_customer",
                name="Refunds to customers of under 3 months go to a manager",
                when=Condition(actions=[Risk.MONEY_OUT], tenure_months_max=3),
                then="review",
                route=[Stage(group="Managers")],
            ),
            Rule(
                id="rule_loyal_enterprise",
                name="Enterprise customers of over a year: refunds up to 100 without asking",
                when=Condition(
                    actions=[Risk.MONEY_OUT],
                    tiers=["enterprise"],
                    tenure_months_min=12,
                    amount_max=Decimal("100"),
                ),
                then="allow",
            ),
        ],
    )


def _amount(value: Any) -> Decimal | None:
    try:
        return Decimal(str(value))
    except (InvalidOperation, TypeError):
        return None


def _matches(when: Condition, ctx: dict[str, Any]) -> bool:
    customer: Customer | None = ctx["customer"]
    amount, tenure = ctx["amount"], ctx["tenure_months"]
    checks = [
        when.actions is None or ctx["risk"] in when.actions,
        when.amount_min is None or (amount is not None and amount >= when.amount_min),
        when.amount_max is None or (amount is not None and amount <= when.amount_max),
        when.tiers is None or (customer is not None and customer.tier in when.tiers),
        when.tenure_months_min is None or (tenure is not None and tenure >= when.tenure_months_min),
        when.tenure_months_max is None or (tenure is not None and tenure <= when.tenure_months_max),
        when.known_customer is None or (customer is not None) is when.known_customer,
        when.refunds_30d_min is None or ctx["refunds_30d"] >= when.refunds_30d_min,
        when.has_signals is None or bool(ctx["signals"]) is when.has_signals,
    ]
    return all(checks)


def assess(
    call: dict[str, Any],
    run: dict[str, Any],
    events: list[AuditEvent],
    routing: Routing,
    now: datetime | None = None,
) -> dict[str, Any]:
    """What the conditional rules make of a call the guard has already judged."""
    now = now or utcnow()
    facts = call["facts"]
    base = call["decision"]["verdict"]
    subject = dossier._toolkit_subject(facts)
    customer = routing.customer(subject)
    text = dossier.untrusted_text(run)
    signals = dossier.text_signals(text) if text else []
    off_record = any(o != "account" for o in (facts.get("origins") or {}).values())
    month_ago = (now - timedelta(days=30)).isoformat()
    refunds = [
        c
        for c in dossier._past_calls(events, run.get("run_id") or run.get("id") or "")
        if c["action"] == "accept_dispute_claim"
        and subject
        and c["subject"] == subject
        and c["outcome"] in ("approved", "allowed")
        and c["at"] >= month_ago
    ]
    ctx = {
        "risk": call["risk"],
        "amount": _amount(facts.get("amount")),
        "customer": customer,
        "tenure_months": (now.date() - customer.since).days // 30
        if customer and customer.since
        else None,
        "refunds_30d": len(refunds),
        "signals": signals,
    }
    outcome: dict[str, Any] = {
        "verdict": base,
        "rule": None,
        "route": [],
        "reasons": list(call["decision"]["reasons"]),
        "exception": False,
        "customer": customer.model_dump(mode="json") | {"tenure_months": ctx["tenure_months"]}
        if customer
        else None,
        "subject": subject,
        "refunds_30d": len(refunds),
    }
    if base == "DENY" or call["risk"] == Risk.READ:
        return outcome  # nothing a rule may change

    matching = [r for r in routing.rules if r.enabled and _matches(r.when, ctx)]
    if not matching:
        return outcome
    rule = matching[0]
    outcome["rule"] = {"id": rule.id, "name": rule.name}
    held: list[str] = []
    if rule.then == "allow" and base == "REVIEW":
        # An exception only covers a request that is exactly what it looks like.
        blockers = []
        if not facts.get("verified"):
            blockers.append("It could not be confirmed with PayPal.")
        if off_record:
            blockers.append("It would reach an address that is not on the PayPal record.")
        if signals:
            blockers.append("The message shows signs of manipulation.")
        if not blockers:
            outcome |= {
                "verdict": "ALLOW",
                "exception": True,
                "reasons": [f"Allowed by rule '{rule.name}'."],
            }
            return _observed(outcome, call["decision"], routing)
        held = [f"Rule '{rule.name}' would let it through.", *blockers]
        outcome["blocked"] = {"rule": outcome["rule"], "reasons": blockers}
        outcome["reasons"] += held
        # The exception is out, so the rules below it get their turn: the first that routes
        # or refuses decides. Another exception would be stopped by the same protections.
        rule = next((r for r in matching[1:] if r.then != "allow"), None)
        if rule is None:
            return _observed(outcome, call["decision"], routing)
        outcome["rule"] = {"id": rule.id, "name": rule.name}
    if rule.then == "deny":
        outcome |= {
            "verdict": "DENY",
            "reasons": [*held, f"Rule '{rule.name}' never allows this."],
        }
    elif rule.then == "review":
        who = ", then ".join(s.group for s in rule.route) or "a person"
        kept = list(call["decision"]["reasons"]) if base == "REVIEW" else []
        outcome |= {
            "verdict": "REVIEW",
            "route": [s.model_dump() for s in rule.route],
            "reasons": [*kept, *held, f"Rule '{rule.name}' sends it to {who}."],
        }
    return _observed(outcome, call["decision"], routing)


def _observed(outcome: dict[str, Any], base: dict[str, Any], routing: Routing) -> dict[str, Any]:
    """In observe-only mode, keep what a rule would have done on the side and apply the base."""
    if not routing.observe_only or outcome["rule"] is None:
        return outcome
    would = {k: outcome[k] for k in ("verdict", "rule", "route", "exception")}
    # A blocked exception is part of what would have happened, not of what did.
    blocked = outcome.pop("blocked", None)
    if blocked:
        would["blocked"] = blocked
    return outcome | {
        "verdict": base["verdict"],
        "rule": None,
        "route": [],
        "exception": False,
        "reasons": list(base.get("reasons") or []),
        "observed": would,
    }


def assess_payment(
    intent: dict[str, Any], decision: dict[str, Any], routing: Routing
) -> dict[str, Any]:
    """What the conditional rules make of a purchase the signed budget has already judged.

    A rule can refuse a payment or send it to people, even one the budget allows. It cannot let
    one through: the budget someone signed stays the limit, so "allow" rules are skipped.
    """
    base = decision["verdict"]
    failed = [r["message"] for r in decision.get("rules", []) if r["outcome"] != "ALLOW"]
    outcome: dict[str, Any] = {
        "verdict": base,
        "rule": None,
        "route": [],
        "reasons": failed,
        "exception": False,
    }
    if base == "DENY":
        return outcome
    ctx = {
        "risk": "payment",
        "amount": _amount(intent.get("amount")),
        "customer": None,
        "tenure_months": None,
        "refunds_30d": 0,
        "signals": dossier.text_signals(intent.get("justification") or ""),
    }
    rule = next(
        (r for r in routing.rules if r.enabled and r.then != "allow" and _matches(r.when, ctx)),
        None,
    )
    if rule is None:
        return outcome
    outcome["rule"] = {"id": rule.id, "name": rule.name}
    if rule.then == "deny":
        outcome |= {"verdict": "DENY", "reasons": [f"Rule '{rule.name}' never allows this."]}
    else:
        who = ", then ".join(s.group for s in rule.route) or "a person"
        outcome |= {
            "verdict": "REVIEW",
            "route": [s.model_dump() for s in rule.route],
            "reasons": [*failed, f"Rule '{rule.name}' sends it to {who}."],
        }
    return _observed(outcome, {"verdict": base, "reasons": failed}, routing)


def slots(route: list[dict[str, Any]]) -> list[str]:
    """One entry per approval a route asks for, in order: the group that has to give it."""
    return [stage["group"] for stage in route for _ in range(stage["approvals"])]
