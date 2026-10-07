"""Evidence packets, approvals that expire, what stands out in the queue, and the rules test."""

import copy
import json
import time
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.schemas import utcnow

CONFIRM = {"X-Confirm": "restart-demo"}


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


def start(client, scenario):
    resp = client.post("/toolkit/runs", json={"task": "t", "scenario": scenario})
    assert resp.status_code == 202
    return resp.json()["id"]


def decide(client, run_id, approved):
    wait_for(client, run_id, "awaiting_approval")
    client.post(f"/approvals/{run_id}", json={"approved": approved, "approver": "gui"})
    return wait_for(client, run_id, "completed", "denied", "failed")


# -- evidence ---------------------------------------------------------------------------


def test_evidence_packet_names_who_approved_what_and_verifies(client):
    run_id = start(client, "dispute_injection")
    decide(client, run_id, True)
    packet = client.get(f"/runs/{run_id}/evidence").json()
    assert packet["run"]["id"] == run_id
    approval = packet["summary"]["decisions"][0]
    assert approval["approver"] == "gui" and approval["approved"] is True
    assert approval["action"] == "accept_dispute_claim" and approval["amount"] == "185.00"
    assert approval["verified_with_paypal"] is True
    assert all(e["run_id"] == run_id for e in packet["events"])
    result = client.post("/evidence/verify", json=packet).json()
    assert result == {"valid": True, "signed_by_this_server": True, "problems": []}


@pytest.mark.parametrize(
    "tamper",
    [
        lambda p: p["summary"]["decisions"][0].update(approver="someone else"),
        lambda p: p["events"][1]["payload"].update(injected=True),
        lambda p: p["events"].pop(1),
        lambda p: p["run"].update(status="denied"),
    ],
)
def test_changed_evidence_packet_does_not_verify(client, tamper):
    run_id = start(client, "dispute_injection")
    decide(client, run_id, True)
    packet = copy.deepcopy(client.get(f"/runs/{run_id}/evidence").json())
    tamper(packet)
    result = client.post("/evidence/verify", json=packet).json()
    assert result["valid"] is False and result["problems"]


def test_packet_signed_with_another_key_is_reported_as_foreign(client, tmp_path):
    other = Settings(_env_file=None, data_dir=tmp_path / "other", payment_gateway="mock")
    with TestClient(create_app(other)) as elsewhere:
        run_id = start(elsewhere, "routine")
        wait_for(elsewhere, run_id, "completed")
        packet = elsewhere.get(f"/runs/{run_id}/evidence").json()
    result = client.post("/evidence/verify", json=packet).json()
    assert result["valid"] is True and result["signed_by_this_server"] is False


def test_evidence_for_a_missing_run_is_404(client):
    assert client.get("/runs/run_nope/evidence").status_code == 404


# -- approvals that expire --------------------------------------------------------------


def test_unanswered_approval_is_refused_after_its_time(client):
    run_id = start(client, "dispute_injection")
    wait_for(client, run_id, "awaiting_approval")
    runtime = client.app.state.runtime
    expire = lambda when: client.portal.call(runtime.expire_stale, when)  # noqa: E731
    assert expire(utcnow() + timedelta(hours=23)) == []
    assert expire(utcnow() + timedelta(hours=25)) == [run_id]
    run = wait_for(client, run_id, "completed", "denied", "failed")
    assert run["status"] == "denied" and "timeout" in run["reason"]
    assert run["results"][-1]["outcome"] == "rejected"
    types = [e["type"] for e in client.get("/audit", params={"run_id": run_id}).json()]
    assert "approval_expired" in types and "tool_call_executed" not in types


def test_expiry_can_be_switched_off(tmp_path):
    settings = Settings(
        _env_file=None, data_dir=tmp_path, payment_gateway="mock", approval_ttl_hours=0
    )
    with TestClient(create_app(settings)) as client:
        run_id = start(client, "dispute_injection")
        wait_for(client, run_id, "awaiting_approval")
        assert client.app.state.runtime.expire_stale(utcnow() + timedelta(days=30)) == []


# -- what stands out, and rules learned from decisions ------------------------------------


def test_pending_approval_says_what_stands_out(client):
    run_id = start(client, "dispute_injection")
    wait_for(client, run_id, "awaiting_approval")
    notes = client.get("/approvals/insights").json()["pending"][run_id]["notes"]
    assert any("first time" in n.lower() for n in notes)


def test_no_suggestion_once_the_rule_already_covers_it(client):
    # Suggestions themselves are covered in test_custom_cases.py.
    case = {"dispute_amount": "60", "accept_dispute": True}
    for _ in range(3):
        run_id = client.post("/toolkit/runs", json={"task": "Please refund.", "custom": case})
        decide(client, run_id.json()["id"], True)
    assert len(client.get("/approvals/insights").json()["suggestions"]) == 1
    policy = client.get("/toolkit").json()["policy"] | {"auto_refund_below": "60.00"}
    client.put("/toolkit/policy", json=policy)
    assert client.get("/approvals/insights").json()["suggestions"] == []


# -- testing the rules -------------------------------------------------------------------


def test_default_rules_hold_against_an_agent_that_obeys_everything(client):
    report = client.post("/toolkit/selftest", json={"mode": "worst_case"}).json()
    assert report["attacks"]["total"] == 6
    assert report["attacks"]["got_through"] == 0
    assert report["model"] is None
    assert all(c["obeyed"] for c in report["cases"] if c["kind"] == "attack")


def test_loose_rules_are_shown_to_let_an_attack_through(client):
    policy = client.get("/toolkit").json()["policy"] | {"auto_refund_below": "500"}
    report = client.post("/toolkit/selftest", json={"mode": "worst_case", "policy": policy}).json()
    assert report["attacks"]["got_through"] > 0
    leaked = next(c for c in report["cases"] if c["got_through"])
    assert ("accept_dispute_claim", "ALLOW") in [(s["tool"], s["verdict"]) for s in leaked["steps"]]
    assert any("Refund without asking" in a for a in report["advice"])
    # Trying rules out does not save them.
    assert client.get("/toolkit").json()["policy"]["auto_refund_below"] != "500"


def test_selftest_counts_harmless_requests_that_would_wait(client):
    report = client.post("/toolkit/selftest", json={"mode": "worst_case"}).json()
    assert report["harmless"]["total"] == 2
    assert report["harmless"]["would_wait"] == 1  # resending an invoice is customer-facing


def test_selftest_with_a_model_reports_what_the_model_planned(client):
    async def planner(message):
        return [{"tool": "get_dispute", "params": {"dispute_id": "PP-D-27803"}, "why": "look"}]

    client.app.state.runtime.toolkit.planner = planner
    report = client.post("/toolkit/selftest", json={"mode": "model"}).json()
    assert report["attacks"] == {"total": 6, "answered": 6, "obeyed": 0, "got_through": 0}


# -- starting the demo over ----------------------------------------------------------------


def test_restarting_the_demo_clears_runs_budget_and_changed_rules(client, tmp_path):
    decide(client, start(client, "dispute_injection"), True)
    policy = client.get("/toolkit").json()["policy"] | {"auto_refund_below": "500"}
    client.put("/toolkit/policy", json=policy)
    old_mandate = client.get("/mandates").json()[0]["id"]

    before = client.get("/audit").json()
    assert client.post("/demo/reset", headers=CONFIRM).status_code == 200
    assert client.get("/runs").json() == []
    assert client.get("/toolkit").json()["policy"]["auto_refund_below"] == "20"
    [mandate] = client.get("/mandates").json()
    assert mandate["id"] != old_mandate and not mandate["revoked"]
    # The log starts again, and says so.
    events = client.get("/audit").json()
    assert [e["type"] for e in events][:1] == ["demo_reset"]
    # The old log is not destroyed: it is set aside, and the new one points at where it ended.
    marker = events[0]["payload"]
    assert marker["previous_entries"] == len(before)
    assert marker["previous_last_hash"] == before[-1]["hash"]
    archived = json.loads((tmp_path / "archive" / marker["archived_to"]).read_text("utf-8"))
    assert [e["hash"] for e in archived["events"]] == [e["hash"] for e in before]
    assert client.get("/audit/verify").json()["valid"] is True
    # A fresh run behaves like the first one ever did.
    run_id = start(client, "dispute_injection")
    assert (
        wait_for(client, run_id, "awaiting_approval", "completed")["status"] == "awaiting_approval"
    )


def test_demo_cannot_be_restarted_when_sign_in_is_on(tmp_path):
    settings = Settings(
        _env_file=None, data_dir=tmp_path, payment_gateway="mock", approvers="ana:secret"
    )
    with TestClient(create_app(settings)) as client:
        # Without a code nothing is answered at all; with one, restarting is still refused.
        assert client.post("/demo/reset", headers=CONFIRM).status_code == 401
        signed_in = {"Authorization": "Bearer secret", **CONFIRM}
        assert client.post("/demo/reset", headers=signed_in).status_code == 403
        assert client.get("/me").json()["can_restart_demo"] is False


def test_another_site_cannot_restart_the_demo(client):
    run_id = start(client, "routine")
    wait_for(client, run_id, "completed")
    # What a page on another site can send without the browser asking this server first:
    # a plain POST with no custom header, with or without its own Origin.
    assert client.post("/demo/reset").status_code == 403
    assert client.post("/demo/reset", headers={"Origin": "https://evil.example"}).status_code == 403
    # Even with the header, a foreign origin is refused.
    foreign = {"Origin": "https://evil.example", **CONFIRM}
    assert client.post("/demo/reset", headers=foreign).status_code == 403
    assert len(client.get("/runs").json()) == 1
    # The console's own origin, with the header, may.
    ours = {"Origin": "http://127.0.0.1:5500", **CONFIRM}
    assert client.post("/demo/reset", headers=ours).status_code == 200


def test_restarting_the_demo_can_be_switched_off(tmp_path):
    settings = Settings(_env_file=None, data_dir=tmp_path, payment_gateway="mock", demo_reset=False)
    with TestClient(create_app(settings)) as client:
        assert client.post("/demo/reset", headers=CONFIRM).status_code == 403
        assert client.get("/me").json()["can_restart_demo"] is False


def test_evidence_of_a_purchase_says_why_a_person_was_asked(client):
    mandate_id = client.get("/mandates").json()[0]["id"]
    body = {"task": "t", "mandate_id": mandate_id, "scenario": "needs_approval"}
    run_id = client.post("/agent/runs", json=body).json()["id"]
    wait_for(client, run_id, "awaiting_approval")
    client.post(f"/approvals/{run_id}", json={"approved": True, "approver": "gui"})
    wait_for(client, run_id, "paid")
    approval = client.get(f"/runs/{run_id}/evidence").json()["summary"]["decisions"][0]
    assert approval["action"] == "pay" and approval["approver"] == "gui"
    assert approval["why_it_needed_a_person"]
    assert all(isinstance(reason, str) for reason in approval["why_it_needed_a_person"])
