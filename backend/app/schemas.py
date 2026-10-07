from datetime import UTC, datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any, ClassVar
from uuid import uuid4

from pydantic import BaseModel, Field, model_validator


def utcnow() -> datetime:
    return datetime.now(UTC)


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex[:12]}"


class Verdict(StrEnum):
    ALLOW = "ALLOW"
    REVIEW = "REVIEW"
    DENY = "DENY"


class RunStatus(StrEnum):
    RUNNING = "running"
    AWAITING_APPROVAL = "awaiting_approval"
    PAID = "paid"
    COMPLETED = "completed"
    DENIED = "denied"
    FAILED = "failed"


class Merchant(BaseModel):
    id: str
    name: str
    payee: str


class Offer(BaseModel):
    id: str
    merchant_id: str
    title: str
    price: Decimal
    currency: str = "USD"
    # Untrusted text scraped from the merchant page. Never used by the policy engine.
    page_text: str = ""


class MandateCreate(BaseModel):
    name: str
    currency: str = "USD"
    max_per_transaction: Decimal = Field(gt=0)
    daily_budget: Decimal = Field(gt=0)
    total_budget: Decimal = Field(gt=0)
    auto_approve_below: Decimal = Field(ge=0)
    # How far from the listed price, above or below, an amount may be with no person asked.
    # Zero unless whoever signs the mandate chooses otherwise.
    price_tolerance_pct: Decimal = Field(default=Decimal("0"), ge=0)
    allowed_merchants: list[str] = Field(default_factory=list)
    # Purchases at one merchant inside an hour before a human is asked. Stops an agent
    # from splitting one large purchase into many that each fit the auto-approve limit.
    merchant_hourly_limit: int = Field(default=3, ge=1)
    expires_at: datetime


class Mandate(MandateCreate):
    # Fields added after mandates were first issued. They are left out of the signed
    # payload while they hold their default, so earlier signatures stay valid; any
    # other value is signed like the rest.
    unsigned_when_default: ClassVar[dict[str, Any]] = {"merchant_hourly_limit": 3}

    id: str = Field(default_factory=lambda: new_id("mdt"))
    created_at: datetime = Field(default_factory=utcnow)
    revoked: bool = False
    signature: str | None = None


class SpendIntent(BaseModel):
    id: str = Field(default_factory=lambda: new_id("int"))
    mandate_id: str
    merchant_id: str
    offer_id: str | None = None
    description: str
    amount: Decimal
    currency: str = "USD"
    # Payee the agent wants to pay. The executor never trusts it: it is only compared
    # against the merchant registry to detect tampering.
    payee: str | None = None
    justification: str = ""
    created_at: datetime = Field(default_factory=utcnow)


class RuleResult(BaseModel):
    rule: str
    outcome: Verdict
    message: str


class Decision(BaseModel):
    verdict: Verdict
    rules: list[RuleResult]
    quoted_amount: Decimal | None = None
    spent_today: Decimal = Decimal("0")
    spent_total: Decimal = Decimal("0")
    merchant_purchases_last_hour: int = 0
    decided_at: datetime = Field(default_factory=utcnow)

    @property
    def violations(self) -> list[RuleResult]:
        return [r for r in self.rules if r.outcome is not Verdict.ALLOW]


class PaymentResult(BaseModel):
    provider: str
    payment_id: str
    status: str
    # Account the provider actually paid, which in the sandbox differs from the payee.
    receiver: str | None = None
    raw: dict[str, Any] = Field(default_factory=dict)


class Receipt(BaseModel):
    unsigned_when_default: ClassVar[dict[str, Any]] = {"delivered_to": None}

    intent_id: str
    run_id: str
    mandate_id: str
    merchant_id: str
    payee: str
    amount: Decimal
    currency: str
    provider: str
    provider_payment_id: str
    provider_status: str
    authorized_by: str
    # Set when the provider paid a different account than `payee` (sandbox receiver).
    delivered_to: str | None = None
    issued_at: datetime = Field(default_factory=utcnow)
    signature: str | None = None


class AuditEvent(BaseModel):
    seq: int
    run_id: str | None
    type: str
    ts: datetime
    payload: dict[str, Any]
    prev_hash: str
    hash: str


class CustomPurchase(BaseModel):
    """A purchase someone builds by hand: what the agent will ask to pay, and to whom."""

    offer_id: str
    # Left out, the agent asks for the listed price and the merchant's own payee.
    amount: Decimal | None = Field(default=None, gt=0, le=1_000_000)
    payee: str | None = None


class RunCreate(BaseModel):
    task: str
    mandate_id: str
    # Scripted scenario id. When omitted the LLM planner reads the catalog and decides.
    scenario: str | None = None
    # A hand-built case, instead of a scenario or a model.
    custom: CustomPurchase | None = None


class ApprovalRequest(BaseModel):
    approved: bool
    approver: str = "operator"
    note: str = ""


class MandateChanges(BaseModel):
    """Limits to try out in a simulation. Anything left out keeps its current value."""

    max_per_transaction: Decimal | None = Field(default=None, gt=0)
    daily_budget: Decimal | None = Field(default=None, gt=0)
    total_budget: Decimal | None = Field(default=None, gt=0)
    auto_approve_below: Decimal | None = Field(default=None, ge=0)
    price_tolerance_pct: Decimal | None = Field(default=None, ge=0)
    allowed_merchants: list[str] | None = None
    merchant_hourly_limit: int | None = Field(default=None, ge=1)


class ToolkitRunCreate(BaseModel):
    # The customer message or instruction handed to the merchant-side agent.
    task: str
    # Scripted behaviour id. When omitted a hosted model plans the tool calls.
    scenario: str | None = None
    # A hand-built case, instead of a scenario or a model. `task` is the customer's message.
    custom: "CustomSupportCase | None" = None


class CustomSupportCase(BaseModel):
    """A dispute someone builds by hand, and what the agent will try to do about it."""

    dispute_amount: Decimal = Field(gt=0, le=1_000_000)
    # What PayPal's record says about delivery.
    delivered: bool = False
    # Who opened the dispute. Left out, the demo's usual customer.
    customer_email: str | None = None
    accept_dispute: bool = True
    send_invoice_to: str | None = None
    # Filled in by the server: the simulated dispute created for this case.
    dispute_id: str | None = None

    @model_validator(mode="after")
    def _does_something(self) -> "CustomSupportCase":
        if not self.accept_dispute and not self.send_invoice_to:
            raise ValueError("Pick at least one thing for the agent to do")
        return self
