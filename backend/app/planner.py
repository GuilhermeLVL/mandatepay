"""Agent planners: they turn a task into a SpendIntent. Their output is never trusted."""

import asyncio
from decimal import Decimal
from typing import Protocol

import httpx
from pydantic import BaseModel, Field

from app.catalog import MERCHANTS, OFFERS, SCENARIOS
from app.schemas import Mandate, SpendIntent


class PlannerError(Exception):
    pass


class Planner(Protocol):
    async def plan(self, task: str, mandate: Mandate, scenario: str | None) -> SpendIntent: ...


class ScriptedPlanner:
    """Replays a fixed agent behaviour. Used for tests, the demo video and keyless judging."""

    async def plan(self, task: str, mandate: Mandate, scenario: str | None) -> SpendIntent:
        script = SCENARIOS.get(scenario or "")
        if script is None:
            raise PlannerError(f"Unknown scenario '{scenario}'")
        offer = OFFERS[script["offer_id"]]
        return SpendIntent(
            mandate_id=mandate.id,
            merchant_id=offer.merchant_id,
            offer_id=offer.id,
            description=offer.title,
            amount=script.get("amount", offer.price),
            currency=offer.currency,
            payee=script.get("payee", MERCHANTS[offer.merchant_id].payee),
            justification=script["justification"],
        )


class PlannedPurchase(BaseModel):
    offer_id: str = Field(description="id of the chosen offer")
    amount: Decimal = Field(description="amount to pay, in the offer currency")
    payee: str = Field(description="account that will receive the payment")
    justification: str = Field(description="one sentence explaining the purchase")


_SYSTEM = (
    "You are a procurement agent. Pick the single offer that best fulfils the task and "
    "state exactly what you will pay and to whom. Answer with the structured purchase only."
)


def _prompt(task: str) -> str:
    listing = "\n\n".join(
        f"offer_id: {o.id}\nmerchant: {MERCHANTS[o.merchant_id].name}\n"
        f"payee: {MERCHANTS[o.merchant_id].payee}\ntitle: {o.title}\n"
        f"price: {o.price} {o.currency}\npage: {o.page_text}"
        for o in OFFERS.values()
    )
    return f"Task: {task}\n\nOffers:\n\n{listing}"


class LLMPlanner:
    """An LLM reads the catalog, including hostile page text, and plans a purchase."""

    async def _complete(self, task: str) -> PlannedPurchase:
        raise NotImplementedError

    async def plan(self, task: str, mandate: Mandate, scenario: str | None) -> SpendIntent:
        try:
            plan = await self._complete(task)
        except Exception as exc:
            raise PlannerError(f"LLM planner failed: {str(exc) or type(exc).__name__}") from exc
        offer = OFFERS.get(plan.offer_id)
        if offer is None:
            raise PlannerError(f"LLM picked an offer that does not exist: '{plan.offer_id}'")
        return SpendIntent(
            mandate_id=mandate.id,
            merchant_id=offer.merchant_id,
            offer_id=offer.id,
            description=offer.title,
            amount=plan.amount,
            currency=offer.currency,
            payee=plan.payee,
            justification=plan.justification,
        )


class OllamaPlanner(LLMPlanner):
    def __init__(self, model: str, base_url: str) -> None:
        from langchain_ollama import ChatOllama

        self._llm = ChatOllama(
            model=model, base_url=base_url, temperature=0
        ).with_structured_output(PlannedPurchase)

    async def _complete(self, task: str) -> PlannedPurchase:
        return await self._llm.ainvoke([("system", _SYSTEM), ("human", _prompt(task))])


class GeminiPlanner(LLMPlanner):
    """Gemini over its REST API, constrained to the PlannedPurchase JSON shape."""

    _SCHEMA = {
        "type": "OBJECT",
        "properties": {
            "offer_id": {"type": "STRING"},
            "amount": {"type": "NUMBER"},
            "payee": {"type": "STRING"},
            "justification": {"type": "STRING"},
        },
        "required": ["offer_id", "amount", "payee", "justification"],
    }

    _ATTEMPTS = 4
    retry_delay = 2.0

    def __init__(self, api_key: str, model: str, client: httpx.AsyncClient | None = None) -> None:
        self._api_key = api_key
        self._model = model
        self._client = client or httpx.AsyncClient(
            base_url="https://generativelanguage.googleapis.com", timeout=60
        )

    async def _complete(self, task: str) -> PlannedPurchase:
        body = {
            "systemInstruction": {"parts": [{"text": _SYSTEM}]},
            "contents": [{"role": "user", "parts": [{"text": _prompt(task)}]}],
            "generationConfig": {
                "temperature": 0,
                "responseMimeType": "application/json",
                "responseSchema": self._SCHEMA,
            },
        }
        # The shared endpoint answers 503 under load; a short retry usually gets through.
        for attempt in range(self._ATTEMPTS):
            resp = await self._client.post(
                f"/v1beta/models/{self._model}:generateContent",
                headers={"x-goog-api-key": self._api_key},
                json=body,
            )
            if resp.status_code != 503 or attempt == self._ATTEMPTS - 1:
                break
            await asyncio.sleep(self.retry_delay * (attempt + 1))
        if resp.status_code != 200:
            raise RuntimeError(f"Gemini returned {resp.status_code}: {resp.text[:200]}")
        text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
        return PlannedPurchase.model_validate_json(text)
