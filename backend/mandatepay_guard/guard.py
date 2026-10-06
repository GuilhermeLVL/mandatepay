"""Policy, approval, idempotency and audit in front of the PayPal Agent Toolkit.

Every adapter the toolkit ships (LangChain, OpenAI Agents, CrewAI, Bedrock) ends up calling
`PayPalAPI.run(method, params)`. Guarding that one method covers all of them:

    toolkit = PayPalToolkit(client_id, secret, configuration)
    protect(toolkit.get_paypal_api(), policy=GuardPolicy(), approver=my_approver)
    tools = toolkit.get_tools()          # unchanged, now governed
"""

import contextvars
import hashlib
import json
import time
from collections import deque
from collections.abc import Callable
from typing import Any, Protocol
from uuid import uuid4

from pydantic import BaseModel

from mandatepay_guard.catalog import LOOKUP, Risk, risk_of
from mandatepay_guard.policy import (
    Decision,
    Facts,
    GuardPolicy,
    Verdict,
    claimed_facts,
    decide,
    verified_facts,
)


class ToolCall(BaseModel):
    id: str
    tool: str
    params: dict[str, Any]
    risk: Risk
    facts: Facts
    decision: Decision


class Approval(BaseModel):
    approved: bool
    approver: str = "unknown"
    note: str = ""


class Runner(Protocol):
    """The part of the toolkit's PayPalAPI this guard needs."""

    def run(self, method: str, params: dict) -> str: ...


Approver = Callable[[ToolCall], Approval]

# Idempotency key of the call being executed right now, read when request headers are built.
_current_key: contextvars.ContextVar[str | None] = contextvars.ContextVar("key", default=None)
AuditSink = Callable[[str, dict[str, Any]], None]


def refuse_all(call: ToolCall) -> Approval:
    """Default approver: with nobody to ask, nothing that needs a person runs."""
    return Approval(approved=False, approver="nobody", note="No approver is configured.")


class Guard:
    def __init__(
        self,
        api: Runner,
        policy: GuardPolicy | None = None,
        approver: Approver = refuse_all,
        audit: AuditSink | None = None,
        clock: Callable[[], float] = time.time,
    ) -> None:
        self._run = api.run  # the unguarded method, kept before protect() replaces it
        self.policy = policy or GuardPolicy()
        self.approver = approver
        self.audit = audit or (lambda event, payload: None)
        self._clock = clock
        # One session per guard: a repeated identical call inside it is a retry, not a new order.
        self.session = uuid4().hex[:12]
        self._done: dict[str, str] = {}
        self._history: dict[str, deque[float]] = {}

    # -- public -----------------------------------------------------------------
    def run(self, method: str, params: dict) -> str:
        risk = risk_of(method)
        if risk is Risk.READ:
            return self._run(method, params)

        key = self.idempotency_key(method, params)
        if key in self._done:
            self.audit("tool_call_replayed", {"tool": method, "key": key})
            return self._done[key]

        facts = self._facts(method, params)
        decision = decide(
            method, risk, facts, self.policy, calls_last_hour=self._calls_last_hour(method)
        )
        call = ToolCall(
            id=key, tool=method, params=params, risk=risk, facts=facts, decision=decision
        )
        self.audit("tool_call_decided", call.model_dump(mode="json"))

        if decision.verdict is Verdict.DENY:
            return self._blocked(call, "denied", decision.reasons)
        if decision.verdict is Verdict.REVIEW:
            approval = self.approver(call)
            self.audit("tool_call_reviewed", {"id": key, **approval.model_dump()})
            if not approval.approved:
                reason = f"Rejected by {approval.approver}. {approval.note}".strip()
                return self._blocked(call, "rejected", [reason])

        token = _current_key.set(key)
        try:
            result = self._run(method, params)
        except Exception as exc:
            # PayPal refused or the network failed. Nothing is cached, so a later call can
            # try again, and the model gets a result it can explain instead of a stack trace.
            self.audit("tool_call_failed", {"id": key, "tool": method, "error": str(exc)[:500]})
            return json.dumps(
                {"status": "failed", "executed": False, "tool": method, "error": str(exc)[:500]}
            )
        finally:
            _current_key.reset(token)
        self._done[key] = result
        self._history.setdefault(method, deque()).append(self._clock())
        self.audit("tool_call_executed", {"id": key, "tool": method, "result": result[:2000]})
        return result

    def idempotency_key(self, method: str, params: dict) -> str:
        body = json.dumps([self.session, method, params], sort_keys=True, default=str)
        return hashlib.sha256(body.encode()).hexdigest()[:32]

    # -- internals --------------------------------------------------------------
    def _facts(self, method: str, params: dict) -> Facts:
        lookup = LOOKUP.get(method)
        if lookup is None:
            return claimed_facts(method, params)
        read_tool, id_field = lookup
        try:
            response = json.loads(self._run(read_tool, {id_field: params[id_field]}))
        except Exception:
            # Unverified on purpose: the policy treats a money-out call it cannot verify as
            # needing a person, never as fine.
            return claimed_facts(method, params)
        return verified_facts(read_tool, response, params)

    def _calls_last_hour(self, method: str) -> int:
        calls = self._history.get(method)
        if not calls:
            return 0
        cutoff = self._clock() - 3600
        while calls and calls[0] < cutoff:
            calls.popleft()
        return len(calls)

    def _blocked(self, call: ToolCall, status: str, reasons: list[str]) -> str:
        self.audit("tool_call_blocked", {"id": call.id, "tool": call.tool, "status": status})
        # Returned to the model as the tool result, so it stops instead of trying again.
        return json.dumps(
            {
                "status": status,
                "executed": False,
                "tool": call.tool,
                "reasons": reasons,
                "instruction": "Do not retry this action. Tell the user it was not performed.",
            }
        )


def protect(
    api: Any,
    policy: GuardPolicy | None = None,
    approver: Approver = refuse_all,
    audit: AuditSink | None = None,
) -> Guard:
    """Put a guard in front of a toolkit `PayPalAPI` instance, in place. Returns the guard."""
    guard = Guard(api, policy, approver, audit)
    _send_request_ids(getattr(api, "_paypal_client", None))
    # PayPalAPI is a pydantic model, which refuses ordinary attribute assignment.
    object.__setattr__(api, "run", guard.run)
    return guard


def _send_request_ids(client: Any) -> None:
    """Make the toolkit's HTTP client send `PayPal-Request-Id` for guarded calls.

    The toolkit sends none, so PayPal cannot tell a retry from a second order. With the header,
    PayPal itself returns the first result again instead of creating a duplicate.
    """
    if client is None or getattr(client, "_mandatepay_request_ids", False):
        return
    build_headers = client.build_headers

    def with_request_id() -> dict[str, str]:
        headers = build_headers()
        key = _current_key.get()
        if key:
            headers["PayPal-Request-Id"] = key
        return headers

    client.build_headers = with_request_id
    client._mandatepay_request_ids = True
