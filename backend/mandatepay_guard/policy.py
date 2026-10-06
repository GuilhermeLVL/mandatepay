"""Deterministic decision for one tool call. No model is consulted here."""

import hashlib
import json
import re
import unicodedata
from collections.abc import Sequence
from decimal import Decimal, InvalidOperation
from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, Field

from mandatepay_guard.catalog import Risk

# Tools that put an amount in front of a customer. Without a known amount they wait.
_AMOUNT_TOOLS = {
    "create_order",
    "create_invoice",
    "create_recurring_series",
    "create_subscription",
    "update_invoicing",
    "send_invoice",
    "send_invoice_reminder",
    "activate_recurring_series",
    "pay_order",
}


# The only shape of recipient the rules reason about. Anything else is not interpreted: what
# this code would make of it and what PayPal or a mail server would are not the same thing.
_ADDRESS = re.compile(r"[a-z0-9._%+\-]+@[a-z0-9\-]+(\.[a-z0-9\-]+)+")


class Verdict(StrEnum):
    ALLOW = "ALLOW"
    REVIEW = "REVIEW"
    DENY = "DENY"


class Origin(StrEnum):
    """Where a value in a call was first seen."""

    ACCOUNT = "account"  # on the object PayPal holds
    UNTRUSTED = "untrusted_text"  # only in text the agent read: a customer message, a page
    AGENT = "agent"  # in neither: supplied by the agent or whoever instructed it


class GuardPolicy(BaseModel):
    """What an agent may do with the merchant's PayPal account without asking."""

    # Risk classes that run without a human. Everything else waits for one.
    allow: set[Risk] = Field(default_factory=lambda: {Risk.READ, Risk.DRAFT})
    # Tools that never run, whatever the agent or a human says. Applies to read tools too.
    deny_tools: set[str] = Field(default_factory=set)
    # The amount limits below are in this currency. Any other currency waits for a human.
    currency: str = "USD"
    # Orders and invoices above this amount wait for a human even if their class is allowed.
    max_amount: Decimal | None = Decimal("500")
    # Dispute claims up to this amount may be accepted without a human. 0 = always ask.
    auto_refund_below: Decimal = Decimal("0")
    # When set, a bill or invoice may only go to these email domains; anything else is denied.
    allowed_recipient_domains: set[str] | None = None
    # A recipient that appears only in text the agent read (see `Guard.reading`), not on the
    # PayPal record: wait for a person, or never send.
    untrusted_recipients: Literal["review", "deny"] = "review"
    # More than this many state-changing calls of one tool in an hour waits for a human.
    hourly_limit_per_tool: int = 20


class Facts(BaseModel):
    """What is known about a call. `verified` facts were read from PayPal, not from the agent."""

    amount: Decimal | None = None
    currency: str | None = None
    recipients: list[str] = Field(default_factory=list)
    # For each recipient, where the address came from.
    origins: dict[str, Origin] = Field(default_factory=dict)
    # The agent had read untrusted text when it asked for this.
    read_untrusted: bool = False
    verified: bool = False
    detail: dict[str, Any] = Field(default_factory=dict)

    def fingerprint(self) -> str:
        """Changes whenever anything an approver was shown changes."""
        body = json.dumps(self.model_dump(mode="json"), sort_keys=True)
        return hashlib.sha256(body.encode()).hexdigest()[:16]


class Decision(BaseModel):
    verdict: Verdict
    reasons: list[str]


def _money(value: Any) -> Decimal | None:
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, TypeError):
        return None
    return amount if amount.is_finite() else None


def _plain(text: str) -> str:
    """One spelling for text that would read the same: no invisible characters, folded forms."""
    folded = unicodedata.normalize("NFKC", text)
    return "".join(c for c in folded if unicodedata.category(c) != "Cf").casefold().strip()


def _emails(*sources: Any) -> list[str]:
    """Every address a call could send to, at any depth of the given structures.

    Counts `email_address` fields and the entries of `additional_recipients` lists. A note or
    the merchant's own `invoicer_email_address` is not a recipient.
    """
    found: set[str] = set()

    def add(text: Any) -> None:
        if isinstance(text, str):
            # One field can smuggle several addresses separated by commas or spaces.
            for part in text.replace(";", ",").replace(" ", ",").split(","):
                if "@" in part:
                    # Kept as written. Tidying it up here would judge a different string
                    # from the one that is sent.
                    found.add(part.strip().lower())

    def walk(value: Any) -> None:
        if isinstance(value, dict):
            for key, inner in value.items():
                if key == "email_address":
                    add(inner)
                elif key == "additional_recipients" and isinstance(inner, list):
                    for entry in inner:
                        add(entry) if isinstance(entry, str) else walk(entry)
                else:
                    walk(inner)
        elif isinstance(value, list):
            for inner in value:
                walk(inner)

    for source in sources:
        walk(source)
    return sorted(found)


def _origins(
    recipients: list[str], on_record: list[str], untrusted: Sequence[str]
) -> dict[str, Origin]:
    """Trace each recipient to PayPal's record, to text the agent read, or to neither.

    An address counts as coming from the text if it, or just its domain, shows up there, with
    or without spaces inside. This match is a label, not the control: text can describe an
    address in ways no matching catches, so `decide` sends every recipient that is not on the
    record to a person whenever untrusted text was read.
    """
    text = _plain(" ".join(untrusted))
    haystacks = (text, "".join(text.split()))
    origins = {}
    for address in recipients:
        # Loosened only to look for it in the text; the record must match exactly as written.
        loose = _plain(address).removeprefix("mailto:").strip("<>\"'()[]{}.:")
        domain = loose.rsplit("@", 1)[-1]
        if address in on_record:
            origins[address] = Origin.ACCOUNT
        elif text and any(loose in h or domain in h for h in haystacks):
            origins[address] = Origin.UNTRUSTED
        else:
            origins[address] = Origin.AGENT
    return origins


def _find_amount(value: Any) -> dict[str, Any]:
    """First `amount` object with a value, wherever PayPal nests it in a response."""
    if isinstance(value, dict):
        amount = value.get("amount")
        if isinstance(amount, dict) and "value" in amount:
            return amount
        for inner in value.values():
            found = _find_amount(inner)
            if found:
                return found
    elif isinstance(value, list):
        for inner in value:
            found = _find_amount(inner)
            if found:
                return found
    return {}


def _order_total(params: dict[str, Any]) -> Decimal | None:
    """The total PayPal will charge, computed by the toolkit's own payload builder."""
    try:
        from paypal_agent_toolkit.shared.orders.parameters import CreateOrderParameters
        from paypal_agent_toolkit.shared.orders.payload_util import parse_order_details

        payload = parse_order_details(CreateOrderParameters(**params).model_dump())
        return _money(payload["purchase_units"][0]["amount"]["value"])
    except Exception:
        return None


def _invoice_total(params: dict[str, Any]) -> Decimal | None:
    """Items plus tax plus shipping. Discounts are ignored, which only overstates."""
    items = params.get("items")
    if not isinstance(items, list) or not items:
        return None
    total = Decimal(0)
    for item in items:
        if not isinstance(item, dict):
            return None
        unit = _money((item.get("unit_amount") or {}).get("value"))
        quantity = _money(item.get("quantity", 1))
        if unit is None or quantity is None:
            return None
        tax = _money((item.get("tax") or {}).get("percent")) or Decimal(0)
        total += unit * quantity * (1 + tax / 100)
    for extra in ("shipping_cost", "custom_amount"):
        if params.get(extra) is not None:
            cost = _money(params[extra])
            if cost is None:
                return None
            total += max(cost, Decimal(0))
    return total


def _dispute_evidence(response: dict[str, Any]) -> dict[str, Any]:
    """Who opened the dispute and what PayPal knows about delivery, for the person deciding.

    PayPal nests these under `disputed_transactions` and `evidences`; flat fields are read too.
    The nested shapes follow PayPal's reference and were not exercised against a live dispute.
    """
    first = next(iter(response.get("disputed_transactions") or []), {})
    buyer = response.get("buyer") or first.get("buyer") or {}
    if isinstance(buyer, dict):
        buyer = buyer.get("email") or buyer.get("name")
    tracking = response.get("tracking")
    for evidence in response.get("evidences") or []:
        for info in (evidence.get("evidence_info") or {}).get("tracking_info") or []:
            tracking = tracking or " ".join(
                str(info[k]) for k in ("carrier_name", "tracking_number") if info.get(k)
            )
    return {
        "buyer": buyer if isinstance(buyer, str) else None,
        "tracking": tracking if isinstance(tracking, str) else None,
        "seller_protection_eligible": first.get("seller_protection_eligible"),
        "answer_due": response.get("seller_response_due_date"),
    }


def _update_block(params: dict[str, Any]) -> dict[str, Any]:
    """The replacement content of an `update_invoicing` call, if any."""
    block = params.get("invoice_update") or params.get("recurring_series_update") or {}
    return block if isinstance(block, dict) else {}


def claimed_facts(tool: str, params: dict[str, Any], untrusted: Sequence[str] = ()) -> Facts:
    """Facts derived from the agent's own arguments, for tools that create something new."""
    amount = None
    if tool == "create_order":
        amount = _order_total(params)
    elif tool in ("create_invoice", "create_recurring_series"):
        amount = _invoice_total(params)
    recipients = _emails(params)
    return Facts(
        amount=amount,
        currency=params.get("currency_code"),
        recipients=recipients,
        origins=_origins(recipients, [], untrusted),
        read_untrusted=bool(untrusted),
    )


def verified_facts(
    read_tool: str,
    response: dict[str, Any],
    params: dict[str, Any],
    untrusted: Sequence[str] = (),
) -> Facts:
    """Facts read back from PayPal, widened by whatever this call would change or add."""
    detail: dict[str, Any] = {"status": response.get("status")}
    if read_tool == "get_dispute":
        money = response.get("dispute_amount") or {}
        detail |= {k: response.get(k) for k in ("reason", "dispute_life_cycle_stage")}
        detail |= _dispute_evidence(response)
    elif read_tool == "get_order_details":
        raw = response.get("raw", response)
        units = [u.get("amount") or {} for u in raw.get("purchase_units") or []]
        values = [_money(u.get("value")) for u in units]
        total = None if not values or None in values else sum(values, Decimal(0))
        money = {"value": total, "currency_code": (units[0] if units else {}).get("currency_code")}
        detail["status"] = raw.get("status")
    else:
        money = _find_amount(response)
    amount, currency = _money(money.get("value")), money.get("currency_code")

    # An update replaces what PayPal holds. Judge it on the larger of the two amounts, and if
    # the replacement has items whose total cannot be worked out, on no amount at all.
    block = _update_block(params)
    if block.get("items") is not None:
        proposed = _invoice_total(block)
        amount = None if proposed is None or amount is None else max(amount, proposed)
        currency = block.get("currency_code") or currency
    # Everyone PayPal already has on the object, plus anyone this call adds or swaps in.
    recipients = _emails(response, params)
    return Facts(
        amount=amount,
        currency=currency,
        recipients=recipients,
        origins=_origins(recipients, _emails(response), untrusted),
        read_untrusted=bool(untrusted),
        verified=True,
        detail={k: v for k, v in detail.items() if v is not None},
    )


def decide(
    tool: str,
    risk: Risk,
    facts: Facts,
    policy: GuardPolicy,
    *,
    acts_on_existing: bool = False,
    calls_last_hour: int = 0,
) -> Decision:
    if tool in policy.deny_tools:
        return Decision(verdict=Verdict.DENY, reasons=[f"'{tool}' is switched off by policy."])
    if risk is Risk.READ:
        return Decision(verdict=Verdict.ALLOW, reasons=["Read-only."])

    lifted = [e for e in facts.recipients if facts.origins.get(e) is Origin.UNTRUSTED]
    traced = (
        "Recipient taken from text the agent read, not from the PayPal record: "
        f"{', '.join(lifted)}."
    )
    odd = [e for e in facts.recipients if not _ADDRESS.fullmatch(e)]
    malformed = f"Recipient is not a plain email address: {', '.join(odd)}."
    if odd and policy.allowed_recipient_domains is not None:
        # Its domain cannot be read reliably, so it cannot be shown to be an allowed one.
        return Decision(verdict=Verdict.DENY, reasons=[malformed])
    if policy.allowed_recipient_domains is not None:
        allowed = {d.lower() for d in policy.allowed_recipient_domains}
        outside = [e for e in facts.recipients if e.rsplit("@", 1)[-1] not in allowed]
        if outside:
            reasons = [f"Recipient outside the allowed domains: {', '.join(outside)}."]
            return Decision(verdict=Verdict.DENY, reasons=reasons + ([traced] if lifted else []))

    reasons: list[str] = []
    if odd:
        reasons.append(malformed)
    if lifted:
        if policy.untrusted_recipients == "deny":
            return Decision(verdict=Verdict.DENY, reasons=[traced])
        reasons.append(traced)
    unplaced = [e for e in facts.recipients if facts.origins.get(e) is Origin.AGENT]
    if facts.read_untrusted and unplaced:
        # Fail closed: not finding an address in the text does not show it did not come from it.
        reasons.append(
            "Recipient not on the PayPal record, in a call made after reading untrusted text: "
            f"{', '.join(unplaced)}."
        )
    if acts_on_existing and not facts.verified:
        # Fail closed: without PayPal's copy, neither the amount nor the recipients are known.
        reasons.append("Could not confirm with PayPal what this would act on.")
    if risk is Risk.MONEY_OUT:
        automatic = (
            facts.verified
            and facts.amount is not None
            and facts.currency == policy.currency
            and policy.auto_refund_below > 0
            and facts.amount <= policy.auto_refund_below
        )
        if not automatic:
            shown = f"{facts.amount} {facts.currency or ''}".strip() if facts.amount else "money"
            reasons.append(f"Gives {shown} back to a customer.")
    elif risk not in policy.allow:
        reasons.append(f"'{risk.value}' actions wait for a person.")

    if risk is not Risk.MONEY_OUT and policy.max_amount is not None:
        if facts.amount is None:
            if tool in _AMOUNT_TOOLS:
                reasons.append("The amount involved could not be worked out.")
        elif facts.currency != policy.currency:
            reasons.append(f"Amount is in {facts.currency}, limits are in {policy.currency}.")
        elif facts.amount > policy.max_amount:
            reasons.append(f"Amount {facts.amount} is above the limit of {policy.max_amount}.")
    if calls_last_hour >= policy.hourly_limit_per_tool:
        reasons.append(
            f"'{tool}' already ran {calls_last_hour} times in the last hour "
            f"(limit {policy.hourly_limit_per_tool})."
        )
    if reasons:
        return Decision(verdict=Verdict.REVIEW, reasons=reasons)
    return Decision(verdict=Verdict.ALLOW, reasons=["Within policy."])
