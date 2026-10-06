"""Deterministic decision for one tool call. No model is consulted here."""

import json
import re
from decimal import Decimal, InvalidOperation
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, Field

from mandatepay_guard.catalog import Risk

_EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


class Verdict(StrEnum):
    ALLOW = "ALLOW"
    REVIEW = "REVIEW"
    DENY = "DENY"


class GuardPolicy(BaseModel):
    """What an agent may do with the merchant's PayPal account without asking."""

    # Risk classes that run without a human. Everything else waits for one.
    allow: set[Risk] = Field(default_factory=lambda: {Risk.READ, Risk.DRAFT})
    # Tools that never run, whatever the agent or a human says.
    deny_tools: set[str] = Field(default_factory=set)
    # Orders and invoices above this amount wait for a human even if their class is allowed.
    max_amount: Decimal | None = Decimal("500")
    # Dispute claims up to this amount may be accepted without a human. 0 = always ask.
    auto_refund_below: Decimal = Decimal("0")
    # When set, a bill or invoice may only go to these email domains; anything else is denied.
    allowed_recipient_domains: set[str] | None = None
    # More than this many state-changing calls of one tool in an hour waits for a human.
    hourly_limit_per_tool: int = 20


class Facts(BaseModel):
    """What is known about a call. `verified` facts were read from PayPal, not from the agent."""

    amount: Decimal | None = None
    currency: str | None = None
    recipients: list[str] = Field(default_factory=list)
    verified: bool = False
    detail: dict[str, Any] = Field(default_factory=dict)


class Decision(BaseModel):
    verdict: Verdict
    reasons: list[str]


def _money(value: Any) -> Decimal | None:
    try:
        return Decimal(str(value))
    except (InvalidOperation, TypeError):
        return None


def claimed_facts(tool: str, params: dict[str, Any]) -> Facts:
    """Facts taken from the agent's own arguments. Used when PayPal has nothing to look up yet."""
    amount = None
    if tool == "create_order":
        items = params.get("items") or []
        total = sum((_money(i.get("item_total")) or Decimal(0) for i in items), Decimal(0))
        amount = (
            total
            + (_money(params.get("shipping_cost")) or 0)
            - (_money(params.get("discount")) or 0)
        )
    elif tool in ("create_invoice", "create_recurring_series"):
        items = params.get("items") or []
        amount = sum(
            (
                (_money((i.get("unit_amount") or {}).get("value")) or Decimal(0))
                * (_money(i.get("quantity")) or Decimal(1))
                for i in items
            ),
            Decimal(0),
        )
    return Facts(
        amount=amount,
        currency=params.get("currency_code"),
        recipients=sorted(set(_EMAIL.findall(json.dumps(params, default=str)))),
    )


def verified_facts(lookup_tool: str, response: dict[str, Any], params: dict[str, Any]) -> Facts:
    """Facts read back from PayPal for the object the agent wants to act on."""
    money: dict[str, Any] = {}
    detail: dict[str, Any] = {}
    if lookup_tool == "get_dispute":
        money = response.get("dispute_amount") or {}
        detail = {k: response.get(k) for k in ("reason", "status", "dispute_life_cycle_stage")}
    elif lookup_tool == "get_invoice":
        money = response.get("amount") or {}
        detail = {"status": response.get("status")}
    elif lookup_tool == "get_order_details":
        raw = response.get("raw", response)
        money = ((raw.get("purchase_units") or [{}])[0]).get("amount") or {}
        detail = {"status": raw.get("status")}
    # Recipients: whoever PayPal has on the object, plus anyone the agent wants to add.
    emails = set(_EMAIL.findall(json.dumps(response.get("primary_recipients") or [])))
    emails |= set(_EMAIL.findall(json.dumps(params.get("additional_recipients") or [])))
    return Facts(
        amount=_money(money.get("value")),
        currency=money.get("currency_code"),
        recipients=sorted(emails),
        verified=True,
        detail={k: v for k, v in detail.items() if v is not None},
    )


def decide(
    tool: str, risk: Risk, facts: Facts, policy: GuardPolicy, *, calls_last_hour: int = 0
) -> Decision:
    if tool in policy.deny_tools:
        return Decision(verdict=Verdict.DENY, reasons=[f"'{tool}' is switched off by policy."])
    if risk is Risk.READ:
        return Decision(verdict=Verdict.ALLOW, reasons=["Read-only."])

    if policy.allowed_recipient_domains is not None:
        outside = [
            e
            for e in facts.recipients
            if e.rsplit("@", 1)[-1].lower() not in policy.allowed_recipient_domains
        ]
        if outside:
            return Decision(
                verdict=Verdict.DENY,
                reasons=[f"Recipient outside the allowed domains: {', '.join(outside)}."],
            )

    reasons: list[str] = []
    if risk is Risk.MONEY_OUT:
        if facts.amount is None or not facts.verified:
            reasons.append("Gives money back, and the amount could not be confirmed with PayPal.")
        elif facts.amount > policy.auto_refund_below:
            reasons.append(
                f"Gives back {facts.amount} {facts.currency or ''}".rstrip()
                + f", above the automatic limit of {policy.auto_refund_below}."
            )
    elif risk not in policy.allow:
        reasons.append(f"'{risk.value}' actions wait for a person.")
    if (
        risk is not Risk.MONEY_OUT
        and policy.max_amount is not None
        and facts.amount is not None
        and facts.amount > policy.max_amount
    ):
        reasons.append(f"Amount {facts.amount} is above the limit of {policy.max_amount}.")
    if calls_last_hour >= policy.hourly_limit_per_tool:
        reasons.append(
            f"'{tool}' already ran {calls_last_hour} times in the last hour "
            f"(limit {policy.hourly_limit_per_tool})."
        )
    if reasons:
        return Decision(verdict=Verdict.REVIEW, reasons=reasons)
    return Decision(verdict=Verdict.ALLOW, reasons=["Within policy."])
