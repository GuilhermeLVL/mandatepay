"""What a drafted rule has to pass before a person is shown it, and what a save may change.

None of this asks a model. A draft can only stop or refuse, never let through; it is made
to observe, whatever the model sent; and it becomes a rule that decides only through
`activate`, which takes a person.
"""

from typing import Any

from pydantic import ValidationError

from app import routing

ORIGIN = "assistant"


class Refused(ValueError):
    """Why a draft or a save is not accepted, in words for whoever asked."""


def _problem(exc: ValidationError) -> str:
    """The first thing wrong with a rule, without pydantic's framing."""
    said = exc.errors()[0]
    where = ".".join(str(part) for part in said["loc"])
    text = str(said["msg"]).removeprefix("Value error, ")
    return text if text.startswith("Rule '") or not where else f"{where}: {text}"


def draft(raw: Any, doc: routing.Routing) -> routing.Rule:
    """The rule a model's answer stands for, or `Refused`.

    Only its name, its conditions, its outcome and its route are read from the answer.
    Whether it is on, whether it observes, where it came from and who confirmed it are set
    here: a model does not get to say them.
    """
    if not isinstance(raw, dict):
        raise Refused("The answer holds no rule.")
    if raw.get("then") not in ("review", "deny"):
        raise Refused(
            "A drafted rule can only stop a request for a person ('review') or refuse it "
            "('deny'). Letting requests through alone is for a person to write."
        )
    if raw.get("when"):
        raise Refused("Write every condition in 'match', as tests, and leave 'when' out.")
    if not raw.get("match"):
        raise Refused(
            "A drafted rule needs at least one condition: one about every request is for a "
            "person to write."
        )
    try:
        rule = routing.Rule(
            name=raw.get("name"),
            then=raw["then"],
            route=raw.get("route") or [],
            match=raw["match"],
            observe=True,
            origin=ORIGIN,
        )
        # The group a step names has to exist and be large enough.
        routing.Routing(groups=doc.groups, rules=[rule])
    except ValidationError as exc:
        raise Refused(_problem(exc)) from exc
    except ValueError as exc:
        raise Refused(str(exc)) from exc
    return rule


def decides(rule: routing.Rule) -> bool:
    return rule.enabled and not rule.observe


def settle(old: routing.Routing, new: routing.Routing, *, by_key: bool) -> routing.Routing:
    """The document that will be saved in place of `old`, or `Refused`.

    - `confirmed` is the server's own word: it is carried over for a rule that is still the
      one a person turned on, and dropped from anything else that was sent.
    - A rule the assistant drafted stays the assistant's, and decides only while a person's
      confirmation of exactly that rule stands. It never lets a request through.
    - A key is a program. It may add or change a rule only as one that observes; turning a
      rule on takes a person.
    """
    before = {rule.id: rule for rule in old.rules}
    rules = []
    for rule in new.rules:
        was = before.get(rule.id)
        if was is not None and was.origin == ORIGIN:
            rule = rule.model_copy(update={"origin": ORIGIN})
        same = was is not None and routing.fingerprint(was) == routing.fingerprint(rule)
        kept = was.confirmed if same and was.confirmed else None
        if kept is not None and kept.hash != routing.fingerprint(rule):
            kept = None
        rule = rule.model_copy(update={"confirmed": kept})
        if rule.origin == ORIGIN and rule.then == "allow":
            raise Refused(
                f"Rule '{rule.name}' was drafted by the assistant, so it cannot let requests "
                "through alone. Write that rule yourself."
            )
        if decides(rule):
            if rule.origin == ORIGIN and rule.confirmed is None:
                raise Refused(
                    f"Rule '{rule.name}' was drafted by the assistant or changed since a "
                    "person turned it on. Save it only observing, then turn it on."
                )
            if by_key and not (same and decides(was)):
                raise Refused(
                    f"Rule '{rule.name}': a key adds or changes a rule only as one that "
                    "observes (observe: true). Turning it on takes a person."
                )
        rules.append(rule)
    return new.model_copy(update={"rules": rules})
