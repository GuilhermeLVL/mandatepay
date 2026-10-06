"""Policy, approval, idempotency and audit in front of the PayPal Agent Toolkit.

Every adapter the toolkit ships (LangChain, OpenAI Agents, CrewAI, Bedrock) ends up calling
`PayPalAPI.run(method, params)`. Guarding that one method covers all of them:

    toolkit = PayPalToolkit(client_id, secret, configuration)
    protect(toolkit.get_paypal_api(), policy=GuardPolicy(), approver=my_approver)
    tools = toolkit.get_tools()          # unchanged, now governed

When the approval comes later (a web inbox, a paused LangGraph run), use the two halves
directly: `call = guard.check(tool, params)` has no side effects and can be repeated;
`guard.execute(call, approval)` is the only place anything happens.
"""

import contextvars
import hashlib
import json
import threading
import time
from collections import defaultdict
from collections.abc import Callable, Iterator, Sequence
from contextlib import contextmanager
from decimal import Decimal
from typing import Any, Protocol
from uuid import uuid4

from pydantic import BaseModel

from mandatepay_guard.catalog import Risk, lookup_for, needs_lookup, risk_of
from mandatepay_guard.policy import (
    Decision,
    Facts,
    GuardPolicy,
    Verdict,
    claimed_facts,
    decide,
    verified_facts,
)
from mandatepay_guard.state import GuardState, MemoryState


class ToolCall(BaseModel):
    id: str
    tool: str
    params: dict[str, Any]
    # Text the agent had read when it asked for this. Kept so the call is judged the same way
    # when it is executed; left out of the audit trail.
    untrusted: list[str] = []
    risk: Risk
    facts: Facts
    # Fingerprint of the facts an approver is shown; an approval is only good for these.
    facts_id: str
    decision: Decision


class Approval(BaseModel):
    approved: bool
    approver: str = "unknown"
    note: str = ""
    # Filled in by Guard.run. When approving out of band, copy them from the ToolCall shown.
    call_id: str | None = None
    facts_id: str | None = None


class Runner(Protocol):
    """The part of the toolkit's PayPalAPI this guard needs."""

    def run(self, method: str, params: dict) -> str: ...


Approver = Callable[[ToolCall], Approval]
AuditSink = Callable[[str, dict[str, Any]], None]

# Idempotency key of the call being executed right now, read when request headers are built.
_current_key: contextvars.ContextVar[str | None] = contextvars.ContextVar("key", default=None)
# Text marked with `Guard.reading`, for callers that cannot pass it to `check` themselves.
_reading: contextvars.ContextVar[tuple[str, ...]] = contextvars.ContextVar("reading", default=())


def refuse_all(call: ToolCall) -> Approval:
    """Default approver: with nobody to ask, nothing that needs a person runs."""
    return Approval(approved=False, approver="nobody", note="No approver is configured.")


def _normal(value: Any) -> Any:
    """40 and 40.0 hash the same, so a retry that reformats a number is still a retry."""
    if isinstance(value, bool) or value is None:
        return value
    if isinstance(value, (int, float, Decimal)):
        return format(Decimal(str(value)).normalize(), "f")
    if isinstance(value, str):
        # PayPal amounts travel as strings: "50.00" and "50.0" are the same call.
        try:
            number = Decimal(value)
        except ArithmeticError:
            return value
        return format(number.normalize(), "f") if number.is_finite() else value
    if isinstance(value, dict):
        return {k: _normal(v) for k, v in sorted(value.items()) if v is not None}
    if isinstance(value, (list, tuple)):
        return [_normal(v) for v in value]
    return value


class Guard:
    def __init__(
        self,
        api: Runner,
        policy: GuardPolicy | None = None,
        approver: Approver = refuse_all,
        audit: AuditSink | None = None,
        *,
        scope: str | None = None,
        state: GuardState | None = None,
        clock: Callable[[], float] = time.time,
    ) -> None:
        self._run = api.run  # the unguarded method, kept before protect() replaces it
        self.policy = policy or GuardPolicy()
        self.approver = approver
        self.audit = audit or (lambda event, payload: None)
        self.state = state or MemoryState()
        self._clock = clock
        # Inside one scope a repeated identical call is a retry, not a second order. Pass a
        # stable id (an agent run, a conversation) so that holds across restarts too.
        self.scope = scope or uuid4().hex[:12]
        self._key_locks: defaultdict[str, threading.Lock] = defaultdict(threading.Lock)
        self._rate_lock = threading.Lock()
        _send_request_ids(getattr(api, "_paypal_client", None))

    # -- the one-call form ------------------------------------------------------
    def run(self, method: str, params: dict) -> str:
        """Check, ask the approver if needed, execute. What the toolkit's tools end up calling."""
        call = self.check(method, params)
        approval = None
        if call.decision.verdict is Verdict.REVIEW and self.state.result(call.id) is None:
            approval = self.approver(call).model_copy(
                update={"call_id": call.id, "facts_id": call.facts_id}
            )
        return self.execute(call, approval)

    @contextmanager
    def reading(self, *texts: str) -> Iterator[None]:
        """Mark text the agent is about to read as untrusted: a customer message, a web page.

            with guard.reading(customer_message):
                agent.invoke(customer_message)

        A recipient that appears only in such text, and not on the PayPal record, is then
        handled as `GuardPolicy.untrusted_recipients` says. Tools must run in this context;
        if your framework runs them in worker threads that do not copy it, pass `untrusted=`
        to `check` instead.
        """
        token = _reading.set((*_reading.get(), *texts))
        try:
            yield
        finally:
            _reading.reset(token)

    # -- the two halves ---------------------------------------------------------
    def check(self, method: str, params: dict, *, untrusted: Sequence[str] = ()) -> ToolCall:
        """Decide what should happen to a call. Reads from PayPal at most; changes nothing."""
        risk = risk_of(method)
        untrusted = list(dict.fromkeys([*_reading.get(), *untrusted]))
        try:
            facts = Facts() if risk is Risk.READ else self._facts(method, params, untrusted)
            decision = decide(
                method,
                risk,
                facts,
                self.policy,
                acts_on_existing=needs_lookup(method),
                calls_last_hour=self.state.calls_since(method, self._clock() - 3600),
            )
        except Exception as exc:
            # Arguments this code cannot make sense of are a reason to ask, never to crash
            # or to let the call through.
            facts = Facts()
            if method in self.policy.deny_tools:
                decision = Decision(verdict=Verdict.DENY, reasons=["Switched off by policy."])
            else:
                reason = f"Could not evaluate this call ({type(exc).__name__})."
                decision = Decision(verdict=Verdict.REVIEW, reasons=[reason])
        return ToolCall(
            id=self.idempotency_key(method, params),
            tool=method,
            params=params,
            untrusted=untrusted,
            risk=risk,
            facts=facts,
            facts_id=facts.fingerprint(),
            decision=decision,
        )

    def execute(self, call: ToolCall, approval: Approval | None = None) -> str:
        """Carry out a checked call if policy, and where needed a matching approval, allow it.

        The call is evaluated again here, so what runs is judged on PayPal's copy as it is
        now: a `ToolCall` that was fine, or approved, when it was checked does not run if the
        facts moved or the policy tightened in between.
        """
        now = self.check(call.tool, call.params, untrusted=call.untrusted)
        if now.id != call.id:
            return self._blocked(call, "rejected", ["This call does not match its own id."])
        if now.risk is Risk.READ:
            if now.decision.verdict is Verdict.DENY:
                return self._blocked(now, "denied", now.decision.reasons)
            self.audit("tool_call_read", {"tool": now.tool, "params": now.params})
            return self._run(now.tool, now.params)

        with self._key_locks[now.id]:
            done = self.state.result(now.id)
            if done is not None:
                self.audit("tool_call_replayed", {"id": now.id, "tool": now.tool})
                return done

            decided = now.model_dump(mode="json", exclude={"untrusted"})
            self.audit("tool_call_decided", decided)
            if now.decision.verdict is Verdict.DENY:
                return self._blocked(now, "denied", now.decision.reasons)
            if now.decision.verdict is Verdict.REVIEW:
                if approval is not None:
                    # Recorded whichever way it went: a refusal is a decision too.
                    self.audit("tool_call_reviewed", {"id": now.id, **approval.model_dump()})
                refusal = self._refusal(now, approval)
                if refusal:
                    return self._blocked(now, "rejected", [refusal])

            with self._rate_lock:
                # Counted and claimed together, so parallel calls cannot all slip under the
                # limit, and so another guard on the same state cannot start the same call.
                recent = self.state.calls_since(now.tool, self._clock() - 3600)
                if recent >= self.policy.hourly_limit_per_tool and approval is None:
                    reason = f"'{now.tool}' reached its hourly limit."
                    return self._blocked(now, "rejected", [reason])
                if not self.state.begin(now.id, now.tool, self._clock()):
                    return json.dumps(
                        {"status": "in_progress", "executed": None, "id": now.id, "tool": now.tool}
                    )
            return self._perform(now)

    def idempotency_key(self, method: str, params: dict) -> str:
        body = json.dumps([self.scope, method, _normal(params)], sort_keys=True, default=str)
        return hashlib.sha256(body.encode()).hexdigest()[:32]

    # -- internals --------------------------------------------------------------
    @staticmethod
    def _refusal(call: ToolCall, approval: Approval | None) -> str | None:
        """Why a call that needs a person must not run, or None if it may."""
        if approval is None:
            return "Needs a person's approval."
        if not approval.approved:
            return f"Rejected by {approval.approver}. {approval.note}".strip()
        if approval.call_id != call.id:
            return "The approval was given for a different call."
        if approval.facts_id != call.facts_id:
            # The person approved what they were shown, and that is no longer what would run.
            return "What this acts on changed while waiting. Review it again."
        return None

    def _perform(self, call: ToolCall) -> str:
        token = _current_key.set(call.id)
        try:
            result = self._run(call.tool, call.params)
        except Exception as exc:
            # Only a 4xx answer from PayPal means for certain that nothing happened. Anything
            # else (timeout, dropped connection, 5xx, an error after the response arrived)
            # leaves the outcome unknown, and saying "not executed" would be a guess.
            code = getattr(getattr(exc, "response", None), "status_code", None)
            refused = isinstance(code, int) and 400 <= code < 500
            status = "failed" if refused else "unknown"
            payload = {"id": call.id, "tool": call.tool, "error": str(exc)[:500]}
            # The claim is released either way: the same key goes out on the next attempt, so
            # PayPal can recognise a repeat of a request it did process.
            self.state.abandon(call.id)
            self.audit(f"tool_call_{status}", payload)
            return json.dumps({"status": status, "executed": False if refused else None, **payload})
        finally:
            _current_key.reset(token)
        self.state.finish(call.id, result)
        self.audit(
            "tool_call_executed", {"id": call.id, "tool": call.tool, "result": result[:2000]}
        )
        return result

    def _facts(self, method: str, params: dict, untrusted: Sequence[str] = ()) -> Facts:
        try:
            lookup = lookup_for(method, params)
            if lookup is None:
                return claimed_facts(method, params, untrusted)
            read_tool, read_params = lookup
            if read_tool in self.policy.deny_tools:
                return claimed_facts(method, params, untrusted)
            response = json.loads(self._run(read_tool, read_params))
        except Exception:
            response = None
        if not isinstance(response, dict) or not response:
            # No id, PayPal unreachable, or an empty body: nothing here is verified, and the
            # policy sends an unverified call on an existing object to a person.
            return claimed_facts(method, params, untrusted)
        return verified_facts(read_tool, response, params, untrusted)

    def _blocked(self, call: ToolCall, status: str, reasons: list[str]) -> str:
        self.audit(
            "tool_call_blocked",
            {"id": call.id, "tool": call.tool, "status": status, "reasons": reasons},
        )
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
    **options: Any,
) -> Guard:
    """Put a guard in front of a toolkit `PayPalAPI` instance, in place. Returns the guard.

    Calling it again on the same object returns the guard already there instead of stacking.
    """
    existing = getattr(api, "_mandatepay_guard", None)
    if existing is not None:
        if policy is not None and policy != existing.policy:
            raise ValueError("This PayPalAPI is already protected with a different policy.")
        return existing
    guard = Guard(api, policy, approver, audit, **options)
    # PayPalAPI is a pydantic model, which refuses ordinary attribute assignment.
    object.__setattr__(api, "run", guard.run)
    object.__setattr__(api, "_mandatepay_guard", guard)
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
