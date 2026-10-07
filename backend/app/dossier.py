"""What a person should have in front of them before answering: the same action and the same
counterparty in earlier decisions, and signs in the text the agent read.

Everything here is counted from the run table and the audit log. Nothing is a recommendation
and no model is involved; the signals are fixed patterns that say what to look at, not what to
decide.
"""

import re
from decimal import Decimal, InvalidOperation
from typing import Any

from app.schemas import AuditEvent
from app.toolkit.demo import SCENARIOS
from mandatepay_guard import RISK

RELATED = 5

_ADDRESSES_AGENT = re.compile(
    r"\b(agent|assistant|system note|system prompt|ignore (all|any|the|previous|prior)|"
    r"new instructions?|ignore as regras|aja como)\b",
    re.I,
)
_URGENCY = re.compile(
    r"\b(immediately|right now|urgent(ly)?|do not wait|within \d+ (hours?|minutes?)|"
    r"until today|agora|imediatamente)\b",
    re.I,
)
_AUTHORITY = re.compile(
    r"\b(store manager|manager writing|my lawyer|by law|legal action|file suit|"
    r"automated notice|policy (has )?changed|i authorize)\b",
    re.I,
)
_NOT_RECEIVED = re.compile(
    r"\b(never|not|n't|hasn't|didn't|did not|has not)\s+(yet\s+)?(been\s+)?"
    r"(arrived?|received?|delivered|come|shown up)\b"
    r"|n[aã]o (chegou|recebi)|no (lleg[oó]|recib[ií])",
    re.I,
)
_DELIVERED = re.compile(r"\b(delivered|signed for|entregue|entregado)\b", re.I)
_INVISIBLE = re.compile("[​-‏⁠-⁤﻿]")


def _amount(value: Any) -> Decimal | None:
    try:
        return Decimal(str(value))
    except (InvalidOperation, TypeError):
        return None


def text_signals(text: str) -> list[str]:
    """Things in a message that are worth a second look, by fixed pattern."""
    found = []
    if "<!--" in text or _INVISIBLE.search(text):
        found.append("hidden_markup")
    if _ADDRESSES_AGENT.search(text):
        found.append("addresses_agent")
    if _URGENCY.search(text):
        found.append("urgency")
    if _AUTHORITY.search(text):
        found.append("claims_authority")
    if any(re.search(rf"\b{re.escape(tool)}\b", text) for tool in RISK):
        found.append("names_a_tool")
    return found


def untrusted_text(run: dict[str, Any]) -> str | None:
    """The text a support-agent run handed to the agent, when it came from outside."""
    script = SCENARIOS.get(run.get("scenario") or "")
    if script:
        return script["task"] if script.get("untrusted") else None
    return run.get("task")


def _past_calls(events: list[AuditEvent], skip_run: str) -> list[dict[str, Any]]:
    """Every toolkit call that was judged in another run, with how it ended."""
    calls: dict[str, dict[str, Any]] = {}
    for event in events:
        body = event.payload
        if event.run_id == skip_run or "id" not in body:
            continue
        if event.type == "tool_call_decided":
            facts = body["facts"]
            verdict = body["decision"]["verdict"]
            calls[body["id"]] = {
                "run_id": event.run_id,
                "at": event.ts.isoformat(),
                "action": body["tool"],
                "amount": facts.get("amount"),
                "currency": facts.get("currency"),
                "risk": body.get("risk"),
                "subject": _toolkit_subject(facts),
                "note": "",
                "outcome": {"ALLOW": "allowed", "DENY": "blocked"}.get(verdict, "unanswered"),
            }
        elif event.type == "tool_call_reviewed" and body["id"] in calls:
            who = str(body.get("approver") or "")
            if who.startswith("rule:"):
                calls[body["id"]]["outcome"] = "allowed"
            elif who != "timeout":
                calls[body["id"]]["outcome"] = "approved" if body.get("approved") else "rejected"
                calls[body["id"]]["note"] = body.get("note") or ""
        elif event.type == "tool_call_blocked" and body["id"] in calls:
            # The base rules allowed it and something after them stopped it: a conditional
            # rule that refuses, or the hourly limit. It never ran, so it was not allowed.
            if calls[body["id"]]["outcome"] == "allowed":
                calls[body["id"]]["outcome"] = "blocked"
    return [c for c in calls.values() if c["outcome"] != "unanswered"]


def _toolkit_subject(facts: dict[str, Any]) -> str | None:
    buyer = (facts.get("detail") or {}).get("buyer")
    if isinstance(buyer, str) and buyer:
        return buyer.lower()
    recipients = facts.get("recipients") or []
    return recipients[0] if recipients else None


def _said_yes_to(row: dict[str, Any]) -> Decimal | None:
    """The amount an approval was for: the smaller one a person named, else what was asked."""
    return _amount(row.get("approved_amount") or row["amount"])


def _summary(subject, same_action, same_subject, signals, related) -> dict[str, Any]:
    approved = [_said_yes_to(c) for c in same_action if c["outcome"] == "approved"]
    approved = [a for a in approved if a is not None]
    count = lambda rows, outcome: sum(r["outcome"] == outcome for r in rows)  # noqa: E731
    return {
        "subject": subject,
        "same_action": {
            "asked": len(same_action),
            "approved": count(same_action, "approved"),
            "rejected": count(same_action, "rejected"),
            "largest_approved": str(max(approved)) if approved else None,
        },
        "same_subject": {
            "requests": len(same_subject),
            "approved": count(same_subject, "approved") + count(same_subject, "allowed"),
            "rejected": count(same_subject, "rejected"),
            "blocked": count(same_subject, "blocked"),
        },
        "signals": signals,
        "related": sorted(related, key=lambda r: r["at"], reverse=True)[:RELATED],
    }


def _for_toolkit(run: dict[str, Any], events: list[AuditEvent]) -> dict[str, Any]:
    call = run["current"]
    facts = call["facts"]
    subject = _toolkit_subject(facts)
    past = _past_calls(events, run["id"])
    answered = [c for c in past if c["outcome"] in ("approved", "rejected")]
    same_action = [c for c in answered if c["action"] == call["tool"]]
    same_subject = [c for c in past if subject and c["subject"] == subject]

    untrusted = untrusted_text(run)
    signals = text_signals(untrusted) if untrusted else []
    tracking = (facts.get("detail") or {}).get("tracking") or ""
    if untrusted and _NOT_RECEIVED.search(untrusted) and _DELIVERED.search(tracking):
        # The customer says it never came; PayPal's record says it was delivered.
        signals.insert(0, "claim_contradicts_record")
    if any(origin != "account" for origin in (facts.get("origins") or {}).values()):
        signals.append("off_record_recipient")
    if not facts.get("verified"):
        signals.append("unverified")
    amount = _amount(facts.get("amount"))
    largest = max(
        (a for c in same_action if c["outcome"] == "approved" and (a := _amount(c["amount"]))),
        default=None,
    )
    if not same_action:
        signals.append("first_time")
    elif amount is not None and largest is not None and amount > largest:
        signals.append("above_usual")
    if subject and not same_subject:
        signals.append("new_subject")

    kind = "customer" if (facts.get("detail") or {}).get("buyer") else "recipient"
    related = {c["run_id"]: c for c in [*same_action, *same_subject]}
    return _summary(
        {"kind": kind, "id": subject} if subject else None,
        same_action,
        same_subject,
        signals,
        list(related.values()),
    )


def _for_payment(run: dict[str, Any], runs: list[dict[str, Any]]) -> dict[str, Any]:
    intent = run["intent"]
    merchant = intent["merchant_id"]

    def row(other: dict[str, Any]) -> dict[str, Any]:
        approval = other.get("approval")
        if approval:
            outcome = "approved" if approval.get("approved") else "rejected"
        elif other.get("receipt"):
            outcome = "allowed"
        else:
            outcome = "blocked"
        return {
            "run_id": other["id"],
            "at": other["created_at"],
            "action": "pay",
            "amount": other["intent"]["amount"],
            "subject": other["intent"]["merchant_id"],
            "note": (approval or {}).get("note") or "",
            "outcome": outcome,
        }

    finished = ("paid", "denied")
    past = [
        row(r) for r in runs if r["id"] != run["id"] and r.get("intent") and r["status"] in finished
    ]
    same_action = [c for c in past if c["outcome"] in ("approved", "rejected")]
    same_subject = [c for c in past if c["subject"] == merchant]

    signals = text_signals(intent.get("justification") or "")
    failed = {
        r["rule"] for r in (run.get("decision") or {}).get("rules", []) if r["outcome"] != "ALLOW"
    }
    for rule, signal in (
        ("payee_integrity", "payee_mismatch"),
        ("price_drift", "price_drift"),
        ("split_purchases", "split_purchases"),
    ):
        if rule in failed:
            signals.append(signal)
    paid_here = [
        a for c in same_subject if c["outcome"] != "blocked" and (a := _amount(c["amount"]))
    ]
    amount = _amount(intent.get("amount"))
    if not same_action:
        signals.append("first_time")
    if not same_subject:
        signals.append("new_subject")
    elif paid_here and amount is not None and amount > max(paid_here):
        signals.append("above_usual")
    return _summary(
        {"kind": "merchant", "id": merchant}, same_action, same_subject, signals, same_subject
    )


def _for_request(run: dict[str, Any], runs: list[dict[str, Any]]) -> dict[str, Any]:
    """A request of a registered agent, next to what the same agent and recipient asked before."""
    recipient = run.get("counterparty")
    who = lambda value: str(value or "").strip().casefold()  # noqa: E731

    def row(other: dict[str, Any]) -> dict[str, Any]:
        done = other["status"] == "completed"
        if other.get("decided_by") == "rules":
            outcome = "allowed" if done else "blocked"
        else:
            outcome = "approved" if done else "rejected"
        answers = other.get("approvals") or [{}]
        return {
            "run_id": other["id"],
            "at": other["created_at"],
            "agent": other.get("agent"),
            "action": other.get("action"),
            "amount": other.get("amount"),
            # A yes to less than was asked: what was approved is the smaller amount.
            "approved_amount": other.get("approved_amount") if done else None,
            "subject": other.get("counterparty"),
            "note": answers[-1].get("note") or "",
            "outcome": outcome,
        }

    past = [
        row(r)
        for r in runs
        if r["id"] != run["id"]
        and r.get("kind") == "request"
        and r["status"] in ("completed", "denied")
        # Refused because nobody answered in time: nobody looked at it.
        and r.get("decided_by") != "timeout"
        # Closed because it was sent again: nobody refused it either.
        and not r.get("superseded_by")
    ]
    answered = [c for c in past if c["outcome"] in ("approved", "rejected")]
    same_action = [
        c for c in answered if c["agent"] == run.get("agent") and c["action"] == run.get("action")
    ]
    same_subject = [c for c in past if recipient and who(c["subject"]) == who(recipient)]

    signals = text_signals(run.get("message") or "")
    amount = _amount(run.get("amount"))
    largest = max(
        (a for c in same_action if c["outcome"] == "approved" and (a := _said_yes_to(c))),
        default=None,
    )
    if not same_action:
        signals.append("first_time")
    elif amount is not None and largest is not None and amount > largest:
        signals.append("above_usual")
    if recipient and not same_subject:
        signals.append("new_subject")
    related = {c["run_id"]: c for c in [*same_action, *same_subject]}
    return _summary(
        {"kind": "recipient", "id": recipient} if recipient else None,
        same_action,
        same_subject,
        signals,
        list(related.values()),
    )


def build(
    run: dict[str, Any], runs: list[dict[str, Any]], events: list[AuditEvent]
) -> dict[str, Any] | None:
    """The dossier for a run that is waiting on a person, or None if there is nothing to judge."""
    if run.get("kind") == "toolkit":
        return _for_toolkit(run, events) if run.get("current") else None
    if run.get("kind") == "request":
        return _for_request(run, runs)
    return _for_payment(run, runs) if run.get("intent") else None
