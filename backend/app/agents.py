"""Agents the owner registers, and the base verdict on what one of them asks to do.

A registered agent runs somewhere else. It sends in what it is about to do and waits for the
answer; this server judges and records, and executes nothing. Everything in a request is the
agent's own word, so the verdict here only ever says "go ahead alone" for what the owner put
inside the agent's limit, and sends the rest to a person.
"""

import json
from datetime import datetime
from decimal import Decimal
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from app import dossier
from app.schemas import NOTE_MAX, RunFields, Usage, Verdict, utcnow

# The two agents that are built in. Their ids cannot be registered again.
BUILT_IN = ("support", "buyer")
# What a request may be: the guard's classes other than `read`. A purchase under a signed
# budget is the buying agent's and is not one of them.
Action = Literal["draft", "ledger", "customer_facing", "money_in", "money_out", "destructive"]
_MOVES_MONEY = ("money_in", "money_out")

Currency = Annotated[str, StringConstraints(pattern=r"^[A-Z]{3}$")]
Amount = Annotated[Decimal, Field(ge=0, le=1_000_000_000, max_digits=18, decimal_places=4)]


class AgentSave(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    # Up to what amount a request goes through with nobody looking. None or zero: never.
    alone_below: Amount | None = None
    currency: Currency = "USD"


class RegisteredAgent(AgentSave):
    id: str
    created_at: datetime = Field(default_factory=utcnow)


class RequestCreate(BaseModel):
    """What a registered agent is about to do. Every text in it is shown and never acted on."""

    model_config = ConfigDict(extra="forbid")

    agent: Annotated[str, StringConstraints(min_length=1, max_length=40)]
    action: Action = "money_out"
    # What the approver reads.
    summary: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    amount: Amount | None = None
    # Left out, the currency of the agent's limit.
    currency: Currency | None = None
    recipient: (
        Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
        | None
    ) = None
    # Text from outside that the agent read before asking. Looked at for signs of manipulation.
    message: Annotated[str, StringConstraints(max_length=4000)] = ""
    fields: RunFields = Field(default_factory=dict)
    # What it cost the agent to get to this request, as the agent tells it. Never checked.
    usage: Usage | None = None
    # The id of an earlier run this one comes after. It names it and changes nothing.
    follows: Annotated[str, StringConstraints(min_length=1, max_length=40)] | None = None


class RunAgain(BaseModel):
    """Send a request again as it was, as the same agent or as another one."""

    model_config = ConfigDict(extra="forbid")

    agent: Annotated[str, StringConstraints(min_length=1, max_length=40)] | None = None
    note: Annotated[str, StringConstraints(max_length=NOTE_MAX)] = ""
    # Who is asking, where nobody signs in. With sign-in on the code or key says it, as it
    # does for an approval, and this is not read.
    approver: Annotated[str, StringConstraints(min_length=1, max_length=80)] = "operator"


class OutcomeReport(BaseModel):
    """What the agent says it did after the yes. Its own word, like the request was."""

    model_config = ConfigDict(extra="forbid")

    executed: bool
    # Whatever names the result where it was done: a payment id, a document number.
    reference: Annotated[str, StringConstraints(max_length=120)] | None = None
    error: Annotated[str, StringConstraints(max_length=500)] | None = None
    usage: Usage | None = None


def load(saved: str | None) -> list[RegisteredAgent]:
    return [RegisteredAgent.model_validate(row) for row in json.loads(saved or "[]")]


def dump(agents: list[RegisteredAgent]) -> str:
    return json.dumps([a.model_dump(mode="json") for a in agents])


def judge(agent: RegisteredAgent, request: RequestCreate) -> dict[str, Any]:
    """The base verdict: ALLOW only for what fits the limit the owner gave this agent.

    Never DENY. Refusing is for a rule someone wrote or for the person who answers.
    """
    reasons: list[str] = []
    amount = request.amount
    currency = request.currency or agent.currency
    if dossier.text_signals(request.message):
        reasons.append("The message shows signs of manipulation.")
    if request.action == "destructive":
        reasons.append("'destructive' actions wait for a person.")
    if amount is None and request.action in _MOVES_MONEY:
        # Leaving the amount out must not be a way around the limit.
        reasons.append("The amount involved could not be worked out.")
    if request.action == "money_out" and not request.recipient:
        reasons.append("It does not say who would be paid.")
    if amount is not None:
        if not agent.alone_below:
            reasons.append(f"Every request of '{agent.id}' that involves money waits for a person.")
        elif currency != agent.currency:
            reasons.append(f"Amount is in {currency}, limits are in {agent.currency}.")
        elif amount > agent.alone_below:
            reasons.append(
                f"Amount {amount} is above what '{agent.id}' may do alone "
                f"({agent.alone_below} {agent.currency})."
            )
    if reasons:
        return {"verdict": Verdict.REVIEW.value, "reasons": reasons}
    return {"verdict": Verdict.ALLOW.value, "reasons": [f"Within what '{agent.id}' may do alone."]}
