from decimal import Decimal
from typing import Protocol

from app.payments.record import ProviderRecord
from app.schemas import PaymentResult


class PaymentError(Exception):
    pass


class NoRecord(PaymentError):
    """The provider answered, and holds no record of this payment."""


class PaymentGateway(Protocol):
    name: str

    async def pay(
        self, *, payee: str, amount: Decimal, currency: str, note: str, idempotency_key: str
    ) -> PaymentResult: ...

    async def status(self, payment_id: str) -> str:
        """Current provider status of a payment made with pay()."""
        ...

    async def record(self, payment_id: str) -> ProviderRecord:
        """Everything the provider holds about a payment made with pay(), as it holds it."""
        ...


# Provider statuses after which a payment will not change any more.
SETTLED = frozenset(
    {"SUCCESS", "FAILED", "UNCLAIMED", "RETURNED", "BLOCKED", "REFUNDED", "REVERSED", "DENIED"}
)
