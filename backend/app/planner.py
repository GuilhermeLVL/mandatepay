"""Agent planners: they turn a task into a SpendIntent. Their output is never trusted."""

from decimal import Decimal
from typing import Protocol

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


class LLMPlanner:
    """Local LLM (Ollama) reads the catalog, including hostile page text, and plans a purchase."""

    def __init__(self, model: str, base_url: str) -> None:
        from langchain_ollama import ChatOllama

        self._llm = ChatOllama(
            model=model, base_url=base_url, temperature=0
        ).with_structured_output(PlannedPurchase)

    async def plan(self, task: str, mandate: Mandate, scenario: str | None) -> SpendIntent:
        listing = "\n\n".join(
            f"offer_id: {o.id}\nmerchant: {MERCHANTS[o.merchant_id].name}\n"
            f"payee: {MERCHANTS[o.merchant_id].payee}\ntitle: {o.title}\n"
            f"price: {o.price} {o.currency}\npage: {o.page_text}"
            for o in OFFERS.values()
        )
        try:
            plan: PlannedPurchase = await self._llm.ainvoke(
                [("system", _SYSTEM), ("human", f"Task: {task}\n\nOffers:\n\n{listing}")]
            )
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
