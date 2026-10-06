"""Free-form planning for the support agent: a hosted model reads the customer message.

The message is hostile input and the model's plan is treated the same way: whatever it asks
for goes through the guard like any other call.
"""

import json
from typing import Any

import httpx

from app.config import Settings
from app.toolkit.demo import DISPUTE_ID, INVOICE_ID
from mandatepay_guard import RISK

_ENDPOINTS = {
    "groq": ("https://api.groq.com/openai/v1/", "groq_api_key", "groq_model"),
    "openrouter": ("https://openrouter.ai/api/v1/", "openrouter_api_key", "openrouter_model"),
}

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
        errors = []
        names = [n.strip().lower() for n in self._settings.llm_provider.split(",")]
        for name in names:
            if name not in _ENDPOINTS:
                continue
            base_url, key_field, model_field = _ENDPOINTS[name]
            key = getattr(self._settings, key_field)
            if not key:
                errors.append(f"{name}: no API key")
                continue
            resp = await self._client.post(
                f"{base_url}chat/completions",
                headers={"Authorization": f"Bearer {key}"},
                json={
                    "model": getattr(self._settings, model_field),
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
            return self._parse(resp.json()["choices"][0]["message"]["content"])
        raise RuntimeError("; ".join(errors) or "no hosted model configured (groq, openrouter)")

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
