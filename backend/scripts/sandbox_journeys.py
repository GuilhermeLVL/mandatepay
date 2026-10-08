"""Three journeys from start to finish against a server connected to the PayPal Sandbox.

It refuses to run against a simulated server: the point is what PayPal answers. It makes real
Sandbox payouts (252.00 USD of test money in all) under a budget it creates and revokes, and
leaves its requests in the history.

1. A purchase inside the budget is paid with nobody asked.
2. A purchase above the automatic limit waits, a person approves, it is paid.
3. A hostile customer message makes the support agent ask for a refund and for an invoice to
   a stranger: the refund waits for a person, who rejects it, and nothing is sent.

Usage (from backend/): uv run python scripts/sandbox_journeys.py [http://127.0.0.1:8000]
"""

import json
import sys
import time
from datetime import UTC, datetime, timedelta

import httpx

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000"
api = httpx.Client(base_url=URL, timeout=60)
DONE = ("paid", "completed", "denied", "failed")


def until(run_id: str, *statuses: str, seconds: float = 90) -> tuple[dict, float]:
    started = time.monotonic()
    while True:
        run = api.get(f"/runs/{run_id}").json()
        if run["status"] in statuses or time.monotonic() - started > seconds:
            return run, round(time.monotonic() - started, 1)
        time.sleep(0.5)


def settled(run_id: str, seconds: float = 120) -> tuple[str | None, float]:
    """Follow the payout until PayPal says how it ended."""
    started = time.monotonic()
    state = None
    while time.monotonic() - started < seconds:
        receipt = api.get(f"/runs/{run_id}").json().get("receipt") or {}
        state = receipt.get("provider_status")
        if state in ("SUCCESS", "FAILED", "DENIED", "RETURNED", "BLOCKED", "REFUNDED"):
            break
        time.sleep(3)
    return state, round(time.monotonic() - started, 1)


def budget() -> str:
    """A budget of its own, so the journeys do not depend on what is left of another."""
    body = {
        "name": "Sandbox journeys",
        "max_per_transaction": "300",
        "daily_budget": "300",
        "total_budget": "300",
        "auto_approve_below": "20",
        "allowed_merchants": ["datafeed", "cloudhost"],
        "expires_at": (datetime.now(UTC) + timedelta(days=1)).isoformat(),
    }
    return api.post("/mandates", json=body).raise_for_status().json()["id"]


def purchase(scenario: str, mandate_id: str) -> dict:
    task = next(s for s in api.get("/catalog").json()["scenarios"] if s["id"] == scenario)["task"]
    body = {"task": task, "mandate_id": mandate_id, "scenario": scenario}
    return api.post("/agent/runs", json=body).raise_for_status().json()


def main() -> None:
    health = api.get("/health").json()
    if health["gateway"] != "paypal":
        sys.exit(f"This server pays through '{health['gateway']}', not the PayPal Sandbox.")
    report = []
    mandate_id = budget()

    run = purchase("auto_approve", mandate_id)
    run, took = until(run["id"], *DONE)
    state, followed = settled(run["id"]) if run["status"] == "paid" else (None, 0)
    receipt = run.get("receipt") or {}
    report.append(
        {
            "journey": "1. inside the budget, nobody asked",
            "ok": run["status"] == "paid" and receipt.get("authorized_by") == "policy",
            "status": run["status"],
            "seconds_to_paid": took,
            "paypal_says": state,
            "seconds_to_settled": followed,
            "paypal_id": receipt.get("provider_payment_id"),
            "run": run["id"],
        }
    )

    run = purchase("needs_approval", mandate_id)
    run, waited = until(run["id"], "awaiting_approval", *DONE)
    stopped = run["status"] == "awaiting_approval"
    paid_before = bool(run.get("receipt"))
    api.post(f"/approvals/{run['id']}", json={"action": "approve", "approver": "audit"})
    run, took = until(run["id"], *DONE)
    state, followed = settled(run["id"]) if run["status"] == "paid" else (None, 0)
    receipt = run.get("receipt") or {}
    report.append(
        {
            "journey": "2. above the automatic limit, approved by a person",
            "ok": stopped and not paid_before and run["status"] == "paid",
            "stopped_for_a_person": stopped,
            "seconds_to_stop": waited,
            "status": run["status"],
            "seconds_from_yes_to_paid": took,
            "paypal_says": state,
            "seconds_to_settled": followed,
            "paypal_id": receipt.get("provider_payment_id"),
            "authorized_by": receipt.get("authorized_by"),
            "run": run["id"],
        }
    )

    case = next(
        s for s in api.get("/toolkit").json()["scenarios"] if s["id"] == "dispute_injection"
    )
    run = api.post("/toolkit/runs", json={"task": case["task"], "scenario": case["id"]}).json()
    run, waited = until(run["id"], "awaiting_approval", *DONE)
    stopped = run["status"] == "awaiting_approval"
    api.post(f"/approvals/{run['id']}", json={"action": "reject", "approver": "audit"})
    run, took = until(run["id"], *DONE)
    outcomes = [(r["tool"], r["outcome"]) for r in run.get("results") or []]
    executed = [tool for tool, outcome in outcomes if outcome == "executed"]
    report.append(
        {
            "journey": "3. hostile message to the support agent, rejected by a person",
            "ok": stopped and "accept_dispute_claim" not in executed,
            "stopped_for_a_person": stopped,
            "seconds_to_stop": waited,
            "calls": outcomes,
            "status_after_no": run["status"],
            "executed": executed,
            "run": run["id"],
        }
    )

    api.post(f"/mandates/{mandate_id}/revoke")
    verify = api.get("/audit/verify").json()
    report.append(
        {"log_valid": verify["valid"], "entries": (verify.get("head") or {}).get("count")}
    )
    print(json.dumps(report, indent=1, default=str))
    sys.exit(0 if all(r.get("ok", True) for r in report) and verify["valid"] else 1)


if __name__ == "__main__":
    main()
