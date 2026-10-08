from datetime import UTC, datetime
from decimal import Decimal
from enum import StrEnum
from typing import Annotated, Any, ClassVar, Literal
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from app.keys import DEFAULT_DAYS, MAX_DAYS, Agent, Scope


def utcnow() -> datetime:
    return datetime.now(UTC)


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex[:12]}"


# Key of a custom field: what a caller sends with a request and a rule reads as `fields.<key>`.
FIELD_KEY = r"[a-z0-9_]{1,40}"
# Data the caller supplied about a request. Untrusted: only ever shown, or tested by a rule.
RunFields = Annotated[
    dict[
        Annotated[str, StringConstraints(pattern=rf"^{FIELD_KEY}$")],
        Annotated[str, StringConstraints(max_length=200)],
    ],
    Field(max_length=20),
]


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


# No new budget is larger than this: a number with three hundred digits is a mistake, or a
# test. Checked when a budget is created, not on the model, so one already stored still loads.
MOST = Decimal("1000000000")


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
    fields: RunFields = Field(default_factory=dict)


# What a person may answer. "return" is a no that asks the agent to fix it and ask again;
# "forward" hands the step that is waiting to another group and decides nothing.
AnswerAction = Literal["approve", "reject", "return", "forward"]
NOTE_MAX = 500


class ApprovalRequest(BaseModel):
    # Left out when `action` says it.
    approved: bool | None = None
    approver: str = "operator"
    note: str = ""
    # Left out, it follows `approved`.
    action: AnswerAction | None = None
    # For "forward": the group that should decide instead.
    forward_to: Annotated[str, StringConstraints(min_length=1, max_length=60)] | None = None
    # For "approve": a yes to less than was asked. Never more.
    amount: (
        Annotated[Decimal, Field(gt=0, le=1_000_000_000, max_digits=18, decimal_places=4)] | None
    ) = None

    @model_validator(mode="after")
    def _one_answer(self) -> "ApprovalRequest":
        if self.action is None:
            if self.approved is None:
                raise ValueError("Say `approved`, or an `action`")
            self.action = "approve" if self.approved else "reject"
        yes = self.action == "approve"
        if self.approved is None:
            self.approved = yes
        elif self.approved != yes:
            raise ValueError(f"`approved` says the opposite of the action '{self.action}'")
        if (self.forward_to is not None) != (self.action == "forward"):
            raise ValueError("`forward_to` goes with the action 'forward', and only with it")
        if self.amount is not None and not yes:
            raise ValueError("`amount` goes with an approval only")
        if self.action in ("return", "forward") and len(self.note) > NOTE_MAX:
            raise ValueError(f"The note is longer than {NOTE_MAX} characters")
        if self.action == "return" and not self.note.strip():
            raise ValueError("Sending a request back takes a note saying what to fix")
        return self

    def given(self) -> dict[str, Any]:
        """The answer as it is recorded: what every answer says, and what only this one does."""
        answer: dict[str, Any] = {
            "approved": self.approved,
            "approver": self.approver,
            "note": self.note,
        }
        if self.action == "return":
            answer["returned"] = True
        if self.amount is not None:
            answer["amount"] = str(self.amount)
        return answer


class Usage(BaseModel):
    """What getting somewhere cost an agent, as the agent tells it. Shown, never checked."""

    model_config = ConfigDict(extra="forbid")

    model: Annotated[str, StringConstraints(max_length=80)] | None = None
    # Bounded, so a number is never a way to store something very large.
    input_tokens: int | None = Field(default=None, ge=0, le=10**12)
    output_tokens: int | None = Field(default=None, ge=0, le=10**12)
    cost: Annotated[Decimal, Field(ge=0, le=1_000_000, max_digits=13, decimal_places=6)] | None = (
        None
    )
    cost_currency: Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")] = "USD"
    duration_ms: int | None = Field(default=None, ge=0, le=10**12)


class KeyCreate(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    scopes: list[Scope] = Field(min_length=1)
    # Tie the key to one agent: it then starts that agent's runs and no other's.
    agent: Agent | None = None
    # Every key expires. There is no way to ask for one that does not.
    expires_in_days: int = Field(default=DEFAULT_DAYS, ge=1, le=MAX_DAYS)


class ApiKey(BaseModel):
    """A key as stored. The secret is not here: only its hash, and two ends of it for display."""

    id: str = Field(default_factory=lambda: new_id("key"))
    name: str
    prefix: str
    last4: str
    hash: str
    scopes: list[str]
    agent: str | None = None
    created_by: str
    created_at: datetime = Field(default_factory=utcnow)
    expires_at: datetime
    last_used_at: datetime | None = None
    revoked_at: datetime | None = None

    def status(self, now: datetime | None = None) -> str:
        if self.revoked_at:
            return "revoked"
        return "expired" if self.expires_at <= (now or utcnow()) else "active"

    def public(self) -> dict[str, Any]:
        """What may leave the server: everything but the hash."""
        return self.model_dump(mode="json", exclude={"hash"}) | {"status": self.status()}

    def summary(self) -> dict[str, Any]:
        """What the log says about a key when it is created or revoked."""
        fields = {"id", "name", "prefix", "last4", "scopes", "agent", "expires_at"}
        return self.model_dump(mode="json", include=fields)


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
    fields: RunFields = Field(default_factory=dict)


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
