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
