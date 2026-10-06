from decimal import Decimal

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
