"""A sentence from the owner of a business, turned into the draft of one rule by a model.

This is the only place a model is asked. Its answer is untrusted: `gates.draft` decides
whether it is a rule at all, and a person decides whether it is the rule they meant. The
model is told the fields a rule can test and the names of the groups, and nothing else: no
customer message, no request and no history ever reaches it.
"""

import json
import time
from collections.abc import Awaitable, Callable
from typing import Any

import httpx

from app import routing
from app.assistant import gates
from app.config import Settings
from app.planner import chat_usage, said
from app.setup import endpoint

MAX_TEXT = 500
# One correction after a refusal. A model that is wrong twice is not asked a third time.
ATTEMPTS = 2
_MAX_LINES, _MAX_LINE = 5, 240
# Tokens of one answer. The longest, a document's findings, is well under this.
MAX_ANSWER = 2000

Ask = Callable[[list[dict[str, str]]], Awaitable[tuple[Any, dict[str, Any]]]]

_ACTIONS = {
    "money_out": "a refund or a payout: money leaves the account",
    "customer_facing": "something a customer receives: an invoice, a bill, a charge request",
    "money_in": "capturing a payment",
    "ledger": "changing what a customer owes or is recorded as having paid",
    "destructive": "cancelling or deleting something that was live",
    "draft": "a record nobody else sees yet",
    "read": "looking something up",
    "payment": "a purchase by the buying agent",
}

_INTRO = """You help the owner of a business write ONE rule for Tollsign, the control \
layer between their AI agents and their PayPal account. You only draft. A person reads the \
draft, tries it and turns it on; you decide nothing.

Reply with one JSON object and nothing else, in one of these two shapes.

1. When the sentence leaves out something a rule needs, or can be read two ways:
{"questions": ["...", "..."]}

2. Otherwise:
{"rule": {"name": "...", "then": "review" or "deny", "route": [{"group": "...", \
"approvals": 1}], "match": {"all": [{"field": "...", "op": "...", "value": ...}]}}, \
"assumed": ["..."]}"""

# How a rule is written. Shared with whatever else drafts one (see `casefile`).
RULE_SHAPE = """The rule
- "then" is "review" (the request stops and waits for people) or "deny" (it is refused). \
You cannot write a rule that lets requests through: if that is what is asked, say in \
"questions" that such a rule is written by hand in the editor.
- "never without X", "needs X", "ask X" mean "review" routed to X. "never", "block", \
"refuse", with nobody who could approve, mean "deny".
- "route" is for "review" only: the groups that approve, in order, each with how many \
different people: 1 unless the sentence gives a number. Use only the group names listed \
below, spelled exactly. If the sentence \
names people no listed group fits, ask which group. With no one named, leave "route" empty: \
anyone answers.
- "match" is a tree. A test is {"field", "op", "value"}; a group is {"all": [...]} or \
{"any": [...]}. Use only the fields and operators listed below. Never write "when".
- A test on something a request does not have is false, whatever the operator.
- "amount" is compared as a number, whatever the currency. When the sentence names a \
currency, add a test on "currency" (three capital letters). When it names none, do not \
guess one: say so in "assumed".
- "above", "over", "more than" are "gt". "from", "at least", "or more" are "gte". When the \
wording does not say whether the number itself is included, choose and say so in "assumed".
- A yes-or-no field is tested with "is" and true or false. Several values of one field are \
"in" with a list.
- When the sentence says what to do and a listed field holds it, write the rule. A question \
is for what the sentence truly leaves open, not for what the list below already answers."""

_ASKING = """Ask, do not guess, when: the kind of action is unclear; an amount, a count or \
a period is described and not given ("large", "many", "recent"); "A or B and C" could be \
grouped two ways; the sentence asks for something no listed field can test.

"assumed" lists every choice you made that the sentence did not make for you, one short \
line each. "name" says what the rule does, in at most 100 characters. Write "name", \
"questions" and "assumed" in the language of the sentence."""

_SYSTEM = f"{_INTRO}\n\n{RULE_SHAPE}\n\n{_ASKING}"


# What each built-in field holds, for the model. A name alone is not enough to pick one.
_MEANING = {
    "agent": "which agent asks",
    "action": "the kind of action (values below)",
    "amount": "the amount of the request, as a number",
    "currency": "the currency of that amount, three capital letters",
    "recipient": "who would be paid or written to: an email address or an account",
    "customer.known": "true when the customer is in the directory of the business",
    "customer.tier": "the category of the customer",
    "customer.months": "how many months they have been a customer",
    "customer.lifetime_value": "how much the customer paid so far",
    "refunds_30d": "refunds this customer ALREADY got in the last 30 days, not counting this "
    "request: 'the third refund' is refunds_30d gte 2",
    "recipient.first_time": "true when this recipient was never paid before",
    "recipient.count_24h": "payments already made to this recipient in the last 24 hours",
    "recipient.count_7d": "payments already made to this recipient in the last 7 days",
    "recipient.count_30d": "payments already made to this recipient in the last 30 days",
    "recipient.sum_7d": "amount already paid to this recipient in the last 7 days",
    "recipient.sum_30d": "amount already paid to this recipient in the last 30 days",
    routing.SAME_AMOUNT: "earlier payments of this very amount to this recipient in 30 days",
    "signals": "true when the message the agent read looks manipulated: hidden text, orders "
    "addressed to the agent, urgency, claimed authority",
    "time.hour": "hour of the day in UTC, 0 to 23: 'before 6 in the morning' is time.hour lt 6",
    "time.weekday": "day of the week in UTC",
}
_CUSTOM = "a field of the business's own, sent with the request; its value is text"


def _fields(catalog: list[dict[str, Any]]) -> str:
    lines = []
    for row in catalog:
        name = row["name"]
        meaning = _MEANING.get(name, _CUSTOM if name.startswith(routing.CUSTOM) else "")
        line = f"- {name} ({row['type']}; {', '.join(row['ops'])}): {meaning}"
        if row.get("choices"):
            line += f". One of: {', '.join(row['choices'])}"
        lines.append(line)
    return "\n".join(lines)


def context(doc: routing.Routing, catalog: list[dict[str, Any]]) -> str:
    """What a rule can test and who can approve, as a model is told it. The sample values of
    custom fields are left out of the catalog: whoever sent requests wrote them."""
    groups = ", ".join(f"{g.name} ({len(set(g.members))} people)" for g in doc.groups) or "none"
    actions = "\n".join(f"- {name}: {what}" for name, what in _ACTIONS.items())
    return (
        f"Fields a test can read (type; operators): what it holds\n{_fields(catalog)}\n"
        "A field of the business that is not listed can still be tested, as fields.<key>, "
        "when the sentence names it: text operators, and seen_before with true or false for "
        "whether another request already carried the same value.\n\n"
        f"Values of the field 'action'\n{actions}\n\n"
        f"Groups of approvers\n{groups}"
    )


def messages(text: str, doc: routing.Routing, catalog: list[dict[str, Any]]) -> list[dict]:
    """What the model is sent for one sentence."""
    return [
        {"role": "system", "content": f"{_SYSTEM}\n\n{context(doc, catalog)}"},
        {"role": "user", "content": f"The sentence:\n{text}"},
    ]


def lines(value: Any) -> list[str]:
    """Short lines of text a model sent, and nothing that is not one."""
    if not isinstance(value, list):
        return []
    return [v.strip()[:_MAX_LINE] for v in value if isinstance(v, str) and v.strip()][:_MAX_LINES]


async def suggest(
    text: str, doc: routing.Routing, catalog: list[dict[str, Any]], ask: Ask
) -> dict[str, Any]:
    """Questions for the person, or the draft of a rule that passed the gates.

    Raises `gates.Refused` when the model's second answer is still not a rule.
    """
    sent = messages(text, doc, catalog)
    problem = "The model gave no rule."
    for _ in range(ATTEMPTS):
        answer, usage = await ask(sent)
        answer = answer if isinstance(answer, dict) else {}
        questions = lines(answer.get("questions"))
        if questions and not answer.get("rule"):
            return {"questions": questions, "model": usage.get("model")}
        try:
            rule = gates.draft(answer.get("rule"), doc)
        except gates.Refused as exc:
            problem = str(exc)
            sent = [
                *sent,
                {"role": "assistant", "content": json.dumps(answer)[:4000]},
                {
                    "role": "user",
                    "content": f"That was refused: {problem} Reply again with one JSON "
                    "object: the corrected rule, or questions.",
                },
            ]
            continue
        return {"rule": rule, "assumed": lines(answer.get("assumed")), "model": usage.get("model")}
    raise gates.Refused(problem)


def _json(text: Any) -> Any:
    if not isinstance(text, str) or "{" not in text:
        # A model that spent its whole answer thinking sends nothing to read.
        raise ValueError("gave no answer")
    # Small models sometimes wrap the object in prose or a code fence.
    start, end = text.find("{"), text.rfind("}")
    return json.loads(text[start : end + 1])


class Translator:
    """Asks the first configured model that answers. The same providers the agents plan with."""

    # A provider that failed is left alone for this long: a job of several questions should
    # not wait on it again each time before going to the next one.
    REST = 90.0

    def __init__(
        self,
        settings: Settings,
        client: httpx.AsyncClient | None = None,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._settings = settings
        self._client = client or httpx.AsyncClient(timeout=40)
        self._clock = clock
        self._resting: dict[tuple[str, str | None], float] = {}

    def _targets(self) -> list[tuple[str, str | None]]:
        """Who is asked, in order: (provider, the model to ask it for, or None for its own).

        The assistant's own model comes first when there is one and a key to ask it with: a
        small, cheap model the prompts here were measured on (docs/eval-models.md). The
        providers the agents plan with follow, so a failure there still gets an answer.
        """
        settings = self._settings
        found: list[tuple[str, str | None]] = []
        if settings.assistant_model and settings.openrouter_api_key:
            found.append(("openrouter", settings.assistant_model))
        for name in (n.strip().lower() for n in settings.llm_provider.split(",")):
            if name and (name, None) not in found:
                found.append((name, None))
        return found

    def _ready(self, name: str) -> bool:
        if name == "gemini":
            return bool(self._settings.gemini_api_key)
        target = endpoint(self._settings, name)
        return bool(target and target[0] and target[2] and (target[1] or not target[3]))

    def available(self) -> bool:
        """Whether any provider in use has what it needs to be asked."""
        return any(self._ready(name) for name, _ in self._targets())

    async def __call__(self, sent: list[dict[str, str]]) -> tuple[Any, dict[str, Any]]:
        errors = []
        targets = self._targets()
        awake = [t for t in targets if self._resting.get(t, 0) <= self._clock()]
        # With every provider resting there is nobody else to ask: all are tried again.
        for target in awake or targets:
            name, model = target
            try:
                if name == "gemini":
                    return await self._gemini(sent)
                return await self._chat(name, sent, model)
            except (httpx.HTTPError, RuntimeError, ValueError, KeyError, IndexError) as exc:
                errors.append(f"{model or name}: {str(exc) or type(exc).__name__}"[:200])
                self._resting[target] = self._clock() + self.REST
        raise RuntimeError("; ".join(errors) or "no model is configured")

    async def _chat(
        self, name: str, sent: list[dict[str, str]], model: str | None = None
    ) -> tuple[Any, dict[str, Any]]:
        target = endpoint(self._settings, name)
        if target is None:
            raise RuntimeError("unknown provider")
        base_url, key, own, key_required = target
        model = model or own
        if not base_url or not model or (key_required and not key):
            raise RuntimeError("not configured")
        body: dict[str, Any] = {
            "model": model,
            "temperature": 0,
            "response_format": {"type": "json_object"},
            # An answer here is one JSON object. A model that runs on is cut, not paid for.
            "max_tokens": MAX_ANSWER,
            "messages": sent,
        }
        if name == "openrouter":
            # These jobs are reading and filling a form: thinking tokens cost more and take
            # longer than the answer. OpenRouter passes this only to models that have the switch.
            body["reasoning"] = {"enabled": False}
        headers = {"Authorization": f"Bearer {key}"} if key else {}
        resp = await self._client.post(f"{base_url}chat/completions", headers=headers, json=body)
        if resp.status_code == 400 and "reasoning" in body:
            # A model whose thinking cannot be switched off refuses the switch: ask it plainly.
            del body["reasoning"]
            resp = await self._client.post(
                f"{base_url}chat/completions", headers=headers, json=body
            )
        if resp.status_code != 200:
            raise RuntimeError(f"answered {resp.status_code}")
        answer = resp.json()
        return _json(answer["choices"][0]["message"]["content"]), chat_usage(answer, model)

    async def _gemini(self, sent: list[dict[str, str]]) -> tuple[Any, dict[str, Any]]:
        settings = self._settings
        if not settings.gemini_api_key:
            raise RuntimeError("not configured")
        system = "\n\n".join(m["content"] for m in sent if m["role"] == "system")
        turns = [
            {
                "role": "model" if m["role"] == "assistant" else "user",
                "parts": [{"text": m["content"]}],
            }
            for m in sent
            if m["role"] != "system"
        ]
        resp = await self._client.post(
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{settings.gemini_model}:generateContent",
            headers={"x-goog-api-key": settings.gemini_api_key},
            json={
                "systemInstruction": {"parts": [{"text": system}]},
                "contents": turns,
                "generationConfig": {"temperature": 0, "responseMimeType": "application/json"},
            },
        )
        if resp.status_code != 200:
            raise RuntimeError(f"answered {resp.status_code}")
        answer = resp.json()
        counts = answer.get("usageMetadata")
        counts = counts if isinstance(counts, dict) else {}
        reported = said(
            answer.get("modelVersion") or settings.gemini_model,
            counts.get("promptTokenCount"),
            counts.get("candidatesTokenCount"),
        )
        return _json(answer["candidates"][0]["content"]["parts"][0]["text"]), reported
