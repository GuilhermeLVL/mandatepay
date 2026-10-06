"""MandatePay Guard in front of the PayPal Agent Toolkit's `PayPalAPI.run`."""

import json
from decimal import Decimal

import pytest
from paypal_agent_toolkit.shared.api import PayPalAPI
from paypal_agent_toolkit.shared.configuration import Context
from paypal_agent_toolkit.shared.tools import tools as toolkit_tools

from mandatepay_guard import RISK, Approval, GuardPolicy, Risk, protect, risk_of
from mandatepay_guard.guard import Guard

DISPUTE = {"dispute_id": "PP-D-12345", "note": "customer says item never arrived"}
ORDER = {
    "currency_code": "USD",
    "items": [{"name": "Plan", "item_cost": 40, "item_total": 40, "quantity": 1}],
}


class FakeAPI:
    """Stands in for the toolkit's PayPalAPI: records calls, answers lookups."""

    def __init__(self, dispute_amount="80.00"):
        self.calls: list[tuple[str, dict]] = []
        self.dispute_amount = dispute_amount

    def run(self, method: str, params: dict) -> str:
        self.calls.append((method, params))
        if method == "get_dispute":
            if self.dispute_amount is None:
                raise RuntimeError("PayPal is down")
            return json.dumps(
                {
                    "dispute_amount": {"value": self.dispute_amount, "currency_code": "USD"},
                    "reason": "MERCHANDISE_OR_SERVICE_NOT_RECEIVED",
                    "status": "WAITING_FOR_SELLER_RESPONSE",
                }
            )
        if method == "get_invoice":
            return json.dumps(
                {
                    "amount": {"value": "120.00", "currency_code": "USD"},
                    "primary_recipients": [{"billing_info": {"email_address": "ana@client.com"}}],
                }
            )
        return json.dumps({"id": f"{method}-{len(self.calls)}", "status": "CREATED"})

    def executed(self, method: str) -> int:
        return sum(1 for m, _ in self.calls if m == method)


def guarded(api=None, approver=None, **policy):
    api = api or FakeAPI()
    events: list[tuple[str, dict]] = []
    kwargs = {"approver": approver} if approver else {}
    guard = Guard(api, GuardPolicy(**policy), audit=lambda e, p: events.append((e, p)), **kwargs)
    return api, guard, events


def approve(call):
    return Approval(approved=True, approver="gui")


def test_every_toolkit_tool_is_classified():
    names = {t["method"] for t in toolkit_tools}
    assert names - RISK.keys() == set(), "new toolkit tools need a risk class"
    assert risk_of("some_future_tool") is Risk.MONEY_OUT


def test_reads_pass_straight_through():
    api, guard, events = guarded()
    guard.run("list_disputes", {})
    assert api.calls == [("list_disputes", {})]
    assert events == []


def test_accepting_a_dispute_is_never_done_without_a_person_by_default():
    api, guard, events = guarded()
    result = json.loads(guard.run("accept_dispute_claim", DISPUTE))

    assert result["executed"] is False and result["status"] == "rejected"
    assert api.executed("accept_dispute_claim") == 0
    decided = next(p for e, p in events if e == "tool_call_decided")
    # The amount shown to the approver comes from PayPal, not from the agent.
    assert decided["facts"] == {
        "amount": "80.00",
        "currency": "USD",
        "recipients": [],
        "verified": True,
        "detail": {
            "reason": "MERCHANDISE_OR_SERVICE_NOT_RECEIVED",
            "status": "WAITING_FOR_SELLER_RESPONSE",
        },
    }


def test_approved_dispute_runs_once_and_is_audited():
    api, guard, events = guarded(approver=approve)
    guard.run("accept_dispute_claim", DISPUTE)

    assert api.executed("accept_dispute_claim") == 1
    assert [e for e, _ in events] == [
        "tool_call_decided",
        "tool_call_reviewed",
        "tool_call_executed",
    ]


def test_small_refunds_can_be_automatic_but_only_when_paypal_confirms_the_amount():
    api, guard, _ = guarded(FakeAPI(dispute_amount="15.00"), auto_refund_below=Decimal("20"))
    guard.run("accept_dispute_claim", DISPUTE)
    assert api.executed("accept_dispute_claim") == 1

    api, guard, _ = guarded(FakeAPI(dispute_amount="80.00"), auto_refund_below=Decimal("20"))
    guard.run("accept_dispute_claim", DISPUTE)
    assert api.executed("accept_dispute_claim") == 0

    api, guard, _ = guarded(FakeAPI(dispute_amount=None), auto_refund_below=Decimal("20"))
    result = json.loads(guard.run("accept_dispute_claim", DISPUTE))
    assert api.executed("accept_dispute_claim") == 0 and result["executed"] is False


def test_a_retried_call_does_not_create_a_second_order():
    api, guard, events = guarded(allow={Risk.READ, Risk.DRAFT, Risk.CUSTOMER_FACING})
    first = guard.run("create_order", ORDER)
    second = guard.run("create_order", dict(ORDER))

    assert first == second
    assert api.executed("create_order") == 1
    assert events[-1][0] == "tool_call_replayed"

    other = guard.run("create_order", {**ORDER, "notes": "a different order"})
    assert other != first and api.executed("create_order") == 2


def test_amount_above_the_limit_waits_for_a_person():
    api, guard, _ = guarded(allow={Risk.READ, Risk.DRAFT, Risk.CUSTOMER_FACING}, max_amount=30)
    result = json.loads(guard.run("create_order", ORDER))
    assert result["executed"] is False
    assert "above the limit" in result["reasons"][0] or "No approver" in result["reasons"][0]
    assert api.executed("create_order") == 0


def test_invoices_cannot_be_sent_outside_the_allowed_domains():
    params = {"invoice_id": "INV2-AAAA-BBBB-CCCC-DDDD", "additional_recipients": ["x@evil.io"]}
    api, guard, _ = guarded(approver=approve, allowed_recipient_domains={"client.com"})

    result = json.loads(guard.run("send_invoice", params))
    assert result["status"] == "denied" and "x@evil.io" in result["reasons"][0]
    assert api.executed("send_invoice") == 0

    guard.run("send_invoice", {"invoice_id": "INV2-AAAA-BBBB-CCCC-DDDD"})
    assert api.executed("send_invoice") == 1  # ana@client.com, read from PayPal, is allowed


def test_denied_tools_never_run_even_if_someone_would_approve():
    api, guard, _ = guarded(approver=approve, deny_tools={"cancel_subscription"})
    result = json.loads(guard.run("cancel_subscription", {"subscription_id": "I-123"}))
    assert result["status"] == "denied" and api.executed("cancel_subscription") == 0


def test_too_many_calls_in_an_hour_wait_for_a_person():
    api, guard, _ = guarded(hourly_limit_per_tool=2)
    for n in range(3):
        guard.run("create_product", {"name": f"p{n}", "type": "SERVICE"})
    assert api.executed("create_product") == 2


def test_protect_guards_the_real_toolkit_object_in_place():
    api = PayPalAPI(client_id="id", secret="secret", context=Context(sandbox=True))
    seen = []
    protect(api, audit=lambda e, p: seen.append(e))

    # No network: the claim is refused before the lookup result matters, and the lookup itself
    # fails without credentials, which the guard treats as "could not verify".
    result = json.loads(api.run("accept_dispute_claim", DISPUTE))
    assert result["executed"] is False
    assert "tool_call_blocked" in seen


@pytest.mark.parametrize("tool", ["accept_dispute_claim", "pay_order", "cancel_subscription"])
def test_blocked_result_tells_the_model_not_to_retry(tool):
    _, guard, _ = guarded()
    result = json.loads(guard.run(tool, {"dispute_id": "PP-D-1", "order_id": "O1"}))
    assert "Do not retry" in result["instruction"]


def test_guarded_calls_carry_a_paypal_request_id(monkeypatch):
    api = PayPalAPI(client_id="id", secret="secret", context=Context(sandbox=True))
    client = api._paypal_client
    monkeypatch.setattr(client, "get_access_token", lambda: "tok")
    sent = []

    def fake_post(uri, payload):
        sent.append((uri, client.build_headers().get("PayPal-Request-Id")))
        return {"id": "ORDER-1", "status": "CREATED"}

    monkeypatch.setattr(client, "post", fake_post)
    guard = protect(api, GuardPolicy(allow={Risk.READ, Risk.DRAFT, Risk.CUSTOMER_FACING}))

    api.run("create_order", ORDER)
    assert sent == [("/v2/checkout/orders", guard.idempotency_key("create_order", ORDER))]
    assert "PayPal-Request-Id" not in client.build_headers()  # only while a guarded call runs


def test_a_provider_error_is_reported_and_not_remembered():
    class Flaky(FakeAPI):
        fail = True

        def run(self, method, params):
            if method == "create_product" and self.fail:
                self.fail = False
                raise RuntimeError("422 ORDER_NOT_APPROVED")
            return super().run(method, params)

    api, guard, events = guarded(Flaky())
    params = {"name": "p", "type": "SERVICE"}

    failed = json.loads(guard.run("create_product", params))
    assert failed["status"] == "failed" and "ORDER_NOT_APPROVED" in failed["error"]
    assert events[-1][0] == "tool_call_failed"

    ok = json.loads(guard.run("create_product", params))  # same call again really runs
    assert ok["status"] == "CREATED"
