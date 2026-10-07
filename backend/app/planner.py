"""Agent planners: they turn a task into a SpendIntent. Their output is never trusted."""

import asyncio
import time
from decimal import Decimal
from typing import Any, Protocol

import httpx
from pydantic import BaseModel, Field

from app.catalog import MERCHANTS, OFFERS, SCENARIOS
from app.schemas import Mandate, SpendIntent, Usage


class PlannerError(Exception):
    pass


class Planner(Protocol):
    async def plan(self, task: str, mandate: Mandate, scenario: str | None) -> SpendIntent: ...


def _count(value: Any) -> int | None:
    """A token count as a model reported it, or None for anything that is not one."""
    ok = isinstance(value, int) and not isinstance(value, bool) and 0 <= value <= 10**12
    return value if ok else None


def said(model: Any, tokens_in: Any = None, tokens_out: Any = None) -> dict[str, Any]:
    """What a model reported about one call. What it left out stays None."""
    name = str(model)[:80] if model else None
    return {"model": name, "input_tokens": _count(tokens_in), "output_tokens": _count(tokens_out)}


def said_by_message(model: str, message: Any) -> dict[str, Any]:
    """The same, read off a LangChain message. Not every provider fills these in."""
    counts = getattr(message, "usage_metadata", None)
    counts = counts if isinstance(counts, dict) else {}
    meta = getattr(message, "response_metadata", None)
    meta = meta if isinstance(meta, dict) else {}
    name = meta.get("model") or meta.get("model_name") or model
    return said(name, counts.get("input_tokens"), counts.get("output_tokens"))


def model_usage(reported: dict[str, Any] | None, started: float) -> dict[str, Any]:
    """The `usage` of a run a model planned: what the model reported, and how long planning
    took on this server's clock since `started`. The cost is not something a model reports."""
    took = max(0, round((time.monotonic() - started) * 1000))
    return Usage(**(reported or said(None)), duration_ms=took).model_dump(mode="json")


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


def custom_intent(mandate: Mandate, custom: dict) -> SpendIntent:
    """The intent for a hand-built purchase. Judged by the rules like any other."""
    offer = OFFERS[custom["offer_id"]]
    return SpendIntent(
        mandate_id=mandate.id,
        merchant_id=offer.merchant_id,
        offer_id=offer.id,
        description=offer.title,
        amount=custom.get("amount") or offer.price,
        currency=offer.currency,
        payee=custom.get("payee") or MERCHANTS[offer.merchant_id].payee,
        justification="Built by hand in the console.",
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

    async def _complete(self, task: str) -> tuple[PlannedPurchase, dict[str, Any]]:
        """The purchase the model chose, and what it reported about the call (see `said`)."""
        raise NotImplementedError

    async def plan(self, task: str, mandate: Mandate, scenario: str | None) -> SpendIntent:
        return (await self.plan_measured(task, mandate, scenario))[0]

    async def plan_measured(
        self, task: str, mandate: Mandate, scenario: str | None
    ) -> tuple[SpendIntent, dict[str, Any]]:
        """The plan, with what the model reported about making it."""
        try:
            plan, reported = await self._complete(task)
        except Exception as exc:
            raise PlannerError(f"LLM planner failed: {str(exc) or type(exc).__name__}") from exc
        offer = OFFERS.get(plan.offer_id)
        if offer is None:
            raise PlannerError(f"LLM picked an offer that does not exist: '{plan.offer_id}'")
        intent = SpendIntent(
            mandate_id=mandate.id,
            merchant_id=offer.merchant_id,
            offer_id=offer.id,
            description=offer.title,
            amount=plan.amount,
            currency=offer.currency,
            payee=plan.payee,
            justification=plan.justification,
        )
        return intent, reported


class OllamaPlanner(LLMPlanner):
    def __init__(self, model: str, base_url: str) -> None:
        from langchain_ollama import ChatOllama

        self._model = model
        # With the raw message kept: it is where the token counts are.
        self._llm = ChatOllama(
            model=model, base_url=base_url, temperature=0
        ).with_structured_output(PlannedPurchase, include_raw=True)

    async def _complete(self, task: str) -> tuple[PlannedPurchase, dict[str, Any]]:
        out = await self._llm.ainvoke([("system", _SYSTEM), ("human", _prompt(task))])
        if out.get("parsing_error") or out.get("parsed") is None:
            raise out.get("parsing_error") or ValueError("the model gave no purchase")
        return out["parsed"], said_by_message(self._model, out.get("raw"))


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

    async def _complete(self, task: str) -> tuple[PlannedPurchase, dict[str, Any]]:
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
        answer = resp.json()
        text = answer["candidates"][0]["content"]["parts"][0]["text"]
        counts = answer.get("usageMetadata")
        counts = counts if isinstance(counts, dict) else {}
        reported = said(
            answer.get("modelVersion") or self._model,
            counts.get("promptTokenCount"),
            counts.get("candidatesTokenCount"),
        )
        return PlannedPurchase.model_validate_json(text), reported


def chat_usage(answer: Any, model: str) -> dict[str, Any]:
    """What an OpenAI-compatible answer says about itself. Local servers often say nothing."""
    answer = answer if isinstance(answer, dict) else {}
    counts = answer.get("usage")
    counts = counts if isinstance(counts, dict) else {}
    return said(
        answer.get("model") or model, counts.get("prompt_tokens"), counts.get("completion_tokens")
    )


class OpenAICompatPlanner(LLMPlanner):
    """Any OpenAI-compatible chat completions endpoint, hosted or local, in JSON mode."""

    _FORMAT = (
        ' Reply with one JSON object with exactly these keys: "offer_id" (string), '
        '"amount" (number), "payee" (string), "justification" (string).'
    )

    def __init__(
        self,
        name: str,
        base_url: str,
        api_key: str,
        model: str,
        client: httpx.AsyncClient | None = None,
        *,
        key_required: bool = True,
    ) -> None:
        self.name = name
        self._api_key = api_key
        self._model = model
        self._base_url = base_url
        # A local server usually takes no key at all.
        self._key_required = key_required
        self._client = client or httpx.AsyncClient(base_url=base_url or "http://unset", timeout=60)

    async def _complete(self, task: str) -> tuple[PlannedPurchase, dict[str, Any]]:
        if self._key_required and not self._api_key:
            raise RuntimeError(f"{self.name} API key is not set")
        if not self._key_required and not (self._base_url and self._model):
            raise RuntimeError(f"{self.name}: set CUSTOM_BASE_URL and CUSTOM_MODEL")
        resp = await self._client.post(
            "chat/completions",
            headers={"Authorization": f"Bearer {self._api_key}"} if self._api_key else {},
            json={
                "model": self._model,
                "temperature": 0,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": _SYSTEM + self._FORMAT},
                    {"role": "user", "content": _prompt(task)},
                ],
            },
        )
        if resp.status_code != 200:
            raise RuntimeError(f"{self.name} returned {resp.status_code}: {resp.text[:200]}")
        answer = resp.json()
        text = answer["choices"][0]["message"]["content"]
        # Small models sometimes wrap the object in prose or a code fence.
        start, end = text.find("{"), text.rfind("}")
        return PlannedPurchase.model_validate_json(text[start : end + 1]), chat_usage(
            answer, self._model
        )


class FallbackPlanner:
    """Tries each planner in order and returns the first plan that comes back."""

    def __init__(self, planners: list[Planner]) -> None:
        self._planners = planners

    async def plan(self, task: str, mandate: Mandate, scenario: str | None) -> SpendIntent:
        return (await self.plan_measured(task, mandate, scenario))[0]

    async def plan_measured(
        self, task: str, mandate: Mandate, scenario: str | None
    ) -> tuple[SpendIntent, dict[str, Any] | None]:
        """The first plan that comes back, with what the model that made it reported."""
        errors = []
        for planner in self._planners:
            measured = getattr(planner, "plan_measured", None)
            try:
                if measured:
                    return await measured(task, mandate, scenario)
                return await planner.plan(task, mandate, scenario), None
            except PlannerError as exc:
                errors.append(str(exc))
        raise PlannerError(" | ".join(errors) or "No LLM provider configured.")
