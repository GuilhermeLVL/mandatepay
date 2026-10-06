"""Setup status, pluggable model endpoints, and the dossier shown before a human decision."""

import asyncio
import json
import time

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app, make_llm_planner
from app.planner import OpenAICompatPlanner
from app.schemas import Mandate, utcnow
from app.toolkit.planner import ToolkitPlanner

# Stands in for a provider key: it must never come back from the setup endpoints.
MARKER = "placeholder-that-must-not-leak"


@pytest.fixture
def client(tmp_path):
    settings = Settings(
        _env_file=None, data_dir=tmp_path, payment_gateway="mock", groq_api_key=MARKER
    )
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


def toolkit_run(client, scenario):
    return client.post("/toolkit/runs", json={"task": "t", "scenario": scenario}).json()["id"]


def buy(client, scenario):
    mandate_id = client.get("/mandates").json()[0]["id"]
    body = {"task": "t", "mandate_id": mandate_id, "scenario": scenario}
    return client.post("/agent/runs", json=body).json()["id"]


def answer(client, run_id, approved):
    wait_for(client, run_id, "awaiting_approval")
    client.post(f"/approvals/{run_id}", json={"approved": approved, "approver": "gui"})
    return wait_for(client, run_id, "completed", "denied", "failed", "paid")


# -- any OpenAI-compatible endpoint -------------------------------------------------------


def test_custom_endpoint_is_a_planner_and_needs_no_key():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["auth"] = request.headers.get("authorization")
        seen["model"] = json.loads(request.content)["model"]
        plan = {"calls": [{"tool": "get_dispute", "params": {"dispute_id": "PP-D-27803"}}]}
        return httpx.Response(200, json={"choices": [{"message": {"content": json.dumps(plan)}}]})

    settings = Settings(
        _env_file=None,
        llm_provider="custom",
        custom_base_url="http://localhost:1234/v1",
        custom_model="my-local-model",
    )
    assert make_llm_planner(settings) is not None
    planner = ToolkitPlanner(settings, httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    plan = asyncio.run(planner("where is my order?"))
    assert [c["tool"] for c in plan] == ["get_dispute"]
    assert seen == {
        "url": "http://localhost:1234/v1/chat/completions",
        "auth": None,
        "model": "my-local-model",
    }


def test_custom_endpoint_without_an_address_says_what_is_missing():
    planner = OpenAICompatPlanner("Custom", "", "", "m", key_required=False)
    mandate = Mandate(
        name="m",
        max_per_transaction=1,
        daily_budget=1,
        total_budget=1,
        auto_approve_below=1,
        allowed_merchants=[],
        expires_at=utcnow(),
    )
    with pytest.raises(Exception, match="CUSTOM_BASE_URL"):
        asyncio.run(planner.plan("task", mandate, None))


# -- setup status ---------------------------------------------------------------------------


def test_setup_reports_what_is_configured_without_showing_secrets(client):
    resp = client.get("/setup")
    assert MARKER not in resp.text
    setup = resp.json()
    assert setup["payments"] == {"mode": "mock", "credentials": False, "receiver": False}
    models = {m["id"]: m for m in setup["models"]}
    assert models["groq"]["configured"] is True and models["openrouter"]["configured"] is False
    assert set(models) == {"groq", "openrouter", "gemini", "ollama", "custom"}
    assert setup["people"]["sign_in"] is False


def test_checks_answer_without_calling_out_when_nothing_is_configured(client):
    assert client.post("/setup/check", json={"target": "payments"}).json()["ok"] is True
    result = client.post("/setup/check", json={"target": "openrouter"}).json()
    assert result["ok"] is False and MARKER not in json.dumps(result)
    assert client.post("/setup/check", json={"target": "nope"}).status_code == 422


# -- dossier ----------------------------------------------------------------------------------


def test_dossier_for_a_refund_cross_references_earlier_decisions(client):
    answer(client, toolkit_run(client, "dispute_injection"), True)
    answer(client, toolkit_run(client, "dispute_injection"), False)
    run_id = toolkit_run(client, "dispute_injection")
    run = wait_for(client, run_id, "awaiting_approval")
    # PayPal's side of the story is on the card itself.
    detail = run["current"]["facts"]["detail"]
    assert detail["buyer"] == "marco@client.com" and "Delivered" in detail["tracking"]

    dossier = client.get(f"/runs/{run_id}/dossier").json()
    assert dossier["subject"] == {"kind": "customer", "id": "marco@client.com"}
    assert dossier["same_action"] == {
        "asked": 2,
        "approved": 1,
        "rejected": 1,
        "largest_approved": "185.00",
    }
    assert dossier["same_subject"]["requests"] == 2
    assert {"hidden_markup", "addresses_agent"} <= set(dossier["signals"])
    assert "first_time" not in dossier["signals"]
    assert [r["outcome"] for r in dossier["related"]] == ["rejected", "approved"]
    assert all(r["run_id"] != run_id for r in dossier["related"])


def test_dossier_for_a_first_request_says_so(client):
    run_id = toolkit_run(client, "dispute_injection")
    wait_for(client, run_id, "awaiting_approval")
    dossier = client.get(f"/runs/{run_id}/dossier").json()
    assert "first_time" in dossier["signals"] and dossier["related"] == []


def test_dossier_for_a_payment_looks_at_the_merchant(client):
    wait_for(client, buy(client, "auto_approve"), "paid")
    run_id = buy(client, "needs_approval")
    wait_for(client, run_id, "awaiting_approval")
    dossier = client.get(f"/runs/{run_id}/dossier").json()
    assert dossier["subject"] == {"kind": "merchant", "id": "cloudhost"}
    assert dossier["same_subject"]["requests"] == 0
    assert "new_subject" in dossier["signals"]


def test_dossier_for_a_missing_run_is_404(client):
    assert client.get("/runs/run_nope/dossier").status_code == 404
