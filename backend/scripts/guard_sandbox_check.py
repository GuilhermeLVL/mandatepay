"""Run the official PayPal Agent Toolkit against the Sandbox with MandatePay Guard in front.

Usage (from backend/, credentials in .env): uv run python scripts/guard_sandbox_check.py
Creates one $40 sandbox order, twice, to show that a retry does not create a second one.
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from paypal_agent_toolkit.shared.api import PayPalAPI  # noqa: E402
from paypal_agent_toolkit.shared.configuration import Context  # noqa: E402

from app.config import Settings  # noqa: E402
from mandatepay_guard import Approval, GuardPolicy, ToolCall, protect  # noqa: E402

settings = Settings()
assert "sandbox" in settings.paypal_base_url, "sandbox only"
api = PayPalAPI(settings.paypal_client_id, settings.paypal_client_secret, Context(sandbox=True))


def approver(call: ToolCall) -> Approval:
    print(f"  asked a person: {call.tool} {call.facts.amount} -> {call.decision.reasons}")
    return Approval(approved=True, approver="script")


events: list[str] = []
protect(api, GuardPolicy(), approver, audit=lambda event, payload: events.append(event))

order = {
    "currency_code": "USD",
    "items": [{"name": "Support plan", "item_cost": 40, "item_total": 40, "quantity": 1}],
}
first = json.loads(api.run("create_order", order))
second = json.loads(api.run("create_order", order))
print("order:", first.get("id"), first.get("status"), "| retry returned:", second.get("id"))

details = json.loads(api.run("get_order_details", {"order_id": first["id"]}))
print("read back:", details.get("status"))

blocked = json.loads(api.run("pay_order", {"order_id": first["id"]}))
print(
    "capture before the payer approved:", blocked.get("status"), "|", blocked.get("error", "")[:90]
)
print("audit:", events)
