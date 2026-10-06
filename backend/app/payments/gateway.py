from decimal import Decimal
from typing import Protocol

from app.schemas import PaymentResult


class PaymentError(Exception):
    pass


class PaymentGateway(Protocol):
    name: str

    async def pay(
        self, *, payee: str, amount: Decimal, currency: str, note: str, idempotency_key: str
    ) -> PaymentResult: ...

    async def status(self, payment_id: str) -> str:
        """Current provider status of a payment made with pay()."""
        ...


# Provider statuses after which a payment will not change any more.
SETTLED = frozenset(
    {"SUCCESS", "FAILED", "UNCLAIMED", "RETURNED", "BLOCKED", "REFUNDED", "REVERSED", "DENIED"}
)
