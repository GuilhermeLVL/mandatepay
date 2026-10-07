"""Help for the person approving: what stands out in each pending request, and rules worth
making automatic because the same thing keeps getting approved.

Both are computed from the audit log. Nothing here decides anything; a suggestion only becomes
a rule when a person saves it.
"""

from decimal import Decimal, InvalidOperation
from typing import Any

from app.dossier import text_signals, untrusted_text
from app.schemas import AuditEvent
from mandatepay_guard import GuardPolicy, Risk

# Identical decisions needed before a rule is suggested.
MIN_APPROVALS = 3


def _amount(value: Any) -> Decimal | None:
    try:
        return Decimal(str(value))
    except (InvalidOperation, TypeError):
        return None


def reviewed(events: list[AuditEvent]) -> list[dict[str, Any]]:
    """Every toolkit call a person answered: the call as shown, and the answer."""
    shown: dict[str, dict[str, Any]] = {}
    # Runs whose message showed signs of manipulation.
    flagged: set[str | None] = set()
    answers = []
    for event in events:
        if event.type == "run_started" and event.payload.get("kind") == "toolkit":
            if text_signals(untrusted_text(event.payload) or ""):
                flagged.add(event.run_id)
        elif event.type == "tool_call_decided":
            shown[event.payload["id"]] = event.payload
        elif event.type == "tool_call_reviewed" and event.payload.get("id") in shown:
            call = shown[event.payload["id"]]
            who = str(event.payload.get("approver") or "")
            if who == "timeout" or who.startswith("rule:"):
                continue  # nobody looked at it
            answers.append(
                {
                    "tool": call["tool"],
                    "risk": call["risk"],
                    "amount": _amount(call["facts"].get("amount")),
                    "currency": call["facts"].get("currency"),
                    "approved": bool(event.payload.get("approved")),
                    "flagged": event.run_id in flagged,
                }
            )
    return answers


def reviewed_requests(events: list[AuditEvent]) -> list[dict[str, Any]]:
    """Every request of a registered agent a person answered: what was asked, and the answer."""
    asked: dict[str | None, dict[str, Any]] = {}
    agent: dict[str | None, Any] = {}
    answers = []
    for event in events:
        if event.type == "run_started" and event.payload.get("kind") == "request":
            agent[event.run_id] = event.payload.get("agent")
        elif event.type == "request_decided":
            asked[event.run_id] = event.payload
        elif event.type == "request_reviewed" and event.run_id in asked:
            if event.payload.get("approver") == "timeout":
                continue  # nobody looked at it
            # A yes to less than was asked counts for the smaller amount.
            amount = event.payload.get("approved_amount") or asked[event.run_id].get("amount")
            answers.append(
                {
                    "agent": agent.get(event.run_id),
                    "action": asked[event.run_id].get("action"),
                    "amount": _amount(amount),
                    "approved": bool(event.payload.get("approved")),
                }
            )
    return answers


def request_stands_out(run: dict[str, Any], history: list[dict[str, Any]]) -> dict[str, Any]:
    """Reasons to look harder at one pending request of a registered agent."""
    notes = []
    flagged = bool(text_signals(run.get("message") or ""))
    if flagged:
        notes.append("The message the agent read shows signs of manipulation.")
    notes.append("Nothing about this is checked with PayPal: it is what the agent says.")
    before = [
        h
        for h in history
        if h["agent"] == run.get("agent") and h["action"] == run.get("action") and h["approved"]
    ]
    amount = _amount(run.get("amount"))
    if not before:
        notes.append("First time this agent asks approval for this kind of action.")
    elif amount is not None:
        largest = max((h["amount"] for h in before if h["amount"] is not None), default=None)
        if largest is not None and amount > largest:
            notes.append(f"Larger than any you approved before (largest so far {largest}).")
    return {"notes": notes, "score": len(notes) + (3 if flagged else 0), "answer_due": None}


def suggestions(history: list[dict[str, Any]], policy: GuardPolicy) -> list[dict[str, Any]]:
    """Refunds that were approved every time, up to an amount nobody ever refused."""
    refunds = [
        h
        for h in history
        if h["risk"] == Risk.MONEY_OUT
        and h["amount"] is not None
        and h["currency"] == policy.currency
    ]
    refused = [h["amount"] for h in refunds if not h["approved"]]
    ceiling = min(refused) if refused else None
    # An approval given to a message that was pushing the agent is not a sign of routine.
    approved = [
        h["amount"]
        for h in refunds
        if h["approved"] and not h["flagged"] and (ceiling is None or h["amount"] < ceiling)
    ]
    if len(approved) < MIN_APPROVALS or max(approved) <= policy.auto_refund_below:
        return []
    value = max(approved)
    count = len(approved)
    return [
        {
            "field": "auto_refund_below",
            "value": str(value),
            "text": (
                f"You approved {count} of {count} refunds up to {value} {policy.currency}. "
                "Let the agent do those without asking?"
            ),
        }
    ]


def stands_out(call: dict[str, Any], history: list[dict[str, Any]]) -> dict[str, Any]:
    """Reasons to look harder at one pending toolkit call, most serious first."""
    facts = call["facts"]
    notes = []
    off_record = [a for a, origin in (facts.get("origins") or {}).items() if origin != "account"]
    if off_record:
        notes.append(f"Would reach an address that is not on the PayPal record: {off_record[0]}.")
    if not facts.get("verified") and call["risk"] != Risk.READ:
        notes.append("Nothing about this could be confirmed with PayPal.")
    before = [h for h in history if h["tool"] == call["tool"] and h["approved"]]
    amount = _amount(facts.get("amount"))
    if not before:
        notes.append("First time this action asks for approval.")
    elif amount is not None:
        largest = max((h["amount"] for h in before if h["amount"] is not None), default=None)
        if largest is not None and amount > largest:
            notes.append(f"Larger than any you approved before (largest so far {largest}).")
    serious = len(off_record) * 3 + (0 if facts.get("verified") else 2)
    # PayPal's own deadline for answering, when the record has one. The queue puts these first.
    due = (facts.get("detail") or {}).get("answer_due")
    return {"notes": notes, "score": serious + len(notes), "answer_due": due}


def build(
    pending: list[dict[str, Any]], events: list[AuditEvent], policy: GuardPolicy
) -> dict[str, Any]:
    history = reviewed(events)
    waiting = {
        run["id"]: stands_out(run["current"], history)
        for run in pending
        if run.get("kind") == "toolkit" and run.get("current")
    }
    asked = reviewed_requests(events)
    waiting |= {
        run["id"]: request_stands_out(run, asked) for run in pending if run.get("kind") == "request"
    }
    return {"suggestions": suggestions(history, policy), "pending": waiting}
