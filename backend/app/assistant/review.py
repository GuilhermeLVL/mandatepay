"""What a person is shown about a rule before it decides anything.

All of it is worked out from the rule and the history. No model is asked.
"""

from datetime import datetime
from typing import Any

from app import auditing, routing
from app.assistant import cases, words


def review(
    rule: routing.Rule, doc: routing.Routing, history: auditing.History, now: datetime
) -> dict[str, Any]:
    """The rule in a sentence, its edges tried, what it would have done to the history, the
    rules that hide it, and the requests that would be held less with it deciding.

    A rule that is not in `doc` yet is tried where a new one goes: last.
    """
    known = any(r.id == rule.id for r in doc.rules)
    rules = [rule if r.id == rule.id else r for r in doc.rules] if known else [*doc.rules, rule]
    at = next(i for i, r in enumerate(rules) if r.id == rule.id)

    def placed(state: dict[str, bool]) -> routing.Routing:
        mine = rule.model_copy(update=state)
        return doc.model_copy(update={"rules": [mine if r.id == rule.id else r for r in rules]})

    watching = placed({"enabled": True, "observe": True})
    deciding = placed({"enabled": True, "observe": False})
    rows = cases.examples(rule, deciding, now)
    past = [cases.blank(now) | facts for _, facts in auditing.replay(history)]
    # The fixed conditions of older rules are not part of what `backtest` tries.
    tried = None
    if rule.match and not words.legacy(rule.when):
        tried = auditing.backtest(rule.model_dump(), history)
    return {
        "hash": routing.fingerprint(rule),
        "sentence": words.sentence(rule),
        "examples": rows,
        # Rules that answer first for a request this one's conditions hold for.
        "hidden_by": sorted(
            {r["decided_by"] for r in rows if r["matches"] and not r["mine"] and r["decided_by"]}
        ),
        "backtest": tried,
        "position": at + 1,
        "of": len(rules),
    } | cases.weaker(watching, deciding, now, past)
