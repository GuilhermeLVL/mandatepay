"""Tell another system that a request is waiting for a person."""

from collections.abc import Awaitable, Callable
from typing import Any

import httpx

Notifier = Callable[[dict[str, Any]], Awaitable[bool]]


def webhook(url: str) -> Notifier:
    """POST each notice as JSON. Chat tools that take incoming webhooks read `text`."""

    async def send(payload: dict[str, Any]) -> bool:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.post(url, json=payload)
        return resp.status_code < 300

    return send


def notice(run: dict[str, Any], console_url: str) -> dict[str, Any]:
    """What is waiting, without the text a customer or a model wrote."""
    current = run.get("current") or {}
    intent = run.get("intent") or {}
    routing = current.get("routing") or run.get("routing") or {}
    action = current.get("tool") or "pay"
    amount = (current.get("facts") or intent).get("amount")
    if run.get("kind") == "request":
        # Of a registered agent: the class of action and the amount, never its summary.
        action, amount = run.get("action"), run.get("amount")
    groups = [stage["group"] for stage in routing.get("route") or []]
    text = f"MandatePay: an agent stopped on '{action}'"
    if amount:
        text += f" for {amount}"
    text += f". Waiting for {', then '.join(groups) or 'a person'}. {console_url}"
    return {
        "event": "approval_requested",
        "run_id": run["id"],
        "action": action,
        "amount": amount,
        "route": routing.get("route") or [],
        "link": console_url,
        "text": text,
    }
