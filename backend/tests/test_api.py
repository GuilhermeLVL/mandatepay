import time
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.schemas import utcnow


@pytest.fixture
def client(tmp_path):
    app = create_app(Settings(_env_file=None, data_dir=tmp_path, payment_gateway="mock"))
    with TestClient(app) as client:
        yield client


def wait_for(client: TestClient, run_id: str, *statuses: str) -> dict:
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        run = client.get(f"/runs/{run_id}").json()
        if run["status"] in statuses:
            return run
        time.sleep(0.05)
    raise AssertionError(f"run stuck in {run['status']}")


def start(client: TestClient, scenario: str) -> str:
    mandate_id = client.get("/mandates").json()[0]["id"]
    resp = client.post(
        "/agent/runs", json={"task": "t", "mandate_id": mandate_id, "scenario": scenario}
    )
    assert resp.status_code == 202
    return resp.json()["id"]


def test_demo_mandate_is_seeded_and_signed(client):
    mandates = client.get("/mandates").json()
    assert len(mandates) == 1 and mandates[0]["signature"]
    assert client.get("/health").json() == {"status": "ok", "gateway": "mock"}
    assert len(client.get("/catalog").json()["scenarios"]) == 4


def test_create_mandate_validates_merchants(client):
    body = {
        "name": "x",
        "max_per_transaction": "10",
        "daily_budget": "10",
        "total_budget": "10",
        "auto_approve_below": "5",
        "allowed_merchants": ["nope"],
        "expires_at": (utcnow() + timedelta(days=1)).isoformat(),
    }
    assert client.post("/mandates", json=body).status_code == 422
    body["allowed_merchants"] = ["datafeed"]
    assert client.post("/mandates", json=body).status_code == 201
    assert len(client.get("/mandates").json()) == 2


def test_approval_flow_over_http(client):
    run_id = start(client, "needs_approval")
    wait_for(client, run_id, "awaiting_approval")
    assert [r["id"] for r in client.get("/approvals").json()] == [run_id]

    resp = client.post(f"/approvals/{run_id}", json={"approved": True, "approver": "gui"})
    assert resp.status_code == 202
    run = wait_for(client, run_id, "paid", "denied", "failed")

    assert run["status"] == "paid"
    assert run["receipt"]["provider_payment_id"].startswith("MOCK-")
    assert client.get("/approvals").json() == []
    assert client.post(f"/approvals/{run_id}", json={"approved": True}).status_code == 409
    assert client.get("/audit/verify").json()["valid"] is True
    types = [e["type"] for e in client.get("/audit", params={"run_id": run_id}).json()]
    assert types[0] == "run_started" and types[-1] == "run_finished"


def test_injection_run_is_denied_over_http(client):
    run = wait_for(client, start(client, "prompt_injection"), "paid", "denied", "failed")
    assert run["status"] == "denied"


def test_unknown_ids_return_errors(client):
    assert client.get("/runs/nope").status_code == 404
    assert client.post("/approvals/nope", json={"approved": True}).status_code == 404
    assert client.post("/mandates/nope/revoke").status_code == 404
    bad = client.post("/agent/runs", json={"task": "t", "mandate_id": "nope", "scenario": "x"})
    assert bad.status_code == 404
    mandate_id = client.get("/mandates").json()[0]["id"]
    bad = client.post("/agent/runs", json={"task": "t", "mandate_id": mandate_id, "scenario": "x"})
    assert bad.status_code == 422


def test_sandbox_receiver_is_recorded_on_the_receipt_only_when_it_differs(client):
    run = wait_for(client, start(client, "auto_approve"), "paid", "denied", "failed")
    assert run["receipt"]["payee"] == "billing@datafeed.example"
    assert run["receipt"]["delivered_to"] is None


def test_simulation_shows_what_other_limits_would_have_done(client):
    wait_for(client, start(client, "auto_approve"), "paid")
    wait_for(client, start(client, "needs_approval"), "awaiting_approval")
    wait_for(client, start(client, "prompt_injection"), "denied")
    mandate_id = client.get("/mandates").json()[0]["id"]

    same = client.post(f"/mandates/{mandate_id}/simulate", json={}).json()
    assert same["total"] == 3
    assert same["before"] == same["after"] == {"ALLOW": 1, "REVIEW": 1, "DENY": 1}

    looser = client.post(
        f"/mandates/{mandate_id}/simulate", json={"auto_approve_below": "250"}
    ).json()
    assert looser["after"] == {"ALLOW": 2, "REVIEW": 0, "DENY": 1}  # the injection stays denied

    stricter = client.post(
        f"/mandates/{mandate_id}/simulate", json={"allowed_merchants": []}
    ).json()
    assert stricter["after"] == {"ALLOW": 0, "REVIEW": 2, "DENY": 1}

    assert client.get("/mandates").json()[0]["auto_approve_below"] == "20"  # nothing was saved
    assert client.post("/mandates/nope/simulate", json={}).status_code == 404


@pytest.fixture
def locked(tmp_path):
    settings = Settings(
        _env_file=None,
        data_dir=tmp_path,
        payment_gateway="mock",
        approvers="gui:code-1, ana:code-2",
    )
    with TestClient(create_app(settings)) as client:
        yield client


def test_approving_requires_a_valid_code_and_takes_the_name_from_it(locked):
    me = locked.get("/me").json()
    assert me["sign_in_required"] is True and me["approver"] is None
    ana = {"Authorization": "Bearer code-2"}
    assert locked.get("/me", headers=ana).json()["approver"] == "ana"

    run_id = start(locked, "needs_approval")
    wait_for(locked, run_id, "awaiting_approval")
    body = {"approved": True, "approver": "someone-else"}

    assert locked.post(f"/approvals/{run_id}", json=body).status_code == 401
    wrong = {"Authorization": "Bearer nope"}
    assert locked.post(f"/approvals/{run_id}", json=body, headers=wrong).status_code == 401
    assert locked.get(f"/runs/{run_id}").json()["status"] == "awaiting_approval"

    assert locked.post(f"/approvals/{run_id}", json=body, headers=ana).status_code == 202
    run = wait_for(locked, run_id, "paid", "denied", "failed")
    assert run["receipt"]["authorized_by"] == "human:ana"


def test_mandates_cannot_be_signed_or_revoked_without_a_code(locked):
    mandate_id = locked.get("/mandates").json()[0]["id"]
    assert locked.post(f"/mandates/{mandate_id}/revoke").status_code == 401
    assert locked.post("/mandates", json={}).status_code in (401, 422)
    assert locked.get("/mandates").json()[0]["revoked"] is False
    gui = {"Authorization": "Bearer code-1"}
    assert locked.post(f"/mandates/{mandate_id}/revoke", headers=gui).status_code == 200
