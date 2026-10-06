import json
import os
from decimal import Decimal
from uuid import uuid4

import httpx
import pytest

from app.payments.gateway import PaymentError
from app.payments.paypal import PayPalGateway

PAY = dict(payee="vendor@example.com", amount=Decimal("12"), currency="USD", note="credits")


def gateway(handler, **kwargs) -> PayPalGateway:
    client = httpx.AsyncClient(
        base_url="https://paypal.test", transport=httpx.MockTransport(handler)
    )
    return PayPalGateway("id", "secret", client=client, **kwargs)


async def test_payout_request_shape_and_token_reuse():
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        if request.url.path == "/v1/oauth2/token":
            return httpx.Response(200, json={"access_token": "tok", "expires_in": 3600})
        return httpx.Response(
            201, json={"batch_header": {"payout_batch_id": "B1", "batch_status": "PENDING"}}
        )

    gw = gateway(handler)
    result = await gw.pay(**PAY, idempotency_key="int_1")
    await gw.pay(**PAY, idempotency_key="int_2")

    assert (result.provider, result.payment_id, result.status) == ("paypal", "B1", "PENDING")
    assert [r.url.path for r in seen].count("/v1/oauth2/token") == 1
    assert seen[0].headers["authorization"].startswith("Basic ")
    payout = seen[1]
    assert payout.headers["authorization"] == "Bearer tok"
    body = json.loads(payout.content)
    assert body["sender_batch_header"]["sender_batch_id"] == "int_1"
    assert body["items"][0]["receiver"] == "vendor@example.com"
    assert body["items"][0]["amount"] == {"value": "12.00", "currency": "USD"}


async def test_sandbox_receiver_override():
    bodies = []

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/v1/oauth2/token":
            return httpx.Response(200, json={"access_token": "tok"})
        bodies.append(json.loads(request.content))
        return httpx.Response(
            201, json={"batch_header": {"payout_batch_id": "B1", "batch_status": "PENDING"}}
        )

    await gateway(handler, receiver_override="sb-buyer@personal.example.com").pay(
        **PAY, idempotency_key="k"
    )
    assert bodies[0]["items"][0]["receiver"] == "sb-buyer@personal.example.com"


async def test_errors_become_payment_errors():
    with pytest.raises(PaymentError, match="auth failed"):
        await gateway(lambda r: httpx.Response(401, json={"error": "invalid_client"})).pay(
            **PAY, idempotency_key="k"
        )

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/v1/oauth2/token":
            return httpx.Response(200, json={"access_token": "tok"})
        return httpx.Response(422, json={"name": "INSUFFICIENT_FUNDS"})

    with pytest.raises(PaymentError, match="INSUFFICIENT_FUNDS"):
        await gateway(handler).pay(**PAY, idempotency_key="k")


def test_missing_credentials_are_rejected():
    with pytest.raises(PaymentError):
        PayPalGateway("", "")


@pytest.mark.sandbox
@pytest.mark.skipif(
    not (os.getenv("PAYPAL_CLIENT_ID") and os.getenv("PAYPAL_SANDBOX_RECEIVER")),
    reason="needs PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET and PAYPAL_SANDBOX_RECEIVER",
)
async def test_real_sandbox_payout():
    gw = PayPalGateway(os.environ["PAYPAL_CLIENT_ID"], os.environ["PAYPAL_CLIENT_SECRET"])
    try:
        result = await gw.pay(
            payee=os.environ["PAYPAL_SANDBOX_RECEIVER"],
            amount=Decimal("1.00"),
            currency="USD",
            note="MandatePay sandbox test",
            idempotency_key=f"test_{uuid4().hex[:12]}",
        )
    finally:
        await gw.aclose()
    assert result.payment_id


async def test_status_reads_the_item_before_the_batch():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/v1/oauth2/token":
            return httpx.Response(200, json={"access_token": "tok"})
        assert request.url.path == "/v1/payments/payouts/B1"
        return httpx.Response(
            200,
            json={
                "batch_header": {"batch_status": "PROCESSING"},
                "items": [{"transaction_status": "SUCCESS"}],
            },
        )

    assert await gateway(handler).status("B1") == "SUCCESS"
