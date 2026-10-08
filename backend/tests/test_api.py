import base64
import time
from datetime import timedelta

import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from fastapi import Response
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.policy.signing import canonical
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
    report = client.get("/audit/verify").json()
    assert report["valid"] is True and report["head_valid"] is True
    log = client.get("/audit").json()
    head = report["head"]
    assert (head["count"], head["last_hash"]) == (len(log), log[-1]["hash"])
    # Anyone holding the public key can check the head without trusting this server.
    assert head["since"] == 0 and report["unsigned_before"] == 0
    signed = canonical(
        {
            "kind": "audit_head",
            "count": head["count"],
            "last_hash": log[-1]["hash"],
            "since": head["since"],
        }
    )
    key = Ed25519PublicKey.from_public_bytes(base64.b64decode(report["public_key"]))
    key.verify(base64.b64decode(head["signature"]), signed)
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


GUI = {"Authorization": "Bearer code-1"}
ANA = {"Authorization": "Bearer code-2"}
WRONG = {"Authorization": "Bearer nope"}


def test_approving_requires_a_valid_code_and_takes_the_name_from_it(locked):
    me = locked.get("/me").json()
    assert me["sign_in_required"] is True and me["approver"] is None
    assert locked.get("/me", headers=ANA).json()["approver"] == "ana"

    locked.headers.update(GUI)
    run_id = start(locked, "needs_approval")
    wait_for(locked, run_id, "awaiting_approval")
    del locked.headers["Authorization"]
    body = {"approved": True, "approver": "someone-else"}

    assert locked.post(f"/approvals/{run_id}", json=body).status_code == 401
    assert locked.post(f"/approvals/{run_id}", json=body, headers=WRONG).status_code == 401
    assert locked.get(f"/runs/{run_id}", headers=GUI).json()["status"] == "awaiting_approval"

    assert locked.post(f"/approvals/{run_id}", json=body, headers=ANA).status_code == 202
    locked.headers.update(GUI)
    run = wait_for(locked, run_id, "paid", "denied", "failed")
    assert run["receipt"]["authorized_by"] == "human:ana"


def test_mandates_cannot_be_signed_or_revoked_without_a_code(locked):
    mandate_id = locked.get("/mandates", headers=GUI).json()[0]["id"]
    assert locked.post(f"/mandates/{mandate_id}/revoke").status_code == 401
    assert locked.post("/mandates", json={}).status_code == 401
    assert locked.get("/mandates", headers=GUI).json()[0]["revoked"] is False
    assert locked.post(f"/mandates/{mandate_id}/revoke", headers=GUI).status_code == 200


def test_with_sign_in_on_every_route_needs_a_code(locked):
    paths = locked.get("/openapi.json").json()["paths"]
    # Who is asking and whether the server is up: the console needs both to offer sign-in.
    still_open = {("get", "/health"), ("get", "/me")}
    routes = {(method, path) for path, item in paths.items() for method in item}
    assert still_open < routes and len(routes) > 30
    for method, path in sorted(routes - still_open):
        url = path.replace("{run_id}", "nope").replace("{mandate_id}", "nope")
        for headers in ({}, WRONG, {"Authorization": "code-1"}):
            resp = locked.request(method, url, headers=headers, json={})
            assert resp.status_code == 401, f"{method} {path} answered {resp.status_code}"
    for method, path in still_open:
        assert locked.request(method, path).status_code == 200
    assert locked.get("/docs").status_code == 200
    # Nothing was started or read on the way.
    assert locked.get("/runs", headers=GUI).json() == []
    assert locked.get("/mandates", headers=GUI).status_code == 200


def test_the_live_feed_needs_the_header_like_every_other_route(locked, monkeypatch):
    # The real feed never ends; what is under test is who gets as far as opening it.
    monkeypatch.setattr("app.main.EventSourceResponse", lambda stream: Response("opened"))
    assert locked.get("/audit/stream").status_code == 401
    assert locked.get("/audit/stream", headers=WRONG).status_code == 401
    # A code in the address is not a code: addresses end up in logs and history.
    assert locked.get("/audit/stream", params={"code": "code-1"}).status_code == 401
    opened = locked.get("/audit/stream", headers=GUI)
    assert opened.status_code == 200 and opened.text == "opened"


def test_with_sign_in_off_nothing_asks_for_a_code(client):
    assert client.get("/me").json()["sign_in_required"] is False
    assert client.get("/runs").status_code == 200
    assert client.get("/audit", headers=WRONG).status_code == 200
    run = wait_for(client, start(client, "auto_approve"), "paid", "denied", "failed")
    assert run["status"] == "paid"


@pytest.mark.parametrize("earlier", ["mandatepay.db", "payleash.db"])
def test_a_database_from_before_the_rename_is_carried_on(tmp_path, earlier):
    settings = Settings(_env_file=None, data_dir=tmp_path, payment_gateway="mock")
    (tmp_path / earlier).write_bytes(b"old")
    (tmp_path / (earlier + "-wal")).write_bytes(b"pending")
    settings.adopt_old_database()
    assert settings.db_path.read_bytes() == b"old"
    assert (tmp_path / "tollsign.db-wal").read_bytes() == b"pending"
    assert not (tmp_path / earlier).exists()
    assert not (tmp_path / (earlier + "-wal")).exists()
    # Once there is a database under the new name, an old file is left where it is.
    (tmp_path / earlier).write_bytes(b"stray")
    settings.adopt_old_database()
    assert settings.db_path.read_bytes() == b"old"


def test_a_budget_larger_than_any_real_one_is_refused(client):
    body = {
        "name": "Infra",
        "max_per_transaction": "300",
        "daily_budget": "400",
        "total_budget": "1e308",
        "auto_approve_below": "20",
        "allowed_merchants": ["datafeed"],
        "expires_at": (utcnow() + timedelta(days=1)).isoformat(),
    }
    assert client.post("/mandates", json=body).status_code == 422
    assert client.post("/mandates", json=body | {"total_budget": "1000"}).status_code == 201


def test_every_answer_says_how_a_browser_should_take_it(client):
    for path in ("/health", "/runs", "/export/runs.csv", "/nowhere"):
        headers = client.get(path).headers
        assert headers["x-content-type-options"] == "nosniff"
        assert headers["cross-origin-resource-policy"] == "same-site"
