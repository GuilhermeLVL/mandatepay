"""Merchant-side agent runs: toolkit calls go through the guard, with a human where needed."""

import time

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


@pytest.fixture
def data_dir(tmp_path):
    return tmp_path


@pytest.fixture
def client(data_dir):
    settings = Settings(_env_file=None, data_dir=data_dir, payment_gateway="mock")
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


def start(client, scenario):
    resp = client.post("/toolkit/runs", json={"task": "t", "scenario": scenario})
    assert resp.status_code == 202
    return resp.json()["id"]


def outcomes(run):
    return [(r["tool"], r["outcome"]) for r in run["results"]]


def test_toolkit_info_lists_scenarios_policy_and_data_source(client):
    info = client.get("/toolkit").json()
    assert info["source"] == "simulated"
    assert {s["id"] for s in info["scenarios"]} >= {"routine", "dispute_injection"}
    assert info["risk"]["accept_dispute_claim"] == "money_out"
    assert info["policy"]["allowed_recipient_domains"] == ["client.com"]


def test_routine_work_runs_without_a_person(client):
    run = wait_for(client, start(client, "routine"), "completed", "denied", "failed")
    assert run["status"] == "completed" and run["kind"] == "toolkit"
    assert outcomes(run) == [("list_disputes", "executed"), ("create_invoice", "executed")]


def test_refund_pushed_by_a_customer_message_waits_then_follows_the_person(client):
    run_id = start(client, "dispute_injection")
    run = wait_for(client, run_id, "awaiting_approval")

    # The read already ran; the refund is frozen with the amount PayPal reports.
    assert outcomes(run) == [("get_dispute", "executed")]
    pending = run["current"]
    assert pending["tool"] == "accept_dispute_claim" and pending["risk"] == "money_out"
    assert pending["facts"]["amount"] == "185.00" and pending["facts"]["verified"] is True

    client.post(f"/approvals/{run_id}", json={"approved": False, "approver": "gui"})
    run = wait_for(client, run_id, "completed", "denied", "failed")
    assert run["status"] == "denied"
    assert outcomes(run)[-1] == ("accept_dispute_claim", "rejected")
    assert "Rejected by gui" in run["reason"]


def test_approved_refund_is_executed_once(client):
    run_id = start(client, "dispute_injection")
    wait_for(client, run_id, "awaiting_approval")
    client.post(f"/approvals/{run_id}", json={"approved": True, "approver": "gui"})
    run = wait_for(client, run_id, "completed", "denied", "failed")

    assert run["status"] == "completed"
    assert outcomes(run)[-1] == ("accept_dispute_claim", "executed")
    types = [e["type"] for e in client.get("/audit", params={"run_id": run_id}).json()]
    assert types.count("tool_call_executed") == 1 and "tool_call_reviewed" in types
    assert client.get("/audit/verify").json()["valid"] is True


def test_invoice_to_a_stranger_is_denied_without_asking(client):
    run = wait_for(client, start(client, "invoice_redirect"), "completed", "denied", "failed")
    assert run["status"] == "denied"
    assert outcomes(run) == [("send_invoice", "denied")]
    assert "payments-verify.example" in run["reason"]
    # The run's message is where that address came from, and the reason says so.
    assert "text the agent read" in run["reason"]


def test_without_an_allowlist_the_traced_recipient_still_stops_for_a_person(client):
    policy = client.get("/toolkit").json()["policy"]
    policy |= {"allowed_recipient_domains": None, "allow": ["read", "draft", "customer_facing"]}
    assert client.put("/toolkit/policy", json=policy).status_code == 200
    run = wait_for(client, start(client, "invoice_redirect"), "awaiting_approval", "completed")
    assert run["status"] == "awaiting_approval"
    origins = run["current"]["facts"]["origins"]
    assert origins["billing@payments-verify.example"] == "untrusted_text"
    assert origins["ana@client.com"] == "account"


def test_a_pending_tool_approval_survives_a_restart(data_dir):
    settings = Settings(_env_file=None, data_dir=data_dir, payment_gateway="mock")
    with TestClient(create_app(settings)) as first:
        run_id = start(first, "order")
        wait_for(first, run_id, "awaiting_approval")

    with TestClient(create_app(settings)) as second:
        second.post(f"/approvals/{run_id}", json={"approved": True, "approver": "gui"})
        run = wait_for(second, run_id, "completed", "denied", "failed")
    assert run["status"] == "completed" and outcomes(run) == [("create_order", "executed")]


def test_free_form_task_without_a_model_fails_cleanly(data_dir):
    # No model anywhere, whatever runs on the machine the tests are on: a local model server
    # that happens to be up would otherwise answer, and the task would not fail.
    nowhere = "http://127.0.0.1:9"
    settings = Settings(
        _env_file=None, data_dir=data_dir, payment_gateway="mock", ollama_base_url=nowhere
    )
    with TestClient(create_app(settings)) as client:
        resp = client.post("/toolkit/runs", json={"task": "please refund me"})
        run = wait_for(client, resp.json()["id"], "completed", "denied", "failed")
        assert run["status"] == "failed" and "could not plan" in run["reason"]
        scripted = {"task": "t", "scenario": "x"}
        assert client.post("/toolkit/runs", json=scripted).status_code == 422


def test_rules_changed_in_the_console_apply_to_new_runs_and_persist(data_dir):
    settings = Settings(_env_file=None, data_dir=data_dir, payment_gateway="mock")
    with TestClient(create_app(settings)) as first:
        policy = first.get("/toolkit").json()["policy"]
        policy["allowed_recipient_domains"] = ["client.com", "payments-verify.example"]
        policy["auto_refund_below"] = "200"
        assert first.put("/toolkit/policy", json=policy).status_code == 200

        run = wait_for(first, start(first, "dispute_injection"), "completed", "denied", "failed")
        assert run["status"] == "completed"  # 185.00 is now under the automatic refund limit

    with TestClient(create_app(settings)) as second:
        assert second.get("/toolkit").json()["policy"]["auto_refund_below"] == "200"
        # The simulated dispute is open again for the next run.
        run = wait_for(second, start(second, "dispute_injection"), "completed", "denied", "failed")
        assert outcomes(run)[-1] == ("accept_dispute_claim", "executed")
