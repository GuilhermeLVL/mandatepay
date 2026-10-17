"""Requests made up to try rules on: one a rule catches, and the ones just either side of
each number it names. Used to show a person where a rule's edges are, and to tell whether a
change to the rules leaves any request held less than before.

Trying cases is a test, not a proof: a request that is in none of them can still come out
differently. What is certain without trying anything is said in `docs/rules.md`: a rule that
stops or refuses, put last, leaves no request held less.
"""

from datetime import datetime
from decimal import Decimal
from typing import Any

from app import routing
from app.assistant.words import legacy

_RANK = {"ALLOW": 0, "REVIEW": 1, "DENY": 2}
_CENT, _ONE = Decimal("0.01"), Decimal(1)
# Shown with every case, whichever fields the rules test.
_ALWAYS = ("action", "amount", "currency", "recipient")
MAX_EXAMPLES, MAX_WEAKER, MAX_CASES = 12, 20, 3000


def blank(now: datetime) -> dict[str, Any]:
    """A request with nothing known about it, as the tests of a rule read one."""
    return routing._facts(
        now,
        {},
        **{
            "agent": None,
            "action": None,
            "amount": None,
            "currency": None,
            "recipient": None,
            "customer.known": None,
            "customer.tier": None,
            "customer.months": None,
            "customer.lifetime_value": None,
            "refunds_30d": 0,
            "signals": False,
        },
    )


def _path(node: dict[str, Any] | None) -> list[dict[str, Any]]:
    """Tests that, held together, make a tree hold: all of an `all`, the first of an `any`."""
    if not node:
        return []
    if "field" in node:
        return [node]
    if "all" in node:
        return [test for child in node["all"] for test in _path(child)]
    return _path(node["any"][0])


def _tests(rule: routing.Rule) -> list[dict[str, Any]]:
    return [*legacy(rule.when), *_path(rule.match)]


def _numeric(test: dict[str, Any]) -> bool:
    spec = routing.field_spec(test["field"])
    return (
        spec is not None
        and not isinstance(test["value"], (bool, list))
        and (spec.type in ("money", "number") or test["op"] in routing._ORDER)
        and routing._number(test["value"]) is not None
    )


def _step(field: str) -> Decimal:
    spec = routing.field_spec(field)
    return _CENT if spec is not None and spec.type == "money" else _ONE


def _put(facts: dict[str, Any], field: str, value: Any) -> None:
    if field.startswith(routing.CUSTOM):
        key = field[len(routing.CUSTOM) :]
        if value is None:
            facts["fields"].pop(key, None)
        else:
            facts["fields"][key] = str(value)
    elif field == routing.SAME_AMOUNT:
        # Not kept as a number: counted from what the recipient was paid before.
        paid = facts["amount"] = facts.get("amount") or _ONE
        facts[routing._AMOUNTS] = [paid] * max(0, int(value or 0))
    else:
        facts[field] = value


def _candidates(field: str, tests: list[dict[str, Any]]) -> list[Any]:
    """Values worth trying for a field so that every test on it holds."""
    spec = routing.field_spec(field)
    found: list[Any] = []
    for test in tests:
        value = test["value"]
        if _numeric(test):
            at, step = routing._number(value), _step(field)
            found += [at, at + step, at - step]
        elif isinstance(value, bool):
            found += [True, False] if spec and spec.type == "bool" else ["x", None]
        elif isinstance(value, list):
            found += [*value, "other"]
        else:
            found += [value, "other"]
    if spec and spec.choices:
        found += list(spec.choices)
    return found


def witness(rule: routing.Rule, now: datetime) -> dict[str, Any] | None:
    """A request the rule catches, or None when this simple search finds none."""
    facts = blank(now)
    tests = _tests(rule)
    # The amount first: a count of "payments of this same amount" is made from it.
    fields = sorted({t["field"] for t in tests}, key=lambda name: name != "amount")
    for field in fields:
        mine = [t for t in tests if t["field"] == field]
        for test in mine:
            if test["op"] == routing.SEEN_BEFORE and test["value"] is True:
                key = field[len(routing.CUSTOM) :]
                facts.setdefault("seen", {}).setdefault(key, set()).add(routing._same("x"))
        for value in _candidates(field, mine):
            _put(facts, field, value)
            if all(routing._holds(test, facts) for test in mine):
                break
    return facts if routing._matches(rule, facts) else None


def _copy(facts: dict[str, Any]) -> dict[str, Any]:
    return facts | {"fields": dict(facts["fields"])}


def boundaries(rule: routing.Rule, now: datetime) -> list[dict[str, Any]]:
    """A request the rule catches, then the same request with each number the rule names set
    just below it, on it and just above it."""
    base = witness(rule, now)
    if base is None:
        return []
    found: list[dict[str, Any]] = []
    for test in _tests(rule):
        if not _numeric(test):
            continue
        at, step = routing._number(test["value"]), _step(test["field"])
        spec = routing.field_spec(test["field"])
        low, high = spec.span if spec and spec.span else (0, None)
        for value in (at - step, at, at + step):
            if value < low or (high is not None and value > high):
                continue
            case = _copy(base)
            _put(case, test["field"], value)
            if case not in found:
                found.append(case)
    # A rule that names no number has one example: the request it catches.
    if base not in found:
        found.insert(0, base)
    return found[:MAX_EXAMPLES]


def decide(
    doc: routing.Routing, facts: dict[str, Any], base: str = "ALLOW"
) -> tuple[str, list[dict[str, Any]], routing.Rule | None]:
    """What the rules make of a request the limits answered `base`: the verdict, the route
    and the rule that decided.

    Read as kindly to the request as the rules allow: an exception is taken to apply. That
    is the reading under which a change that loosens anything shows.
    """
    if base == "DENY" or doc.observe_only:
        return base, [], None
    rule, _, _ = routing._walk(doc, facts, None)
    if rule is None:
        return base, [], None
    if rule.then == "review":
        return "REVIEW", [stage.model_dump() for stage in rule.route], rule
    return rule.then.upper(), [], rule


def _asks(route: list[dict[str, Any]]) -> dict[str, int]:
    asked: dict[str, int] = {}
    for stage in route:
        asked[stage["group"]] = asked.get(stage["group"], 0) + stage["approvals"]
    return asked


def held_less(after: tuple[str, list, Any], before: tuple[str, list, Any]) -> bool:
    """Whether a request is held less `after` than `before`: a lighter verdict, or the same
    stop with fewer people of some group."""
    if _RANK[after[0]] != _RANK[before[0]]:
        return _RANK[after[0]] < _RANK[before[0]]
    now, was = _asks(after[1]), _asks(before[1])
    return any(now.get(group, 0) < people for group, people in was.items())


def _tested(*docs: routing.Routing) -> set[str]:
    return {
        test["field"]
        for doc in docs
        for rule in doc.rules
        for test in [*legacy(rule.when), *routing._leaves(rule.match)]
    }


def shown(facts: dict[str, Any], fields: set[str]) -> dict[str, Any]:
    """The part of a made-up request worth showing: what the rules read, where it has it."""
    out: dict[str, Any] = {}
    for name in [*_ALWAYS, *sorted(fields - set(_ALWAYS))]:
        value = routing._read(name, facts)
        if value is not None:
            out[name] = routing._plain(value)
    return out


def _outcome(result: tuple[str, list, routing.Rule | None]) -> dict[str, Any]:
    verdict, route, rule = result
    return {"verdict": verdict, "route": route, "rule": rule.name if rule else None}


def examples(rule: routing.Rule, doc: routing.Routing, now: datetime) -> list[dict[str, Any]]:
    """The edges of a rule, tried on the rules as they would be with it deciding.

    `doc` holds the rule where it would sit. Each case says whether the rule's conditions
    hold for it and which rule answers for it; when another rule answers first, this one is
    hidden behind it for that request.
    """
    on = rule.model_copy(update={"enabled": True, "observe": False})
    after = doc.model_copy(update={"rules": [on if r.id == rule.id else r for r in doc.rules]})
    fields = {t["field"] for t in [*legacy(rule.when), *routing._leaves(rule.match)]}
    rows = []
    for facts in boundaries(on, now):
        result = decide(after, facts)
        rows.append(
            {
                "facts": shown(facts, fields),
                "matches": routing._matches(on, facts),
                "decided_by": result[2].name if result[2] else None,
                "mine": result[2] is not None and result[2].id == rule.id,
            }
            | _outcome(result)
        )
    return rows


def _reads(rule: routing.Rule) -> set[str]:
    return {t["field"] for t in [*legacy(rule.when), *routing._leaves(rule.match)]}


def _also(
    case: dict[str, Any], rule: routing.Rule, wanted: dict[str, Any], other: routing.Rule
) -> dict[str, Any]:
    """A case of `rule` with every field `rule` does not read set as in `wanted`, a request
    that `other` catches."""
    merged = _copy(case)
    for field in _reads(other) - _reads(rule):
        if field.startswith(routing.CUSTOM):
            _put(merged, field, wanted["fields"].get(field[len(routing.CUSTOM) :]))
        elif field == routing.SAME_AMOUNT:
            merged[routing._AMOUNTS] = [merged.get("amount") or _ONE] * len(
                wanted.get(routing._AMOUNTS) or []
            )
        else:
            merged[field] = wanted.get(field)
    if "seen" in wanted:
        merged["seen"] = {**wanted["seen"], **merged.get("seen", {})}
    return merged


def weaker(
    old: routing.Routing,
    new: routing.Routing,
    now: datetime,
    more: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """The cases held less under `new` than under `old`: the edges of every rule of either,
    then `more`, each tried as a request the limits let through and as one they stopped."""
    rules = list({r.id: r for r in [*old.rules, *new.rules] if r.enabled}.values())
    edges = {rule.id: boundaries(rule, now) for rule in rules}
    cases: list[dict[str, Any]] = []
    seen: set[str] = set()

    def add(case: dict[str, Any]) -> None:
        key = repr(sorted((name, repr(value)) for name, value in case.items()))
        if len(cases) < MAX_CASES and key not in seen:
            seen.add(key)
            cases.append(case)

    for rule in rules:
        for case in edges[rule.id]:
            add(case)
    # Two rules overlap on a request both catch. The edges of one say nothing about what
    # the other reads, so each is also tried with what it leaves open set as the other
    # needs it.
    for rule in rules:
        for other in rules:
            if other.id != rule.id and edges[other.id]:
                for case in edges[rule.id]:
                    add(_also(case, rule, edges[other.id][0], other))
    for case in more or []:
        add(case)
    fields = _tested(old, new)
    found = []
    for facts in cases:
        for base in ("ALLOW", "REVIEW"):
            before, after = decide(old, facts, base), decide(new, facts, base)
            if held_less(after, before):
                row = {"facts": shown(facts, fields), "base": base}
                found.append(row | {"before": _outcome(before), "after": _outcome(after)})
                break
    return {"tried": len(cases), "count": len(found), "weaker": found[:MAX_WEAKER]}
