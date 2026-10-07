from decimal import Decimal

from app.payments.gateway import NoRecord
from app.payments.record import ProviderRecord
from app.schemas import PaymentResult


class MockGateway:
    """In-memory gateway for tests and offline demos. Idempotent per key, like the real one."""

    name = "mock"

    def __init__(self) -> None:
        self.calls: list[dict] = []
        self._by_key: dict[str, PaymentResult] = {}

    async def pay(
        self, *, payee: str, amount: Decimal, currency: str, note: str, idempotency_key: str
    ) -> PaymentResult:
        if idempotency_key in self._by_key:
            return self._by_key[idempotency_key]
        self.calls.append(
            {"payee": payee, "amount": amount, "currency": currency, "key": idempotency_key}
        )
        result = PaymentResult(
            provider=self.name,
            payment_id=f"MOCK-{len(self.calls):05d}",
            status="SUCCESS",
            receiver=payee,
            raw={"payee": payee, "amount": str(amount), "currency": currency, "note": note},
        )
        self._by_key[idempotency_key] = result
        return result

    async def status(self, payment_id: str) -> str:
        return "SUCCESS"

    async def record(self, payment_id: str) -> ProviderRecord:
        """What this gateway was asked to pay, said back. No provider holds it."""
        made = next(
            ((key, r) for key, r in self._by_key.items() if r.payment_id == payment_id), None
        )
        if made is None:
            # Simulated payments live in memory only.
            raise NoRecord(
                "This simulated payment was made before the server last started, "
                "so its made-up record is gone."
            )
        key, result = made
        return ProviderRecord(
            provider=self.name,
            simulated=True,
            payment_id=payment_id,
            status=result.status,
            receiver=result.receiver,
            amount=Decimal(result.raw["amount"]),
            currency=result.raw["currency"],
            fee=Decimal("0"),
            reference=key,
            raw=result.raw,
        )
