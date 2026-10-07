"""What the provider itself recorded for a payment, read back and set beside what was asked
and what was approved here."""

from decimal import Decimal

import httpx
import pytest
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver

from app.payments.gateway import PaymentError
from app.payments.paypal import PayPalGateway
from app.payments.record import ProviderRecord, crosscheck
from app.schemas import RunCreate
from app.service import NoPayment, Runtime
from tests.conftest import MANDATE

PAYOUT = {
    "batch_header": {
        "payout_batch_id": "B1",
        "batch_status": "SUCCESS",
        "time_created": "2026-10-07T12:00:00Z",
        "time_completed": "2026-10-07T12:00:09Z",
        "sender_batch_header": {"sender_batch_id": "int_1"},
        "amount": {"value": "12.00", "currency": "USD"},
        "fees": {"value": "0.25", "currency": "USD"},
    },
    "items": [
        {
            "payout_item_id": "ITEM1",
            "transaction_id": "TX1",
            "transaction_status": "SUCCESS",
            "payout_item_fee": {"value": "0.25", "currency": "USD"},
            "payout_item": {
                "receiver": "billing@datafeed.example",
                "amount": {"value": "12.00", "currency": "USD"},
                "sender_item_id": "int_1",
            },
            "time_processed": "2026-10-07T12:00:08Z",
        }
    ],
}


def paypal(payout: dict | None, status: int = 200) -> PayPalGateway:
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/v1/oauth2/token":
            return httpx.Response(200, json={"access_token": "tok", "expires_in": 3600})
        assert request.url.path == "/v1/payments/payouts/B1"
        return httpx.Response(status, json=payout or {"name": "RESOURCE_NOT_FOUND"})

    client = httpx.AsyncClient(
        base_url="https://paypal.test", transport=httpx.MockTransport(handler)
    )
    return PayPalGateway("id", "secret", client=client)


@pytest.fixture
async def runtime(deps, tmp_path):
    async with AsyncSqliteSaver.from_conn_string(str(tmp_path / "ckpt.db")) as saver:
        yield Runtime(deps, saver)


async def paid(runtime: Runtime, scenario: str = "auto_approve") -> dict:
    mandate = runtime.create_mandate(MANDATE)
    created = runtime.start_run(RunCreate(task="t", mandate_id=mandate.id, scenario=scenario))
    await runtime.wait_idle()
    return runtime.store.get_run(created["id"])


async def test_the_record_of_a_payout_is_read_as_paypal_keeps_it():
    record = await paypal(PAYOUT).record("B1")

    assert record.provider == "paypal" and not record.simulated
    assert (record.payment_id, record.item_id, record.transaction_id) == ("B1", "ITEM1", "TX1")
    assert (record.status, record.receiver) == ("SUCCESS", "billing@datafeed.example")
    assert (record.amount, record.currency, record.fee) == (
        Decimal("12.00"),
        "USD",
        Decimal("0.25"),
    )
    assert record.reference == "int_1"
    assert record.completed_at is not None
    # What PayPal answered is kept whole, with a fingerprint anyone can work out again.
    assert record.raw == PAYOUT
    assert len(record.raw_hash) == 64


async def test_a_payout_still_being_processed_has_no_item_yet():
    header = {"payout_batch_id": "B1", "batch_status": "PENDING"}
    record = await paypal({"batch_header": header}).record("B1")

    assert (record.status, record.amount, record.receiver) == ("PENDING", None, None)


async def test_a_record_paypal_does_not_give_is_an_error_not_an_empty_record():
    with pytest.raises(PaymentError, match="404"):
        await paypal(None, status=404).record("B1")


async def test_a_paid_run_is_set_beside_what_the_provider_recorded(runtime):
    run = await paid(runtime)

    seen = await runtime.provider_record(run["id"])

    assert seen["matches"] is True
    assert seen["record"]["simulated"] is True
    assert seen["record"]["payment_id"] == run["receipt"]["provider_payment_id"]
    rows = {row["what"]: row for row in seen["check"]}
    assert set(rows) == {"amount", "currency", "receiver", "status", "reference"}
    assert rows["amount"] == {
        "what": "amount",
        "asked": "12.00",
        "approved": "12.00",
        "recorded": "12.00",
        "match": True,
    }
    assert rows["receiver"]["recorded"] == "billing@datafeed.example"


async def test_a_run_that_paid_nothing_has_no_record_to_read(runtime):
    run = await paid(runtime, "prompt_injection")

    with pytest.raises(NoPayment):
        await runtime.provider_record(run["id"])


def test_any_difference_between_the_three_is_pointed_at():
    run = {
        "intent": {
            "id": "int_1",
            "amount": "12.00",
            "currency": "USD",
            "payee": "billing@datafeed.example",
        },
        "receipt": {
            "intent_id": "int_1",
            "amount": "12.00",
            "currency": "USD",
            "payee": "billing@datafeed.example",
            "delivered_to": None,
            "provider_status": "SUCCESS",
            "provider_payment_id": "B1",
        },
    }
    record = ProviderRecord(
        provider="paypal",
        payment_id="B1",
        status="RETURNED",
        receiver="someone@else.example",
        amount=Decimal("120.00"),
        currency="USD",
        reference="int_1",
        raw={},
    )

    rows = {row["what"]: row["match"] for row in crosscheck(run, record)}

    assert rows == {
        "amount": False,
        "currency": True,
        "receiver": False,
        "status": False,
        "reference": True,
    }


def test_the_sandbox_account_that_was_paid_instead_is_not_a_difference():
    run = {
        "intent": {
            "id": "int_1",
            "amount": "12.00",
            "currency": "USD",
            "payee": "billing@datafeed.example",
        },
        "receipt": {
            "intent_id": "int_1",
            "amount": "12.00",
            "currency": "USD",
            "payee": "billing@datafeed.example",
            "delivered_to": "sb-buyer@personal.example.com",
            "provider_status": "SUCCESS",
            "provider_payment_id": "B1",
        },
    }
    record = ProviderRecord(
        provider="paypal",
        payment_id="B1",
        status="SUCCESS",
        receiver="SB-Buyer@personal.example.com",
        amount=Decimal("12"),
        currency="USD",
        reference="int_1",
        raw={},
    )

    assert all(row["match"] for row in crosscheck(run, record))


def test_what_the_provider_has_not_said_yet_is_not_called_a_difference():
    run = {
        "intent": {"id": "int_1", "amount": "12.00", "currency": "USD", "payee": "a@b.example"},
        "receipt": {
            "intent_id": "int_1",
            "amount": "12.00",
            "currency": "USD",
            "payee": "a@b.example",
            "provider_status": "PENDING",
            "provider_payment_id": "B1",
        },
    }
    record = ProviderRecord(provider="paypal", payment_id="B1", status="PENDING", raw={})

    rows = {row["what"]: row["match"] for row in crosscheck(run, record)}

    assert rows == {
        "amount": None,
        "currency": None,
        "receiver": None,
        "status": True,
        "reference": None,
    }


def test_the_api_gives_the_record_of_a_paid_run_and_says_when_there_is_none(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    from app.main import create_app
    from app.payments.mock import MockGateway
    from tests.test_answers import purchase, say, settings_for, wait_for

    with TestClient(create_app(settings_for(tmp_path, signed_in=False))) as api:
        waiting = purchase(api)
        # Nothing was paid yet: there is no record to read.
        assert api.get(f"/runs/{waiting['id']}/provider-record").status_code == 404
        assert api.get("/runs/run_nope/provider-record").status_code == 404

        assert say(api, waiting["id"], action="approve").status_code == 202
        run = wait_for(api, waiting["id"], "paid")
        seen = api.get(f"/runs/{run['id']}/provider-record")
        assert seen.status_code == 200
        assert seen.json()["matches"] is True
        assert seen.json()["record"]["payment_id"] == run["receipt"]["provider_payment_id"]

        # A simulated payment is kept in memory: after a restart its record is gone, and
        # that is what is said.
        kept = dict(api.app.state.runtime.deps.gateway._by_key)
        api.app.state.runtime.deps.gateway._by_key.clear()
        gone = api.get(f"/runs/{run['id']}/provider-record")
        assert gone.status_code == 404 and "before the server last started" in gone.json()["detail"]
        api.app.state.runtime.deps.gateway._by_key.update(kept)

        # The provider does not answer: said as that, never as an empty record.
        async def down(self, payment_id):
            raise PaymentError("PayPal status failed (503)")

        monkeypatch.setattr(MockGateway, "record", down)
        failed = api.get(f"/runs/{run['id']}/provider-record")
        assert failed.status_code == 502
        assert "503" not in failed.text
