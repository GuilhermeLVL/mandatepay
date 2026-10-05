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
