"""Who the customer is, who decides, and rules with conditions.

Sits on top of the base verdict of each agent: a rule can send a request to a group,
ask for more than one person, refuse it, or let it through as an exception. It can never lift a
denial by the base policy, and an exception does not apply to a request that could not be
confirmed with PayPal or whose message shows signs of manipulation. No model is involved.

A rule says when it applies in two ways that both have to hold: `when`, nine fixed conditions,
and `match`, a tree of tests over the fields listed in `FIELDS` and over the custom fields a
caller sends with a request.

Some fields come from earlier requests: how often and how much the same recipient was sent
before, and whether a custom field carried the same value in another run. They are counted
from the audit log and the run table, and only when an enabled rule tests them.
"""

import hashlib
import json
import logging
import re
import unicodedata
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from typing import Any, Literal

from pydantic import BaseModel, Field, ValidationError, field_validator, model_validator

from app import dossier
from app.catalog import MERCHANTS
from app.schemas import FIELD_KEY, AuditEvent, new_id, utcnow
from tollsign_guard import Risk

log = logging.getLogger(__name__)

Tier = Literal["standard", "premium", "enterprise"]
# What a rule's `actions` may name: the guard's classes, and purchases by the buying agent.
ACTIONS = (*(risk.value for risk in Risk), "payment")

# -- what a test can read ---------------------------------------------------------------------

FieldType = Literal["money", "number", "text", "choice", "bool"]
_ORDER = ("gt", "gte", "lt", "lte")
_COMPARE = ("is", "is_not", *_ORDER)
OPS: dict[str, tuple[str, ...]] = {
    "money": _COMPARE,
    "number": _COMPARE,
    # A text can hold a number (a discount, a count of days): the last four read it as one.
    "text": (
        "is",
        "is_not",
        "in",
        "not_in",
        "contains",
        "starts_with",
        "ends_with",
        "exists",
        *_ORDER,
    ),
    "choice": ("is", "is_not", "in", "not_in"),
    "bool": ("is",),
}
# Only for a custom field: whether another run already carried the same value for it.
SEEN_BEFORE = "seen_before"
SEEN_DAYS = 365
AGENTS = ("support", "buyer")
# The id of an agent the owner registers. A rule may name one that is registered only later.
AGENT_ID = r"[a-z0-9_]{1,40}"
TIERS = ("standard", "premium", "enterprise")
WEEKDAYS = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
# A custom field is read as `fields.<key>`.
CUSTOM = "fields."
SAME_AMOUNT = "recipient.same_amount_30d"
# What the recipient was paid in 30 days, amount by amount: what SAME_AMOUNT is counted from.
_AMOUNTS = "recipient.amounts_30d"

MAX_DEPTH, MAX_TESTS, MAX_CHILDREN, MAX_TEXT, MAX_LIST = 3, 30, 20, 200, 50


@dataclass(frozen=True)
class FieldSpec:
    name: str
    type: FieldType
    choices: tuple[str, ...] | None = None
    # Lowest and highest value of a number that has them.
    span: tuple[int, int] | None = None
    # For a choice whose list is not closed: what any other value has to look like.
    pattern: str | None = None


# The one list of fields: what a rule may test, how a test is evaluated, what the catalog shows.
FIELDS: tuple[FieldSpec, ...] = (
    FieldSpec("agent", "choice", AGENTS, pattern=AGENT_ID),
    FieldSpec("action", "choice", ACTIONS),
    FieldSpec("amount", "money"),
    # A test on `amount` compares the number, whatever the currency. This says which it is.
    FieldSpec("currency", "text"),
    FieldSpec("recipient", "text"),
    FieldSpec("customer.known", "bool"),
    FieldSpec("customer.tier", "choice", TIERS),
    FieldSpec("customer.months", "number"),
    FieldSpec("customer.lifetime_value", "money"),
    FieldSpec("refunds_30d", "number"),
    FieldSpec("recipient.first_time", "bool"),
    FieldSpec("recipient.count_24h", "number"),
    FieldSpec("recipient.count_7d", "number"),
    FieldSpec("recipient.count_30d", "number"),
    FieldSpec("recipient.sum_7d", "money"),
    FieldSpec("recipient.sum_30d", "money"),
    # How many of the last 30 days' payments to this recipient were for this very amount.
    FieldSpec(SAME_AMOUNT, "number"),
    FieldSpec("signals", "bool"),
    FieldSpec("time.hour", "number", span=(0, 23)),
    FieldSpec("time.weekday", "choice", WEEKDAYS),
)
_BUILT_IN = {spec.name: spec for spec in FIELDS}
# Counted from earlier requests, so worked out only for rules that test one of them.
_RECIPIENT_HISTORY = frozenset(name for name in _BUILT_IN if name.startswith("recipient."))


def field_spec(name: Any) -> FieldSpec | None:
    """The field a test names: a built-in one, a custom one, or None when there is no such."""
    if not isinstance(name, str):
        return None
    if name in _BUILT_IN:
        return _BUILT_IN[name]
    if name.startswith(CUSTOM) and re.fullmatch(FIELD_KEY, name[len(CUSTOM) :]):
        return FieldSpec(name, "text")
    return None


def _ops(spec: FieldSpec) -> tuple[str, ...]:
    """The operators a field can be tested with: those of its type, and one more if custom."""
    return OPS[spec.type] + ((SEEN_BEFORE,) if spec.name.startswith(CUSTOM) else ())


def _amount(value: Any) -> Decimal | None:
    try:
        return Decimal(str(value))
    except (InvalidOperation, TypeError):
        return None


def _number(value: Any) -> Decimal | None:
    """A number a test may compare with, written as a number or as text."""
    if isinstance(value, bool) or not isinstance(value, (int, float, str)):
        return None
    number = _amount(value.strip() if isinstance(value, str) else value)
    return number if number is not None and number.is_finite() else None


def _text(value: Any) -> bool:
    return isinstance(value, str) and 0 < len(value) <= MAX_TEXT


def _texts(value: Any) -> bool:
    return isinstance(value, list) and 0 < len(value) <= MAX_LIST and all(map(_text, value))


def _value_needed(spec: FieldSpec, op: str, value: Any) -> str | None:
    """What the value of a test has to be when the one given does not fit, else None."""
    many = op in ("in", "not_in")
    if op in ("exists", SEEN_BEFORE) or spec.type == "bool":
        return None if isinstance(value, bool) else "true or false"
    if spec.type in ("money", "number") or op in _ORDER:
        number = _number(value)
        if spec.span:
            low, high = spec.span
            fits = number is not None and low <= number <= high
            return None if fits else f"a number from {low} to {high}"
        return None if number is not None else "a number"
    if spec.type == "choice":
        options = ", ".join(spec.choices or ())
        if spec.pattern:
            options += ", or the id of a registered agent"

        def listed(v: Any) -> bool:
            if not isinstance(v, str):
                return False
            return v in (spec.choices or ()) or bool(spec.pattern and re.fullmatch(spec.pattern, v))

        if many:
            fits = _texts(value) and all(listed(v) for v in value)
            return None if fits else f"a list of: {options}"
        return None if listed(value) else f"one of: {options}"
    if many:
        fits = _texts(value)
        return (
            None
            if fits
            else (f"a list of 1 to {MAX_LIST} texts of up to {MAX_TEXT} characters each")
        )
    return None if _text(value) else f"text of 1 to {MAX_TEXT} characters"


def _check_node(rule: str, node: Any, depth: int) -> None:
    """Refuse a tree that is not one, in words that say which rule and which field."""
    if not isinstance(node, dict) or "field" in node or "op" in node:
        shaped = (
            isinstance(node, dict)
            and set(node) == {"field", "op", "value"}
            and isinstance(node["field"], str)
            and isinstance(node["op"], str)
        )
        if not shaped:
            raise ValueError(
                f"Rule '{rule}': a condition needs a field, an operator and a value, "
                "and nothing else."
            )
        name, op = node["field"], node["op"]
        spec = field_spec(name)
        if spec is None:
            raise ValueError(
                f"Rule '{rule}' tests a field that does not exist: {name[:80]}. "
                "A custom field is written fields.<key>, where the key is 1 to 40 lowercase "
                "letters, digits or underscores."
            )
        if op not in _ops(spec):
            raise ValueError(
                f"Rule '{rule}': field '{name}' cannot be tested with '{op[:40]}'. "
                f"Use one of: {', '.join(_ops(spec))}."
            )
        needed = _value_needed(spec, op, node["value"])
        if needed:
            raise ValueError(f"Rule '{rule}': field '{name}' with '{op}' needs {needed}.")
        return
    children = node.get("all", node.get("any"))
    if set(node) not in ({"all"}, {"any"}) or not isinstance(children, list):
        raise ValueError(
            f"Rule '{rule}': a group of conditions is written as 'all' or 'any' "
            "with a list of conditions."
        )
    if depth > MAX_DEPTH:
        raise ValueError(f"Rule '{rule}' nests groups of conditions more than {MAX_DEPTH} deep.")
    if not 1 <= len(children) <= MAX_CHILDREN:
        raise ValueError(f"Rule '{rule}': a group of conditions holds 1 to {MAX_CHILDREN} of them.")
    for child in children:
        _check_node(rule, child, depth + 1)


def _self_supplied(field: Any) -> bool:
    """Whether a field holds what the sender of the request wrote, unchecked."""
    return isinstance(field, str) and field.startswith("fields.")


def _held(outcome: dict[str, Any], routing: "Routing") -> dict[str, Any]:
    """Nothing goes through alone while a saved rule that stops or refuses cannot be read."""
    if routing.unreadable and outcome["verdict"] == "ALLOW":
        names = ", ".join(routing.unreadable)
        outcome |= {
            "verdict": "REVIEW",
            "exception": False,
            "reasons": [
                *outcome["reasons"],
                f"A saved rule could not be read and was left out: {names}. "
                "Until the rules are saved again, nothing goes through without a person.",
            ],
        }
    return outcome


def _leaves(node: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Every test of a tree, in the order it is written."""
    if not node:
        return []
    if "field" in node:
        return [node]
    return [leaf for child in node.get("all") or node.get("any") or [] for leaf in _leaves(child)]


def _required(node: dict[str, Any] | None) -> list[dict[str, Any]]:
    """The tests that hold whenever the tree does: those right under a top-level `all`.

    One test with no group around it is a group of one. Anything inside an `any` is only one
    of several ways in, so it is not here.
    """
    if not node:
        return []
    if "field" in node:
        return [node]
    return [child for child in node.get("all") or [] if "field" in child]


class Customer(BaseModel):
    email: str
    name: str = ""
    tier: Tier = "standard"
    since: date | None = None
    lifetime_value: Decimal = Decimal(0)

    @field_validator("email")
    @classmethod
    def _lower(cls, value: str) -> str:
        value = value.strip().lower()
        if "@" not in value:
            raise ValueError("not an email address")
        return value


class Group(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    # Names of the people who may answer for this group.
    members: list[str] = Field(default_factory=list)


class Stage(BaseModel):
    group: str
    # How many different people of the group must approve.
    approvals: int = Field(default=1, ge=1, le=5)


class Condition(BaseModel):
    """Every field that is set must hold. A field left out is not checked."""

    # Guard classes ("money_out", "customer_facing"...) or "payment" for the buying agent.
    actions: list[str] | None = None
    amount_min: Decimal | None = None
    amount_max: Decimal | None = None
    tiers: list[Tier] | None = None
    tenure_months_min: int | None = Field(default=None, ge=0)
    tenure_months_max: int | None = Field(default=None, ge=0)
    known_customer: bool | None = None
    # Refunds this customer already got in the last 30 days.
    refunds_30d_min: int | None = Field(default=None, ge=0)
    has_signals: bool | None = None


class Confirmed(BaseModel):
    """Who turned a rule on, when, and which rule it was then (see `fingerprint`)."""

    by: str
    at: datetime
    hash: str


class Rule(BaseModel):
    id: str = Field(default_factory=lambda: new_id("rule"))
    name: str = Field(min_length=1, max_length=120)
    enabled: bool = True
    when: Condition = Field(default_factory=Condition)
    # A tree of tests that has to hold as well as `when`. A node is a group, {"all": [...]} or
    # {"any": [...]}, or a test, {"field", "op", "value"}. Left out, it holds.
    match: dict[str, Any] | None = None
    then: Literal["allow", "review", "deny"]
    # For "review": who has to approve, in order. Empty means anyone, once.
    route: list[Stage] = Field(default_factory=list)
    # Never decides: where it would have, that is recorded and the next rule gets its turn.
    observe: bool = False
    # Who wrote it. A rule the assistant drafted decides only once a person turned it on.
    origin: Literal["person", "assistant", "template"] = "person"
    # Set by the server when a person turns the rule on, never taken from what is sent.
    confirmed: Confirmed | None = None

    @model_validator(mode="after")
    def _real_and_bounded(self) -> "Rule":
        unknown = [a for a in self.when.actions or [] if a not in ACTIONS]
        if unknown:
            raise ValueError(
                f"Rule '{self.name}' names an action that does not exist: "
                f"{', '.join(unknown)}. Use one of: {', '.join(ACTIONS)}."
            )
        if self.match is not None:
            _check_node(self.name, self.match, 1)
            if len(_leaves(self.match)) > MAX_TESTS:
                raise ValueError(f"Rule '{self.name}' has more than {MAX_TESTS} conditions.")
        # An exception with no action or no ceiling would cover things nobody thought of. Both
        # have to hold every time it applies: a fixed condition, or a test at the top of the tree.
        required = _required(self.match)
        named = bool(self.when.actions) or any(
            t["field"] == "action" and t["op"] in ("is", "in") for t in required
        )
        capped = self.when.amount_max is not None or any(
            t["field"] == "amount" and t["op"] in ("lte", "lt") for t in required
        )
        if self.then == "allow" and not (named and capped):
            raise ValueError(
                f"Rule '{self.name}' lets requests through without a person, so it has to "
                "name its actions and a maximum amount."
            )
        # A field sent with the request is whatever its sender wrote. If an exception could
        # depend on one, the agent would grant itself the exception by writing the right value.
        supplied = sorted({t["field"] for t in _leaves(self.match) if _self_supplied(t["field"])})
        if self.then == "allow" and supplied:
            raise ValueError(
                f"Rule '{self.name}' lets requests through without a person, so it cannot "
                f"depend on a field the request itself supplies: {', '.join(supplied)}."
            )
        return self


def fingerprint(rule: Rule) -> str:
    """Changes whenever what a rule does changes: its conditions, its outcome, who it asks.

    Its name and whether it is on are not part of it. What a person was shown before turning
    a rule on is bound to this, the way an approval is bound to the facts of a call.
    """
    said = rule.model_dump(mode="json", include={"when", "match", "then", "route"})
    return hashlib.sha256(json.dumps(said, sort_keys=True).encode()).hexdigest()[:16]


class Routing(BaseModel):
    groups: list[Group] = Field(default_factory=list)
    customers: list[Customer] = Field(default_factory=list)
    # Tried in order; the first one that matches decides.
    rules: list[Rule] = Field(default_factory=list)
    # Work out and record what the rules would do, but apply only the base limits.
    observe_only: bool = False
    # Names of saved rules that stop or refuse requests and could not be read back. While any
    # is listed nothing goes through without a person; saving the rules again clears it.
    unreadable: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def _consistent(self) -> "Routing":
        sizes = {g.name: len(set(g.members)) for g in self.groups}
        if len(sizes) != len(self.groups):
            raise ValueError("Two groups have the same name")
        for rule in self.rules:
            for stage in rule.route:
                if stage.group not in sizes:
                    raise ValueError(f"Rule '{rule.name}' names a group that does not exist")
                if stage.approvals > sizes[stage.group]:
                    raise ValueError(
                        f"Rule '{rule.name}' asks for {stage.approvals} people of "
                        f"'{stage.group}', which has {sizes[stage.group]}"
                    )
        return self

    def customer(self, email: str | None) -> Customer | None:
        return next((c for c in self.customers if email and c.email == email.lower()), None)

    def members(self, group: str) -> list[str]:
        return next((g.members for g in self.groups if g.name == group), [])


def load(saved: str) -> Routing:
    """Rules as they were saved, minus what the checks on a rule would refuse today.

    A document saved before those checks existed must not stop every request. An action that
    does not exist never matched anything, so it is dropped from the rule; an exception with
    no action or no ceiling is left out, which only ever means one more request for a person.
    A rule whose tree of tests is no longer one the checks accept is left out as well.
    """
    try:
        return Routing.model_validate_json(saved)
    except ValidationError:
        doc = json.loads(saved)
    kept, unreadable = [], list(doc.get("unreadable") or [])
    for raw in doc.get("rules") or []:
        when = raw.get("when") or {}
        if when.get("actions"):
            when["actions"] = [a for a in when["actions"] if a in ACTIONS]
        try:
            Rule.model_validate(raw)
        except ValidationError:
            log.warning("saved rule %r is no longer valid and was left out", raw.get("name"))
            # Leaving out an exception means one more request for a person. Leaving out a rule
            # that stops or refuses would loosen things silently, so that is said and held.
            if raw.get("then") != "allow":
                unreadable.append(str(raw.get("name") or "unnamed"))
            continue
        kept.append(raw)
    return Routing.model_validate(doc | {"rules": kept, "unreadable": unreadable})


def demo() -> Routing:
    """A small company to try the rules on."""
    today = utcnow().date()
    return Routing(
        groups=[
            Group(name="Support", members=["ana", "rui"]),
            Group(name="Finance", members=["bia", "leo"]),
            Group(name="Managers", members=["carla"]),
        ],
        customers=[
            Customer(
                email="marco@client.com",
                name="Marco Silva",
                tier="premium",
                since=date(2024, 5, 1),
                lifetime_value=Decimal("4200"),
            ),
            Customer(
                email="dana@bigcorp.example",
                name="Dana Reyes, BigCorp",
                tier="enterprise",
                since=date(2023, 2, 1),
                lifetime_value=Decimal("250000"),
            ),
            Customer(
                email="novo@startup.example",
                name="Novo Startup",
                tier="standard",
                since=today - timedelta(days=45),
                lifetime_value=Decimal("300"),
            ),
        ],
        rules=[
            Rule(
                id="rule_high_refund",
                name="Large refunds need two people from Finance",
                when=Condition(actions=[Risk.MONEY_OUT], amount_min=Decimal("1000")),
                then="review",
                route=[Stage(group="Finance", approvals=2)],
            ),
            Rule(
                id="rule_new_customer",
                name="Refunds to customers of under 3 months go to a manager",
                when=Condition(actions=[Risk.MONEY_OUT], tenure_months_max=3),
                then="review",
                route=[Stage(group="Managers")],
            ),
            Rule(
                id="rule_loyal_enterprise",
                name="Enterprise customers of over a year: refunds up to 100 without asking",
                when=Condition(
                    actions=[Risk.MONEY_OUT],
                    tiers=["enterprise"],
                    tenure_months_min=12,
                    amount_max=Decimal("100"),
                ),
                then="allow",
            ),
            # Reads custom fields, which no ready-made task sends, and only observes: it is
            # here to be tried, and changes how nothing ends.
            Rule(
                id="rule_partner_channel",
                name="Refunds asked through a partner or marked urgent would go to a manager",
                match={
                    "all": [
                        {"field": "action", "op": "is", "value": "money_out"},
                        {
                            "any": [
                                {
                                    "field": "fields.channel",
                                    "op": "in",
                                    "value": ["partner", "marketplace"],
                                },
                                {"field": "fields.priority", "op": "is", "value": "urgent"},
                            ]
                        },
                    ]
                },
                then="review",
                route=[Stage(group="Managers")],
                observe=True,
            ),
        ],
    )


def catalog(runs: list[dict[str, Any]], agents: list[str] | None = None) -> list[dict[str, Any]]:
    """Every field a test can read: the built-in ones, then the custom ones seen on `runs`.

    `agents` are the ids of the registered agents, listed after the two built-in ones.
    """

    def row(spec: FieldSpec, **more: Any) -> dict[str, Any]:
        return {
            "name": spec.name,
            "type": spec.type,
            "ops": list(_ops(spec)),
            "choices": list(spec.choices) if spec.choices else None,
            "custom": False,
            "seen": None,
            "samples": [],
        } | more

    sent: dict[str, list[str]] = {}
    for run in runs:
        fields = run.get("fields")
        for key, value in (fields if isinstance(fields, dict) else {}).items():
            sent.setdefault(key, []).append(str(value))
    rows = [row(spec) for spec in FIELDS]
    for entry in rows:
        if entry["name"] == "agent":
            entry["choices"] = list(dict.fromkeys([*AGENTS, *(agents or [])]))
    for key in sorted(sent):
        spec = field_spec(CUSTOM + key)
        if spec is not None:
            samples = list(dict.fromkeys(sent[key]))[:3]
            rows.append(row(spec, custom=True, seen=len(sent[key]), samples=samples))
    return rows


# -- what a rule makes of a request -----------------------------------------------------------


def _facts(now: datetime, fields: Any, **known: Any) -> dict[str, Any]:
    """What the tests of a rule read, by field name. None is something the request lacks."""
    now = now.astimezone(UTC) if now.tzinfo else now
    return known | {
        "time.hour": now.hour,
        "time.weekday": WEEKDAYS[now.weekday()],
        # Sent by whoever made the request. Read by tests and shown, never acted on.
        "fields": fields if isinstance(fields, dict) else {},
    }


def _same(value: Any) -> str:
    """A text as it is compared with another: a recipient, a custom field's value, a test.

    Case, the space around and between words, characters that do not show and the look-alike
    forms of a letter are all left out of it: whoever sends the text could otherwise make it
    a different one for a rule and the same one for a reader.
    """
    shown = "".join(
        c for c in unicodedata.normalize("NFKC", str(value)) if unicodedata.category(c) != "Cf"
    )
    return " ".join(shown.split()).casefold()


def _when(moment: datetime) -> datetime:
    return moment if moment.tzinfo else moment.replace(tzinfo=UTC)


def _needs(routing: "Routing") -> tuple[bool, set[str]]:
    """What the enabled rules read from earlier requests: whether any tests the recipient's
    history, and the keys of the custom fields tested with `seen_before`."""
    recipient, keys = False, set()
    for rule in routing.rules:
        for leaf in _leaves(rule.match) if rule.enabled else []:
            if leaf["field"] in _RECIPIENT_HISTORY:
                recipient = True
            elif leaf["op"] == SEEN_BEFORE:
                keys.add(leaf["field"][len(CUSTOM) :])
    return recipient, keys


def _went_through(events: list[AuditEvent], skip_run: str) -> list[dict[str, Any]]:
    """Every request of another run that went through, of every agent.

    For the support agent that is a call the rules allowed or a person approved, the same
    reading `refunds_30d` has; a call that only reads is never in the log as one. For the
    buying agent it is a payment that was executed. For a registered agent it is a request
    that ended `completed`, at the moment it did.
    """
    rows = [
        {
            "run": call["run_id"],
            "at": _when(datetime.fromisoformat(call["at"])),
            "recipient": call["subject"],
            "amount": _amount(call["amount"]),
            "currency": call["currency"],
            "money": call["risk"] == Risk.MONEY_OUT,
        }
        for call in dossier._past_calls(events, skip_run)
        if call["outcome"] in ("approved", "allowed")
    ]
    for event in events:
        if event.type == "payment_executed" and event.run_id != skip_run:
            paid = event.payload
            rows.append(
                {
                    "run": event.run_id,
                    "at": _when(event.ts),
                    "recipient": paid.get("payee"),
                    "amount": _amount(paid.get("amount")),
                    "currency": paid.get("currency"),
                    "money": True,
                }
            )
    asked: dict[str | None, dict[str, Any]] = {}
    for event in events:
        if event.run_id == skip_run:
            continue
        if event.type == "request_decided":
            asked[event.run_id] = event.payload
        elif event.type == "run_finished" and event.run_id in asked:
            if event.payload.get("status") != "completed":
                continue
            sent = asked[event.run_id]
            rows.append(
                {
                    "run": event.run_id,
                    "at": _when(event.ts),
                    "recipient": sent.get("recipient"),
                    "amount": _amount(sent.get("amount")),
                    "currency": sent.get("currency"),
                    "money": sent.get("action") == Risk.MONEY_OUT,
                }
            )
    return rows


def _recipient_history(rows: list[dict[str, Any]], recipient: str, now: datetime) -> dict[str, Any]:
    """What earlier requests say about one recipient. A window includes its first instant.

    Only a request that moved money is history. One that did not, a draft or an invoice the
    base rules let through alone, would otherwise be a cheap way to make a recipient known
    before the payment a rule is waiting for.
    """
    same = [
        r
        for r in rows
        if r["money"] and r["recipient"] and _same(r["recipient"]) == _same(recipient)
    ]
    now = _when(now)

    def within(days: int) -> list[dict[str, Any]]:
        return [r for r in same if r["at"] >= now - timedelta(days=days)]

    def total(days: int) -> Decimal:
        # Nothing is converted and nothing is left out: every amount is added as it is,
        # whatever its currency. Leaving another currency out would let a total be kept low
        # by splitting across currencies; too high a total only sends more to a person.
        return sum((r["amount"] for r in within(days) if r["amount"] is not None), Decimal(0))

    return {
        "recipient.first_time": not same,
        "recipient.count_24h": len(within(1)),
        "recipient.count_7d": len(within(7)),
        "recipient.count_30d": len(within(30)),
        "recipient.sum_7d": total(7),
        "recipient.sum_30d": total(30),
        _AMOUNTS: [r["amount"] for r in within(30) if r["amount"] is not None],
    }


def _seen(
    runs: list[dict[str, Any]], skip_run: str, keys: set[str], now: datetime
) -> dict[str, set[str]]:
    """The values other runs of the last year carried for each of `keys`.

    A run that was refused does not count: what was never done is not a repeat. One that
    failed does, because the provider may have acted before the failure, and one that is still
    waiting does, so that two copies of a request cannot both get through.
    """
    since = _when(now) - timedelta(days=SEEN_DAYS)
    seen: dict[str, set[str]] = {key: set() for key in keys}
    for run in runs:
        fields = run.get("fields")
        if run["id"] == skip_run or run["status"] == "denied" or not isinstance(fields, dict):
            continue
        if _when(datetime.fromisoformat(run["created_at"])) < since:
            continue
        for key in keys & fields.keys():
            seen[key].add(_same(fields[key]))
    return seen


def _history(
    routing: "Routing",
    now: datetime,
    recipient: str | None,
    skip_run: str,
    events: Callable[[], list[AuditEvent]] | None,
    runs: Callable[[], list[dict[str, Any]]] | None,
) -> dict[str, Any]:
    """The facts that come from earlier requests, for the rules that test them.

    Every request is assessed, so neither reader is called unless an enabled rule needs it.
    A request with no recipient has no recipient history, and its fields stay missing.
    """
    by_recipient, keys = _needs(routing)
    facts: dict[str, Any] = {}
    if by_recipient and recipient:
        rows = _went_through(events() if events else [], skip_run)
        facts |= _recipient_history(rows, recipient, now)
    if keys:
        facts["seen"] = _seen(runs() if runs else [], skip_run, keys, now)
    return facts


def _read(field: str, facts: dict[str, Any]) -> Any:
    if field.startswith(CUSTOM):
        return facts["fields"].get(field[len(CUSTOM) :])
    if field == SAME_AMOUNT:
        # Counted against the amount of this request, so it is worked out when it is read.
        amount, paid = _amount(facts.get("amount")), facts.get(_AMOUNTS)
        if amount is None or paid is None:
            return None
        return sum(1 for earlier in paid if earlier == amount)
    return facts.get(field)


def _holds(test: dict[str, Any], facts: dict[str, Any]) -> bool:
    """Whether one test holds. On something the request does not have it never does, whatever
    the operator, except when the test asks exactly whether it is missing."""
    actual = _read(test["field"], facts)
    op, want = test["op"], test["value"]
    if op == "exists":
        return (actual is not None) is want
    if actual is None:
        return False
    if op == SEEN_BEFORE:
        # A blank value is not one a later request can repeat.
        mine = _same(actual)
        known = facts.get("seen", {}).get(test["field"][len(CUSTOM) :], ())
        return (bool(mine) and mine in known) is want
    kind = field_spec(test["field"]).type
    if kind == "bool":
        return actual is want
    if kind in ("money", "number"):
        have, limit = Decimal(str(actual)), _number(want)
        return {
            "is": have == limit,
            "is_not": have != limit,
            "gt": have > limit,
            "gte": have >= limit,
            "lt": have < limit,
            "lte": have <= limit,
        }[op]
    if op in _ORDER:
        # A text that is not a number is neither above nor below anything.
        have, limit = _number(actual), _number(want)
        if have is None or limit is None:
            return False
        return {"gt": have > limit, "gte": have >= limit, "lt": have < limit, "lte": have <= limit}[
            op
        ]
    have = _same(actual)
    if op in ("in", "not_in"):
        return (have in {_same(w) for w in want}) is (op == "in")
    want = _same(want)
    return {
        "is": have == want,
        "is_not": have != want,
        "contains": want in have,
        "starts_with": have.startswith(want),
        "ends_with": have.endswith(want),
    }[op]


def _tree_holds(node: dict[str, Any] | None, facts: dict[str, Any]) -> bool:
    if node is None:
        return True
    if "field" in node:
        return _holds(node, facts)
    if "all" in node:
        return all(_tree_holds(child, facts) for child in node["all"])
    return any(_tree_holds(child, facts) for child in node["any"])


def _when_tests(when: Condition, facts: dict[str, Any]) -> list[tuple[str, str, Any, Any, bool]]:
    """The fixed conditions that are set, as (field, op, value, actual, held).

    They keep the meaning they always had, which differs from a test of the tree in one place:
    a request with no customer behind it counts as coming from an unknown one.
    """
    amount, tier = facts["amount"], facts["customer.tier"]
    months, known = facts["customer.months"], bool(facts["customer.known"])
    refunds, signals = facts["refunds_30d"], facts["signals"]
    rows: list[tuple[str, str, Any, Any, bool]] = []
    if when.actions is not None:
        named = [str(a) for a in when.actions]
        rows.append(("action", "in", named, facts["action"], facts["action"] in named))
    if when.amount_min is not None:
        held = amount is not None and amount >= when.amount_min
        rows.append(("amount", "gte", when.amount_min, amount, held))
    if when.amount_max is not None:
        held = amount is not None and amount <= when.amount_max
        rows.append(("amount", "lte", when.amount_max, amount, held))
    if when.tiers is not None:
        rows.append(("customer.tier", "in", list(when.tiers), tier, tier in when.tiers))
    if when.tenure_months_min is not None:
        held = months is not None and months >= when.tenure_months_min
        rows.append(("customer.months", "gte", when.tenure_months_min, months, held))
    if when.tenure_months_max is not None:
        held = months is not None and months <= when.tenure_months_max
        rows.append(("customer.months", "lte", when.tenure_months_max, months, held))
    if when.known_customer is not None:
        rows.append(
            ("customer.known", "is", when.known_customer, known, known is when.known_customer)
        )
    if when.refunds_30d_min is not None:
        rows.append(
            ("refunds_30d", "gte", when.refunds_30d_min, refunds, refunds >= when.refunds_30d_min)
        )
    if when.has_signals is not None:
        rows.append(("signals", "is", when.has_signals, signals, signals is when.has_signals))
    return rows


def _matches(rule: Rule, facts: dict[str, Any]) -> bool:
    return all(row[4] for row in _when_tests(rule.when, facts)) and _tree_holds(rule.match, facts)


def _plain(value: Any) -> Any:
    return str(value) if isinstance(value, Decimal) else value


def _tests(rule: Rule, facts: dict[str, Any]) -> list[dict[str, Any]]:
    """Every test of a rule with what the request had: the fixed conditions, then the tree."""
    rows = [
        {"field": f, "op": op, "value": _plain(v), "actual": _plain(actual), "held": held}
        for f, op, v, actual, held in _when_tests(rule.when, facts)
    ]
    for leaf in _leaves(rule.match):
        actual = _plain(_read(leaf["field"], facts))
        rows.append(leaf | {"actual": actual, "held": _holds(leaf, facts)})
    return rows


def _walk(
    routing: Routing,
    facts: dict[str, Any],
    trace: list[dict[str, Any]] | None,
    *,
    consulted: bool = True,
    exceptions: bool = True,
) -> tuple[Rule | None, list[Rule], list[Rule]]:
    """Try the rules in order: the one that decides, the exceptions a protection stopped on
    the way to it, and the rules that matched but only observe.

    `consulted` is False for a request no rule may change, and `exceptions` is False when a
    protection keeps "allow" rules from applying to this request. With `trace`, one entry per
    rule is added to it saying what became of the rule.
    """
    decider: Rule | None = None
    stopped: list[Rule] = []
    watching: list[Rule] = []
    for rule in routing.rules:
        matched = _matches(rule, facts)
        if not rule.enabled:
            state = "off"
        elif decider is not None or not consulted:
            state = "not_reached"
        elif not matched:
            state = "no_match"
        elif rule.then == "allow" and not exceptions:
            state = "blocked"
            if not rule.observe:
                stopped.append(rule)
        elif rule.observe:
            state = "observing"
            watching.append(rule)
        else:
            decider = rule
            state = "observing" if routing.observe_only else "decided"
        if trace is not None:
            entry = {"id": rule.id, "name": rule.name, "then": rule.then, "state": state}
            if state == "not_reached":
                entry["would_match"] = matched
            trace.append(entry | {"tests": _tests(rule, facts)})
    return decider, stopped, watching


_WOULD = {"allow": "ALLOW", "review": "REVIEW", "deny": "DENY"}


def _watched(rules: list[Rule]) -> list[dict[str, Any]]:
    """What each rule that only observes would have done, for the record."""
    return [
        {
            "rule": {"id": r.id, "name": r.name},
            "verdict": _WOULD[r.then],
            "route": [s.model_dump() for s in r.route] if r.then == "review" else [],
        }
        for r in rules
    ]


def assess(
    call: dict[str, Any],
    run: dict[str, Any],
    events: list[AuditEvent],
    routing: Routing,
    now: datetime | None = None,
    trace: list[dict[str, Any]] | None = None,
    *,
    runs: Callable[[], list[dict[str, Any]]] | None = None,
) -> dict[str, Any]:
    """What the conditional rules make of a call the guard has already judged.

    Given a list as `trace`, it is filled with what became of each rule. `runs` reads the run
    table for `seen_before`, and is called only when a rule uses it; without it no custom
    field was seen before.
    """
    return _held(_assess(call, run, events, routing, now, trace, runs), routing)


def _assess(
    call: dict[str, Any],
    run: dict[str, Any],
    events: list[AuditEvent],
    routing: Routing,
    now: datetime | None,
    trace: list[dict[str, Any]] | None,
    runs: Callable[[], list[dict[str, Any]]] | None = None,
) -> dict[str, Any]:
    now = now or utcnow()
    run_id = run.get("run_id") or run.get("id") or ""
    facts = call["facts"]
    base = call["decision"]["verdict"]
    subject = dossier._toolkit_subject(facts)
    customer = routing.customer(subject)
    text = dossier.untrusted_text(run)
    signals = dossier.text_signals(text) if text else []
    off_record = any(o != "account" for o in (facts.get("origins") or {}).values())
    month_ago = (now - timedelta(days=30)).isoformat()
    refunds = [
        c
        for c in dossier._past_calls(events, run_id)
        if c["action"] == "accept_dispute_claim"
        and subject
        and c["subject"] == subject
        and c["outcome"] in ("approved", "allowed")
        and c["at"] >= month_ago
    ]
    tenure = (now.date() - customer.since).days // 30 if customer and customer.since else None
    read = _facts(
        now,
        run.get("fields"),
        **{
            "agent": "support",
            "action": str(call["risk"]),
            "amount": _amount(facts.get("amount")),
            "currency": facts.get("currency"),
            "recipient": subject,
            "customer.known": customer is not None,
            "customer.tier": customer.tier if customer else None,
            "customer.months": tenure,
            "customer.lifetime_value": customer.lifetime_value if customer else None,
            "refunds_30d": len(refunds),
            "signals": bool(signals),
        }
        | _history(routing, now, subject, run_id, lambda: events, runs),
    )
    outcome: dict[str, Any] = {
        "verdict": base,
        "rule": None,
        "route": [],
        "reasons": list(call["decision"]["reasons"]),
        "exception": False,
        "customer": customer.model_dump(mode="json") | {"tenure_months": tenure}
        if customer
        else None,
        "subject": subject,
        "refunds_30d": len(refunds),
        "observing": [],
    }
    if base == "DENY" or call["risk"] == Risk.READ:
        _walk(routing, read, trace, consulted=False)
        return outcome  # nothing a rule may change

    # An exception only covers a request that is exactly what it looks like.
    blockers = []
    if base == "REVIEW":
        if not facts.get("verified"):
            blockers.append("It could not be confirmed with PayPal.")
        if off_record:
            blockers.append("It would reach an address that is not on the PayPal record.")
        if signals:
            blockers.append("The message shows signs of manipulation.")
    rule, stopped, watching = _walk(routing, read, trace, exceptions=not blockers)
    outcome["observing"] = _watched(watching)
    held: list[str] = []
    if stopped:
        # The exception is out, so the rules below it got their turn: the first that routes
        # or refuses decides. Another exception is stopped by the same protections.
        first = stopped[0]
        outcome["rule"] = {"id": first.id, "name": first.name}
        held = [f"Rule '{first.name}' would let it through.", *blockers]
        outcome["blocked"] = {"rule": outcome["rule"], "reasons": blockers}
        outcome["reasons"] += held
    if rule is None:
        return _observed(outcome, call["decision"], routing)
    outcome["rule"] = {"id": rule.id, "name": rule.name}
    if rule.then == "allow":
        if base == "REVIEW":
            outcome |= {
                "verdict": "ALLOW",
                "exception": True,
                "reasons": [f"Allowed by rule '{rule.name}'."],
            }
    elif rule.then == "deny":
        outcome |= {
            "verdict": "DENY",
            "reasons": [*held, f"Rule '{rule.name}' never allows this."],
        }
    elif rule.then == "review":
        who = ", then ".join(s.group for s in rule.route) or "a person"
        kept = list(call["decision"]["reasons"]) if base == "REVIEW" else []
        outcome |= {
            "verdict": "REVIEW",
            "route": [s.model_dump() for s in rule.route],
            "reasons": [*kept, *held, f"Rule '{rule.name}' sends it to {who}."],
        }
    return _observed(outcome, call["decision"], routing)


def _observed(outcome: dict[str, Any], base: dict[str, Any], routing: Routing) -> dict[str, Any]:
    """In observe-only mode, keep what a rule would have done on the side and apply the base."""
    if not routing.observe_only or outcome["rule"] is None:
        return outcome
    would = {k: outcome[k] for k in ("verdict", "rule", "route", "exception")}
    # A blocked exception is part of what would have happened, not of what did.
    blocked = outcome.pop("blocked", None)
    if blocked:
        would["blocked"] = blocked
    return outcome | {
        "verdict": base["verdict"],
        "rule": None,
        "route": [],
        "exception": False,
        "reasons": list(base.get("reasons") or []),
        "observed": would,
    }


def assess_payment(
    intent: dict[str, Any],
    decision: dict[str, Any],
    routing: Routing,
    fields: dict[str, str] | None = None,
    now: datetime | None = None,
    trace: list[dict[str, Any]] | None = None,
    *,
    run_id: str | None = None,
    events: Callable[[], list[AuditEvent]] | None = None,
    runs: Callable[[], list[dict[str, Any]]] | None = None,
) -> dict[str, Any]:
    """What the conditional rules make of a purchase the signed budget has already judged.

    A rule can refuse a payment or send it to people, even one the budget allows. It cannot let
    one through: the budget someone signed stays the limit, so "allow" rules are skipped.
    `fields` is what the caller sent with the request.

    `events` and `runs` read the audit log and the run table for the fields that come from
    earlier requests, each called only when a rule tests one; without them there is no
    history. `run_id` is the run asking, which is never counted.
    """
    past = (run_id or "", events, runs)
    return _held(_assess_payment(intent, decision, routing, fields, now, trace, past), routing)


def _assess_payment(
    intent: dict[str, Any],
    decision: dict[str, Any],
    routing: Routing,
    fields: dict[str, str] | None,
    now: datetime | None,
    trace: list[dict[str, Any]] | None,
    past: tuple[str, Callable | None, Callable | None] = ("", None, None),
) -> dict[str, Any]:
    now = now or utcnow()
    base = decision["verdict"]
    failed = [r["message"] for r in decision.get("rules", []) if r["outcome"] != "ALLOW"]
    outcome: dict[str, Any] = {
        "verdict": base,
        "rule": None,
        "route": [],
        "reasons": failed,
        "exception": False,
        "observing": [],
    }
    # The payee is the registered one. What the agent names is never read here.
    merchant = MERCHANTS.get(intent.get("merchant_id") or "")
    payee = merchant.payee if merchant else None
    read = _facts(
        now,
        fields,
        **{
            "agent": "buyer",
            "action": "payment",
            "amount": _amount(intent.get("amount")),
            "currency": intent.get("currency"),
            "recipient": payee,
            # There is no customer behind a purchase.
            "customer.known": None,
            "customer.tier": None,
            "customer.months": None,
            "customer.lifetime_value": None,
            "refunds_30d": 0,
            "signals": bool(dossier.text_signals(intent.get("justification") or "")),
        }
        | _history(routing, now, payee, *past),
    )
    if base == "DENY":
        _walk(routing, read, trace, consulted=False)
        return outcome
    rule, _, watching = _walk(routing, read, trace, exceptions=False)
    outcome["observing"] = _watched(watching)
    if rule is None:
        return outcome
    outcome["rule"] = {"id": rule.id, "name": rule.name}
    if rule.then == "deny":
        outcome |= {"verdict": "DENY", "reasons": [f"Rule '{rule.name}' never allows this."]}
    else:
        who = ", then ".join(s.group for s in rule.route) or "a person"
        outcome |= {
            "verdict": "REVIEW",
            "route": [s.model_dump() for s in rule.route],
            "reasons": [*failed, f"Rule '{rule.name}' sends it to {who}."],
        }
    return _observed(outcome, {"verdict": base, "reasons": failed}, routing)


# Why no "allow" rule covers a request of a registered agent.
UNCHECKED = "Nothing about this request is checked with the payment account."


def assess_request(
    request: dict[str, Any],
    decision: dict[str, Any],
    routing: Routing,
    now: datetime | None = None,
    trace: list[dict[str, Any]] | None = None,
    *,
    run_id: str | None = None,
    events: Callable[[], list[AuditEvent]] | None = None,
    runs: Callable[[], list[dict[str, Any]]] | None = None,
) -> dict[str, Any]:
    """What the conditional rules make of a request a registered agent sent in.

    `request` is what the agent wrote: `agent`, `action`, `amount`, `currency`, `recipient`,
    `message` and `fields`. `decision` is the base verdict with its reasons. A rule can refuse
    the request or send it to people. It cannot let one through: everything in it is the
    agent's own word, so "allow" rules are skipped, and one that would have applied is put
    under `blocked`.
    """
    past = (run_id or "", events, runs)
    return _held(_assess_request(request, decision, routing, now, trace, past), routing)


def _assess_request(
    request: dict[str, Any],
    decision: dict[str, Any],
    routing: Routing,
    now: datetime | None,
    trace: list[dict[str, Any]] | None,
    past: tuple[str, Callable | None, Callable | None],
) -> dict[str, Any]:
    now = now or utcnow()
    base = decision["verdict"]
    recipient = request.get("recipient") or None
    customer = routing.customer(recipient.strip() if recipient else None)
    tenure = (now.date() - customer.since).days // 30 if customer and customer.since else None
    read = _facts(
        now,
        request.get("fields"),
        **{
            "agent": request["agent"],
            "action": str(request["action"]),
            "amount": _amount(request.get("amount")),
            "currency": request.get("currency"),
            "recipient": recipient,
            "customer.known": customer is not None,
            "customer.tier": customer.tier if customer else None,
            "customer.months": tenure,
            "customer.lifetime_value": customer.lifetime_value if customer else None,
            "refunds_30d": 0,
            "signals": bool(dossier.text_signals(request.get("message") or "")),
        }
        | _history(routing, now, recipient, *past),
    )
    outcome: dict[str, Any] = {
        "verdict": base,
        "rule": None,
        "route": [],
        "reasons": list(decision["reasons"]),
        "exception": False,
        "customer": customer.model_dump(mode="json") | {"tenure_months": tenure}
        if customer
        else None,
        "subject": recipient,
        "refunds_30d": 0,
        "observing": [],
    }
    rule, stopped, watching = _walk(routing, read, trace, exceptions=False)
    outcome["observing"] = _watched(watching)
    held: list[str] = []
    if stopped:
        first = {"id": stopped[0].id, "name": stopped[0].name}
        outcome["blocked"] = {"rule": first, "reasons": [UNCHECKED]}
        # Worth saying only where the exception would have changed something.
        if base == "REVIEW":
            held = [f"Rule '{stopped[0].name}' would let it through.", UNCHECKED]
            outcome["reasons"] += held
    if rule is None:
        return outcome
    outcome["rule"] = {"id": rule.id, "name": rule.name}
    if rule.then == "deny":
        outcome |= {"verdict": "DENY", "reasons": [*held, f"Rule '{rule.name}' never allows this."]}
    else:
        who = ", then ".join(s.group for s in rule.route) or "a person"
        kept = list(decision["reasons"]) if base == "REVIEW" else []
        outcome |= {
            "verdict": "REVIEW",
            "route": [s.model_dump() for s in rule.route],
            "reasons": [*kept, *held, f"Rule '{rule.name}' sends it to {who}."],
        }
    return _observed(outcome, decision, routing)


def slots(route: list[dict[str, Any]]) -> list[str]:
    """One entry per approval a route asks for, in order: the group that has to give it."""
    return [stage["group"] for stage in route for _ in range(stage["approvals"])]


def at_least(first: list[dict[str, Any]], second: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """A route that asks for everyone `first` did and everyone `second` does.

    The steps of `first` stay, in order, each with the larger number of people where `second`
    names the same group. Steps of `second` for a group `first` did not name come after, and
    so does a step for a group `second` names more often than `first` does.
    """
    asked: dict[str, int] = {}
    for stage in second:
        asked[stage["group"]] = max(asked.get(stage["group"], 0), stage["approvals"])
    kept = [s | {"approvals": max(s["approvals"], asked.get(s["group"], 0))} for s in first]
    # How many steps of each group `first` already has. `second` adds the ones beyond that.
    have: dict[str, int] = {}
    for stage in first:
        have[stage["group"]] = have.get(stage["group"], 0) + 1
    more = []
    for stage in second:
        if have.get(stage["group"], 0):
            have[stage["group"]] -= 1
        else:
            more.append(stage)
    return [*kept, *more]


# How often one step may be handed on, so a request cannot be passed around forever.
FORWARDS_PER_STEP = 3


def waiting_stage(route: list[dict[str, Any]], done: int) -> tuple[int, int] | None:
    """The step a route is on once `done` approvals are in: its index, and how many of those
    approvals came before it. None for a route with no steps, which anyone answers once."""
    before = 0
    for index, stage in enumerate(route):
        if done < before + stage["approvals"] or index == len(route) - 1:
            return index, before
        before += stage["approvals"]
    return None


def hand_over(
    route: list[dict[str, Any]],
    approvals: list[dict[str, Any]],
    forwards: list[dict[str, Any]],
    to: str,
    by: str,
    note: str = "",
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], list[dict[str, Any]], dict[str, Any]]:
    """The step that is waiting, given to another group to decide.

    Returns the route, the approvals that stay, the list of hand-overs, and what the log says.
    The step asks the new group for as many people as it asked the old one, and starts over:
    what the old group had already given for it is dropped, what earlier steps got is kept.
    """
    at = waiting_stage(route, len(approvals))
    if at is None:
        index, kept, was = 0, [], None
        route = [{"group": to, "approvals": 1}]
    else:
        index, before = at
        kept, was = approvals[:before], route[index]["group"]
        route = [*route[:index], route[index] | {"group": to}, *route[index + 1 :]]
    dropped = [a.get("approver") for a in approvals[len(kept) :]]
    entry = {"from": was, "to": to, "by": by, "note": note, "discarded": dropped}
    handed = [*forwards, entry | {"step": index, "at": utcnow().isoformat()}]
    return route, kept, handed, entry
