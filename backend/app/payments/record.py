"""What a provider itself recorded for a payment, and how it compares with this server's side.

The console shows numbers this server wrote down. The record is the other side of them: read
from the provider when someone asks, kept whole, and set beside what the agent asked for and
what was approved here, so nobody has to take the numbers on trust.
"""

import hashlib
import json
from datetime import datetime
from decimal import Decimal, InvalidOperation
from typing import Any

from pydantic import BaseModel, Field

from app.schemas import utcnow


def fingerprint(raw: dict[str, Any]) -> str:
    """SHA-256 of the provider's answer, with keys in order so anyone gets the same."""
    text = json.dumps(raw, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(text.encode()).hexdigest()


class ProviderRecord(BaseModel):
    provider: str
    # Made up by the test gateway: no provider holds it.
    simulated: bool = False
    payment_id: str
    # PayPal names a payout three ways: the batch, the item in it, and the transaction.
    item_id: str | None = None
    transaction_id: str | None = None
    status: str
    receiver: str | None = None
    amount: Decimal | None = None
    currency: str | None = None
    fee: Decimal | None = None
    # The id this server sent with the payment, as the provider kept it.
    reference: str | None = None
    created_at: datetime | None = None
    completed_at: datetime | None = None
    error: str | None = None
    fetched_at: datetime = Field(default_factory=utcnow)
    # The provider's answer as it came.
    raw: dict[str, Any]
    raw_hash: str = ""

    def model_post_init(self, _context: Any) -> None:
        if not self.raw_hash:
            self.raw_hash = fingerprint(self.raw)


def _money(value: Any) -> Decimal | None:
    try:
        return None if value in (None, "") else Decimal(str(value))
    except InvalidOperation:
        return None


def _shown(value: Any) -> str | None:
    if value is None or value == "":
        return None
    return f"{value:.2f}" if isinstance(value, Decimal) else str(value)


def _same(one: Any, other: Any) -> bool:
    if isinstance(one, Decimal) or isinstance(other, Decimal):
        return _money(one) == _money(other)
    return str(one).strip().casefold() == str(other).strip().casefold()


def crosscheck(run: dict[str, Any], record: ProviderRecord) -> list[dict[str, Any]]:
    """What was asked, what was approved here and what the provider recorded, line by line.

    `match` is True when the provider's side agrees with what was approved here, False when
    it does not, and None when the provider has not said yet (a payout still being processed
    has no item).
    """
    intent = run.get("intent") or {}
    receipt = run.get("receipt") or {}
    # In the sandbox one test account is paid whoever the payee is; the receipt says so.
    paid_to = receipt.get("delivered_to") or receipt.get("payee")
    lines = [
        ("amount", _money(intent.get("amount")), _money(receipt.get("amount")), record.amount),
        ("currency", intent.get("currency"), receipt.get("currency"), record.currency),
        ("receiver", intent.get("payee"), paid_to, record.receiver),
        ("status", None, receipt.get("provider_status"), record.status),
        ("reference", intent.get("id"), receipt.get("intent_id"), record.reference),
    ]
    return [
        {
            "what": what,
            "asked": _shown(asked),
            "approved": _shown(approved),
            "recorded": _shown(recorded),
            "match": None if recorded is None or approved is None else _same(approved, recorded),
        }
        for what, asked, approved, recorded in lines
    ]
