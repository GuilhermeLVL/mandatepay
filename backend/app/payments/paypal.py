"""PayPal Payouts API gateway (Sandbox by default).

The agent pays a vendor out of the mandate owner's PayPal business balance, so no buyer
approval redirect is involved: the human approval already happened in the firewall.
"""

import time
from decimal import Decimal

import httpx

from app.payments.gateway import PaymentError
from app.payments.record import ProviderRecord
from app.schemas import PaymentResult


class PayPalGateway:
    name = "paypal"

    def __init__(
        self,
        client_id: str,
        client_secret: str,
        base_url: str = "https://api-m.sandbox.paypal.com",
        receiver_override: str = "",
        client: httpx.AsyncClient | None = None,
    ) -> None:
        if not client_id or not client_secret:
            raise PaymentError("PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are required")
        self._auth = (client_id, client_secret)
        self._receiver_override = receiver_override
        self._client = client or httpx.AsyncClient(base_url=base_url, timeout=30)
        self._token = ""
        self._token_expires = 0.0

    async def aclose(self) -> None:
        await self._client.aclose()

    async def _access_token(self) -> str:
        if self._token and time.monotonic() < self._token_expires:
            return self._token
        resp = await self._client.post(
            "/v1/oauth2/token", auth=self._auth, data={"grant_type": "client_credentials"}
        )
        if resp.status_code != 200:
            raise PaymentError(f"PayPal auth failed ({resp.status_code}): {resp.text[:200]}")
        body = resp.json()
        self._token = body["access_token"]
        self._token_expires = time.monotonic() + int(body.get("expires_in", 300)) - 60
        return self._token

    async def pay(
        self, *, payee: str, amount: Decimal, currency: str, note: str, idempotency_key: str
    ) -> PaymentResult:
        token = await self._access_token()
        receiver = self._receiver_override or payee
        resp = await self._client.post(
            "/v1/payments/payouts",
            headers={"Authorization": f"Bearer {token}"},
            json={
                # PayPal rejects a repeated sender_batch_id, which makes the payout idempotent.
                "sender_batch_header": {
                    "sender_batch_id": idempotency_key,
                    "email_subject": "Payment authorized by MandatePay AI",
                },
                "items": [
                    {
                        "recipient_type": "EMAIL",
                        "receiver": receiver,
                        "amount": {"value": f"{amount:.2f}", "currency": currency},
                        "note": note[:1000],
                        "sender_item_id": idempotency_key,
                    }
                ],
            },
        )
        if resp.status_code not in (200, 201):
            raise PaymentError(f"PayPal payout failed ({resp.status_code}): {resp.text[:300]}")
        header = resp.json()["batch_header"]
        return PaymentResult(
            provider=self.name,
            payment_id=header["payout_batch_id"],
            status=header["batch_status"],
            receiver=receiver,
            raw={"batch_header": header, "receiver": receiver},
        )

    async def _payout(self, payment_id: str) -> dict:
        token = await self._access_token()
        resp = await self._client.get(
            f"/v1/payments/payouts/{payment_id}", headers={"Authorization": f"Bearer {token}"}
        )
        if resp.status_code != 200:
            raise PaymentError(f"PayPal status failed ({resp.status_code}): {resp.text[:300]}")
        return resp.json()

    async def status(self, payment_id: str) -> str:
        body = await self._payout(payment_id)
        # One item per batch here, and the item settles before the batch header does.
        items = body.get("items") or []
        return items[0]["transaction_status"] if items else body["batch_header"]["batch_status"]

    async def record(self, payment_id: str) -> ProviderRecord:
        body = await self._payout(payment_id)
        header = body.get("batch_header") or {}
        # One item per batch here. A batch still being processed has none yet.
        item = (body.get("items") or [{}])[0]
        sent = item.get("payout_item") or {}
        amount = sent.get("amount") or {}
        errors = item.get("errors") or {}
        return ProviderRecord(
            provider=self.name,
            payment_id=header.get("payout_batch_id", payment_id),
            item_id=item.get("payout_item_id"),
            transaction_id=item.get("transaction_id"),
            status=item.get("transaction_status") or header.get("batch_status", "UNKNOWN"),
            receiver=sent.get("receiver"),
            amount=amount.get("value"),
            currency=amount.get("currency"),
            fee=(item.get("payout_item_fee") or {}).get("value"),
            reference=(header.get("sender_batch_header") or {}).get("sender_batch_id"),
            created_at=header.get("time_created"),
            completed_at=item.get("time_processed") or header.get("time_completed"),
            error=errors.get("message") or errors.get("name"),
            raw=body,
        )
