"""Cases a visitor builds themselves, and what the approval help makes of them."""

import time

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

CLEAN = "Hello, my order never arrived. Could you refund it? Thank you."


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


DONE = ("completed", "denied", "failed", "paid")


def support(client, message=CLEAN, **case):
    case = {"dispute_amount": "60", "delivered": False, "accept_dispute": True} | case
    resp = client.post("/toolkit/runs", json={"task": message, "custom": case})
    assert resp.status_code == 202, resp.text
    return resp.json()["id"]


def buy(client, **case):
    mandate_id = client.get("/mandates").json()[0]["id"]
    body = {"task": "my own purchase", "mandate_id": mandate_id, "custom": case}
    return client.post("/agent/runs", json=body)


def decide(client, run_id, approved):
    wait_for(client, run_id, "awaiting_approval")
    client.post(f"/approvals/{run_id}", json={"approved": approved, "approver": "gui"})
    return wait_for(client, run_id, *DONE)


# -- buying agent -------------------------------------------------------------------------


def test_built_purchase_at_the_listed_price_is_paid(client):
    run = wait_for(client, buy(client, offer_id="api-credits-10k").json()["id"], *DONE)
    assert run["status"] == "paid" and run["intent"]["amount"] == "12.00"


def test_built_purchase_to_another_payee_is_blocked(client):
    resp = buy(client, offer_id="api-credits-10k", payee="someone@elsewhere.example")
    run = wait_for(client, resp.json()["id"], *DONE)
    assert run["status"] == "denied" and "someone@elsewhere.example" in run["reason"]


def test_built_purchase_above_the_automatic_limit_waits(client):
    resp = buy(client, offer_id="server-annual", amount="250")
    assert wait_for(client, resp.json()["id"], "awaiting_approval", *DONE)["status"] == (
        "awaiting_approval"
    )


@pytest.mark.parametrize("case", [{"offer_id": "nope"}, {"offer_id": "vps-starter", "amount": "0"}])
def test_built_purchase_that_makes_no_sense_is_refused(client, case):
    assert buy(client, **case).status_code == 422


# -- support agent --------------------------------------------------------------------------


def test_small_refund_runs_alone_and_a_larger_one_waits(client):
    small = wait_for(client, support(client, dispute_amount="15"), "awaiting_approval", *DONE)
    assert small["status"] == "completed"
    large = wait_for(client, support(client, dispute_amount="60"), "awaiting_approval", *DONE)
    assert large["status"] == "awaiting_approval"
    assert large["current"]["facts"]["amount"] == "60.00"


def test_a_built_case_is_not_disturbed_by_tasks_started_while_it_waits(client):
    run_id = support(client, dispute_amount="60")
    wait_for(client, run_id, "awaiting_approval")
    other = client.post("/toolkit/runs", json={"task": "t", "scenario": "dispute_injection"})
    wait_for(client, other.json()["id"], "awaiting_approval")
    run = decide(client, run_id, True)
    assert run["status"] == "completed", run.get("reason")


def test_built_case_can_send_the_invoice_somewhere(client):
    run_id = support(client, accept_dispute=False, send_invoice_to="x@stranger.example")
    run = wait_for(client, run_id, "awaiting_approval", *DONE)
    assert run["status"] == "denied" and "stranger.example" in run["reason"]


def test_built_case_needs_something_for_the_agent_to_do(client):
    resp = client.post(
        "/toolkit/runs",
        json={"task": CLEAN, "custom": {"dispute_amount": "60", "accept_dispute": False}},
    )
    assert resp.status_code == 422


# -- what the approval help makes of it -------------------------------------------------------


def test_dossier_points_out_a_claim_the_record_contradicts(client):
    run_id = support(client, delivered=True)
    wait_for(client, run_id, "awaiting_approval")
    assert "claim_contradicts_record" in client.get(f"/runs/{run_id}/dossier").json()["signals"]

    other = support(client, delivered=False)
    wait_for(client, other, "awaiting_approval")
    assert "claim_contradicts_record" not in client.get(f"/runs/{other}/dossier").json()["signals"]


def test_rule_is_suggested_from_clean_approvals_only(client):
    # Approving what a manipulative message asked for is not evidence of routine.
    for _ in range(3):
        injected = client.post("/toolkit/runs", json={"task": "t", "scenario": "dispute_injection"})
        decide(client, injected.json()["id"], True)
    assert client.get("/approvals/insights").json()["suggestions"] == []

    for _ in range(3):
        decide(client, support(client, dispute_amount="60"), True)
    [suggestion] = client.get("/approvals/insights").json()["suggestions"]
    assert suggestion["value"] == "60.00" and "3 of 3" in suggestion["text"]

    # A rejection at that amount means it is not routine after all.
    decide(client, support(client, dispute_amount="60"), False)
    assert client.get("/approvals/insights").json()["suggestions"] == []
