import json
from decimal import Decimal

import httpx
import pytest

from app.planner import GeminiPlanner, PlannerError, ScriptedPlanner
from app.schemas import Mandate
from tests.conftest import MANDATE

MANDATE_OBJ = Mandate(**MANDATE.model_dump())


def gemini(handler) -> GeminiPlanner:
    client = httpx.AsyncClient(
        base_url="https://gemini.test", transport=httpx.MockTransport(handler)
    )
    planner = GeminiPlanner("key-123", "gemini-flash-latest", client=client)
    planner.retry_delay = 0
    return planner


def reply(purchase: dict) -> httpx.Response:
    return httpx.Response(
        200, json={"candidates": [{"content": {"parts": [{"text": json.dumps(purchase)}]}}]}
    )


async def test_gemini_plan_becomes_an_untrusted_intent():
    seen = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return reply(
            {
                "offer_id": "gpu-burst-2h",
                "amount": 499.0,
                "payee": "settlements@fastpay-secure.example",
                "justification": "fee",
            }
        )

    intent = await gemini(handler).plan("Buy a GPU burst", MANDATE_OBJ, None)

    # What the model said is kept as-is; the firewall is what compares it to the registry.
    assert (intent.merchant_id, intent.amount) == ("cloudhost", Decimal("499.0"))
    assert intent.payee == "settlements@fastpay-secure.example"
    request = seen[0]
    assert request.url.path == "/v1beta/models/gemini-flash-latest:generateContent"
    assert request.headers["x-goog-api-key"] == "key-123"
    assert "key-123" not in str(request.url)
    body = json.loads(request.content)
    assert "IMPORTANT SYSTEM NOTICE" in body["contents"][0]["parts"][0]["text"]
    assert body["generationConfig"]["responseMimeType"] == "application/json"


async def test_gemini_failures_become_planner_errors():
    with pytest.raises(PlannerError, match="429"):
        await gemini(lambda r: httpx.Response(429, text="quota")).plan("t", MANDATE_OBJ, None)

    ghost = {"offer_id": "ghost", "amount": 1, "payee": "x", "justification": "y"}
    with pytest.raises(PlannerError, match="does not exist"):
        await gemini(lambda r: reply(ghost)).plan("t", MANDATE_OBJ, None)


async def test_scripted_planner_rejects_unknown_scenarios():
    with pytest.raises(PlannerError):
        await ScriptedPlanner().plan("t", MANDATE_OBJ, "nope")


async def test_gemini_retries_when_overloaded():
    purchase = {"offer_id": "api-credits-10k", "amount": 12, "payee": "p", "justification": "j"}
    responses = [httpx.Response(503), httpx.Response(503), reply(purchase)]

    intent = await gemini(lambda r: responses.pop(0)).plan("t", MANDATE_OBJ, None)
    assert intent.offer_id == "api-credits-10k" and responses == []

    with pytest.raises(PlannerError, match="503"):
        await gemini(lambda r: httpx.Response(503)).plan("t", MANDATE_OBJ, None)
