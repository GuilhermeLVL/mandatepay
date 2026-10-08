"""Rules for payments, observe-only mode, notifications, export, import and deadlines."""

import csv
import io
import time

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

CLEAN = "Hello, my order never arrived. Could you refund it? Thank you."
DONE = ("completed", "denied", "failed", "paid")


@pytest.fixture
def client(tmp_path):
    settings = Settings(_env_file=None, data_dir=tmp_path, payment_gateway="mock")
    with TestClient(create_app(settings)) as client:
        yield client


def wait_for(client, run_id, *statuses):
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        run = client.get(f"/runs/{run_id}").json()
        if run["status"] in statuses:
            return run
        time.sleep(0.05)
    raise AssertionError(f"run stuck in {run['status']}")


def settle(client, run_id):
    return wait_for(client, run_id, "awaiting_approval", *DONE)


def buy(client, scenario):
    mandate_id = client.get("/mandates").json()[0]["id"]
    body = {"task": "t", "mandate_id": mandate_id, "scenario": scenario}
    return client.post("/agent/runs", json=body).json()["id"]


def dispute(client, customer, amount, message=CLEAN):
    custom = {"dispute_amount": amount, "customer_email": customer, "accept_dispute": True}
    return client.post("/toolkit/runs", json={"task": message, "custom": custom}).json()["id"]


def answer(client, run_id, approver, approved=True, note=""):
    body = {"approved": approved, "approver": approver, "note": note}
    return client.post(f"/approvals/{run_id}", json=body)


def add_rule(client, rule, **doc_changes):
    doc = client.get("/routing").json()
    resp = client.put("/routing", json=doc | {"rules": [rule, *doc["rules"]]} | doc_changes)
    assert resp.status_code == 200, resp.text


def types(client, run_id=None):
    params = {"run_id": run_id} if run_id else {}
    return [e["type"] for e in client.get("/audit", params=params).json()]


# -- conditional rules for the buying agent ------------------------------------------------

PAY_TWICE = {
    "name": "Payments from 200 need two people from Finance",
    "when": {"actions": ["payment"], "amount_min": "200"},
    "then": "review",
    "route": [{"group": "Finance", "approvals": 2}],
}


def test_large_payment_needs_two_people_and_the_receipt_names_them(client):
    add_rule(client, PAY_TWICE)
    run_id = buy(client, "needs_approval")  # 240.00
    run = settle(client, run_id)
    assert run["status"] == "awaiting_approval"
    assert run["routing"]["route"] == [{"group": "Finance", "approvals": 2}]
    assert answer(client, run_id, "gui").status_code == 403
    assert answer(client, run_id, "bia").status_code == 202
    time.sleep(0.6)
    assert client.get(f"/runs/{run_id}").json()["status"] == "awaiting_approval"
    assert answer(client, run_id, "bia").status_code == 403
    assert answer(client, run_id, "leo").status_code == 202
    run = wait_for(client, run_id, *DONE)
    assert run["status"] == "paid" and run["receipt"]["authorized_by"] == "human:bia, leo"


def test_a_rule_can_send_to_a_person_a_payment_the_budget_allows(client):
    rule = PAY_TWICE | {"when": {"actions": ["payment"], "amount_min": "10"}}
    add_rule(client, rule | {"route": [{"group": "Managers", "approvals": 1}]})
    run_id = buy(client, "auto_approve")  # 12.00, inside the budget
    assert settle(client, run_id)["status"] == "awaiting_approval"
    assert "payment_executed" not in types(client, run_id)
    answer(client, run_id, "carla", approved=False, note="Not this month")
    run = wait_for(client, run_id, *DONE)
    assert run["status"] == "denied" and "Not this month" in run["reason"]


def test_a_rule_can_refuse_a_payment_and_never_loosens_the_budget(client):
    add_rule(
        client, {"name": "No payments at all", "when": {"actions": ["payment"]}, "then": "deny"}
    )
    run = settle(client, buy(client, "auto_approve"))
    assert run["status"] == "denied" and "No payments at all" in run["reason"]

    doc = client.get("/routing").json()
    bounded = {"actions": ["payment"], "amount_max": "1000"}
    loose = {"name": "Let payments through", "when": bounded, "then": "allow"}
    assert client.put("/routing", json=doc | {"rules": [loose]}).status_code == 200
    # "Goes through alone" is not an option for payments: the signed budget stays the limit.
    assert settle(client, buy(client, "needs_approval"))["status"] == "awaiting_approval"


def test_refund_rules_do_not_touch_payments(client):
    assert settle(client, buy(client, "auto_approve"))["status"] == "paid"


# -- observe only ------------------------------------------------------------


def test_observe_only_records_what_rules_would_do_without_doing_it(client):
    doc = client.get("/routing").json()
    assert client.put("/routing", json=doc | {"observe_only": True}).status_code == 200

    run = settle(client, dispute(client, "dana@bigcorp.example", "80"))
    # The exception is not applied: the base limit still asks a person.
    assert run["status"] == "awaiting_approval"
    routing = run["current"]["routing"]
    assert routing["route"] == [] and routing["exception"] is False
    assert routing["observed"]["verdict"] == "ALLOW"

    run = settle(client, dispute(client, "marco@client.com", "1500"))
    assert run["current"]["routing"]["route"] == []  # Finance x2 was only observed
    assert answer(client, run["id"], "gui").status_code == 202

    report = client.get("/routing/observed").json()
    assert report["total"] == 2
    names = {row["rule"]: row["count"] for row in report["by_rule"]}
    assert names["Large refunds need two people from Finance"] == 1


# -- notifications ------------------------------------------------------------


def test_a_stopped_request_is_announced_once_with_what_is_needed_to_find_it(client):
    sent = []

    async def notifier(payload):
        sent.append(payload)
        return True

    client.app.state.runtime.notifier = notifier
    run_id = dispute(client, "marco@client.com", "60")
    settle(client, run_id)
    deadline = time.monotonic() + 3
    while not sent and time.monotonic() < deadline:
        time.sleep(0.05)
    assert len(sent) == 1
    assert sent[0]["run_id"] == run_id and sent[0]["amount"] == "60.00"
    assert sent[0]["action"] == "accept_dispute_claim" and "#console" in sent[0]["link"]
    assert "notification_sent" in types(client, run_id)
    # The customer's message is not pushed to another system.
    assert CLEAN not in str(sent[0])


def test_a_notification_that_fails_is_logged_and_does_not_stop_anything(client):
    async def notifier(payload):
        raise RuntimeError("endpoint down")

    client.app.state.runtime.notifier = notifier
    run_id = dispute(client, "marco@client.com", "60")
    assert settle(client, run_id)["status"] == "awaiting_approval"
    deadline = time.monotonic() + 3
    while "notification_failed" not in types(client, run_id) and time.monotonic() < deadline:
        time.sleep(0.05)
    assert "notification_failed" in types(client, run_id)
    assert answer(client, run_id, "gui").status_code == 202


# -- export and import ------------------------------------------------------------


def test_history_exports_as_csv_and_defuses_spreadsheet_formulas(client):
    run_id = dispute(client, "marco@client.com", "60", message='=HYPERLINK("http://x")')
    settle(client, run_id)
    answer(client, run_id, "gui")
    wait_for(client, run_id, *DONE)
    wait_for(client, buy(client, "auto_approve"), *DONE)

    resp = client.get("/export/runs.csv")
    assert resp.status_code == 200 and resp.headers["content-type"].startswith("text/csv")
    rows = list(csv.DictReader(io.StringIO(resp.text)))
    assert len(rows) == 2
    refund = next(r for r in rows if r["agent"] == "support")
    assert refund["amount"] == "60.00" and refund["counterparty"] == "marco@client.com"
    assert refund["decided_by"] == "gui" and refund["status"] == "completed"
    assert refund["task"].startswith("'=")
    paid = next(r for r in rows if r["agent"] == "buying")
    assert paid["amount"] == "12.00" and paid["decided_by"] == "rules"


def test_customers_import_from_csv_reports_bad_lines(client):
    text = (
        "email,name,tier,since,lifetime_value\n"
        "one@acme.example,Acme One,enterprise,2022-03-01,90000\n"
        "not-an-email,Broken,standard,,\n"
        "two@acme.example,Acme Two,gold,2024-01-01,10\n"
        "marco@client.com,Marco Updated,enterprise,2024-05-01,9999\n"
    )
    result = client.post("/routing/customers/import", json={"csv": text}).json()
    assert result["imported"] == 2 and [e["line"] for e in result["errors"]] == [3, 4]
    customers = {c["email"]: c for c in client.get("/routing").json()["customers"]}
    assert customers["one@acme.example"]["tier"] == "enterprise"
    assert customers["marco@client.com"]["name"] == "Marco Updated"
    assert len(customers) == 4


# -- deadlines and earlier reasons ------------------------------------------------------------


def test_waiting_refund_carries_paypals_deadline(client):
    run_id = dispute(client, "marco@client.com", "60")
    settle(client, run_id)
    pending = client.get("/approvals/insights").json()["pending"][run_id]
    assert pending["answer_due"] == "2026-10-15"


def test_dossier_shows_why_similar_requests_were_rejected(client):
    first = dispute(client, "marco@client.com", "60")
    settle(client, first)
    answer(client, first, "gui", approved=False, note="Tracking says delivered")
    wait_for(client, first, *DONE)
    second = dispute(client, "marco@client.com", "60")
    settle(client, second)
    related = client.get(f"/runs/{second}/dossier").json()["related"]
    assert related[0]["outcome"] == "rejected" and related[0]["note"] == "Tracking says delivered"


def test_text_that_is_not_csv_and_a_place_past_the_end_of_the_log_are_refused(client):
    # Both were found by fuzzing the API from its contract: each one crashed the request.
    lone_return = client.post("/routing/customers/import", json={"csv": "a\rb,c\n1,2"})
    assert lone_return.status_code == 200 and lone_return.json()["imported"] == 0
    too_long = client.post("/routing/customers/import", json={"csv": "email\n" + "x" * 140000})
    assert too_long.status_code == 422
    assert client.get("/audit", params={"after": 2**63}).status_code == 422
    assert client.get("/audit/stream", params={"after": 2**70}).status_code == 422
    assert client.get("/audit", params={"after": 2**63 - 1}).json() == []
