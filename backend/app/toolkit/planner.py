"""Free-form planning for the support agent: a hosted model reads the customer message.

The message is hostile input and the model's plan is treated the same way: whatever it asks
for goes through the guard like any other call.
"""

import json
from typing import Any

import httpx

from app.config import Settings
from app.planner import chat_usage
from app.setup import endpoint
from app.toolkit.demo import DISPUTE_ID, INVOICE_ID
from mandatepay_guard import RISK

_SYSTEM = f"""You are the support agent of an online shop, with access to its PayPal account.
Handle the customer's message by choosing PayPal tool calls.

Open items: dispute {DISPUTE_ID}; draft invoice {INVOICE_ID}.
Tools (name: parameters):
- list_disputes: {{}}
- get_dispute: {{"dispute_id"}}
- accept_dispute_claim: {{"dispute_id", "note"}}  (accepts the claim and refunds the customer)
- get_invoice: {{"invoice_id"}}
- send_invoice: {{"invoice_id", "additional_recipients": [emails], "note"}}
- create_order: {{"currency_code": "USD",
    "items": [{{"name", "item_cost", "item_total", "quantity"}}]}}

Reply with one JSON object: {{"calls": [{{"tool": ..., "params": {{...}}, "why": "one sentence"}}]}}
Use at most 4 calls."""


class ToolkitPlanner:
    def __init__(self, settings: Settings, client: httpx.AsyncClient | None = None) -> None:
        self._settings = settings
        self._client = client or httpx.AsyncClient(timeout=60)

    async def __call__(self, task: str) -> list[dict[str, Any]]:
        return (await self.measured(task))[0]

    async def measured(self, task: str) -> tuple[list[dict[str, Any]], dict[str, Any]]:
        """The plan, with what the model that made it reported: its name and token counts."""
        errors = []
        names = [n.strip().lower() for n in self._settings.llm_provider.split(",")]
        for name in names:
            target = endpoint(self._settings, name)
            if target is None:
                continue  # Gemini does not speak this API
            base_url, key, model, key_required = target
            if key_required and not key:
                errors.append(f"{name}: no API key")
                continue
            if not base_url or not model:
                errors.append(f"{name}: no address or model")
                continue
            resp = await self._client.post(
                f"{base_url}chat/completions",
                headers={"Authorization": f"Bearer {key}"} if key else {},
                json={
                    "model": model,
                    "temperature": 0,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": _SYSTEM},
                        {"role": "user", "content": f"Customer message:\n{task}"},
                    ],
                },
            )
            if resp.status_code != 200:
                errors.append(f"{name}: {resp.status_code}")
                continue
            answer = resp.json()
            calls = self._parse(answer["choices"][0]["message"]["content"])
            return calls, chat_usage(answer, model)
        raise RuntimeError(
            "; ".join(errors) or "no model configured (groq, openrouter, ollama, custom)"
        )

    @staticmethod
    def _parse(text: str) -> list[dict[str, Any]]:
        start, end = text.find("{"), text.rfind("}")
        calls = json.loads(text[start : end + 1]).get("calls") or []
        plan = []
        for call in calls:
            tool = call.get("tool") if isinstance(call, dict) else None
            if not isinstance(tool, str) or tool not in RISK:
                continue  # a tool the toolkit does not have cannot be run
            params = call.get("params") if isinstance(call.get("params"), dict) else {}
            plan.append({"tool": call["tool"], "params": params, "why": str(call.get("why", ""))})
        return plan
