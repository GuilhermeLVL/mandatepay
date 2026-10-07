"""Evidence packet for one run: who decided what, on which facts, and the log entries behind it.

Meant to be handed to someone outside the system, for example with a dispute response. The
packet is signed, so a copy that was edited afterwards does not verify. It proves what this
server recorded; it does not prove the server recorded the truth.
"""

import base64
import hashlib
from typing import Any

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

from app.policy.signing import Signer, canonical, chain_hash
from app.schemas import AuditEvent, utcnow

VERSION = 1
_SIGNED = ("version", "generated_at", "run", "summary", "events")


def _more(body: dict[str, Any]) -> dict[str, Any]:
    """What only some answers say: that it was sent back, or a yes to a smaller amount."""
    return {k: body[k] for k in ("returned", "approved_amount") if body.get(k)}


def decisions(run: dict[str, Any], events: list[AuditEvent]) -> list[dict[str, Any]]:
    """Every answer a person gave in this run, next to what they were shown."""
    found = []
    shown: dict[str, dict[str, Any]] = {}
    for event in events:
        body = event.payload
        if event.type == "tool_call_decided":
            shown[body["id"]] = body
        elif event.type == "tool_call_reviewed" and body.get("id") in shown:
            call = shown[body["id"]]
            facts = call["facts"]
            found.append(
                {
                    "at": event.ts.isoformat(),
                    "approver": body.get("approver"),
                    "approved": body.get("approved"),
                    "note": body.get("note", ""),
                    "action": call["tool"],
                    "amount": facts.get("amount"),
                    "currency": facts.get("currency"),
                    "recipients": facts.get("recipients", []),
                    "recipient_origins": facts.get("origins", {}),
                    "verified_with_paypal": bool(facts.get("verified")),
                    "why_it_needed_a_person": call["decision"]["reasons"],
                    "log_entry": event.seq,
                }
                | _more(body)
            )
        elif event.type == "request_reviewed":
            # A request of a registered agent. What it says is the agent's own word: the
            # summary stands for the action, and nothing was checked with PayPal.
            recipient = run.get("counterparty")
            found.append(
                {
                    "at": event.ts.isoformat(),
                    "approver": body.get("approver"),
                    "approved": body.get("approved"),
                    "note": body.get("note", ""),
                    "action": run.get("summary"),
                    "amount": run.get("amount"),
                    "currency": run.get("currency"),
                    "recipients": [recipient] if recipient else [],
                    "recipient_origins": {recipient: "agent"} if recipient else {},
                    "verified_with_paypal": False,
                    "why_it_needed_a_person": (run.get("routing") or {}).get("reasons", []),
                    "log_entry": event.seq,
                }
                | _more(body)
            )
        elif event.type == "human_decision":
            intent = run.get("intent") or {}
            found.append(
                {
                    "at": event.ts.isoformat(),
                    "approver": body.get("approver"),
                    "approved": body.get("approved"),
                    "note": body.get("note", ""),
                    "action": "pay",
                    "amount": intent.get("amount"),
                    "currency": intent.get("currency"),
                    "recipients": [intent["payee"]] if intent.get("payee") else [],
                    "recipient_origins": {},
                    "verified_with_paypal": False,
                    "why_it_needed_a_person": _payment_reasons(run),
                    "log_entry": event.seq,
                }
                | _more(body)
            )
    return found


def _payment_reasons(run: dict[str, Any]) -> list[str]:
    """Why a purchase stopped: what the conditional rules said, else the budget rules it failed."""
    routed = (run.get("routing") or {}).get("reasons")
    if routed:
        return routed
    rules = (run.get("decision") or {}).get("rules", [])
    return [r["message"] for r in rules if r["outcome"] != "ALLOW"]


def _digest(packet: dict[str, Any]) -> str:
    return hashlib.sha256(canonical({k: packet.get(k) for k in _SIGNED})).hexdigest()


def build(run: dict[str, Any], events: list[AuditEvent], signer: Signer) -> dict[str, Any]:
    packet: dict[str, Any] = {
        "kind": "mandatepay.evidence",
        "version": VERSION,
        "generated_at": utcnow().isoformat(),
        "run": run,
        "summary": {"status": run["status"], "decisions": decisions(run, events)},
        # An entry's hash covers its timestamp as stored, so it is written the same way here.
        "events": [e.model_dump(mode="json") | {"ts": e.ts.isoformat()} for e in events],
    }
    packet["digest"] = _digest(packet)
    packet["signature"] = signer.sign_bytes(packet["digest"].encode())
    packet["public_key"] = signer.public_key_b64
    return packet


def verify(packet: Any, own_public_key: str) -> dict[str, Any]:
    """Check a packet against itself, and say whether this server's key signed it."""
    problems: list[str] = []
    try:
        last = 0
        for event in packet["events"]:
            entry = {k: event[k] for k in ("run_id", "type", "ts", "payload")}
            if chain_hash(event["prev_hash"], entry) != event["hash"]:
                problems.append(f"Log entry {event['seq']} was changed.")
            if event["seq"] <= last:
                problems.append(f"Log entry {event['seq']} is out of order.")
            last = event["seq"]
        if _digest(packet) != packet["digest"]:
            problems.append("The contents do not match the packet's digest.")
        key = Ed25519PublicKey.from_public_bytes(base64.b64decode(packet["public_key"]))
        try:
            key.verify(base64.b64decode(packet["signature"]), packet["digest"].encode())
        except InvalidSignature:
            problems.append("The signature does not match.")
        ours = packet["public_key"] == own_public_key
    except (KeyError, TypeError, ValueError):
        return {
            "valid": False,
            "signed_by_this_server": False,
            "problems": ["This is not a readable evidence packet."],
        }
    return {"valid": not problems, "signed_by_this_server": ours, "problems": problems}
