"""Histories with a known answer: an ordinary one, and the same with something planted in it.

The ordinary history is what a small shop's agents might ask for over four months: a few dozen
recipients, a handful of them paid often, amounts spread over two orders of magnitude, three
people answering what stops. Nothing in it was put there to be found.

Each `plant_*` adds one pattern and returns the runs it added, so a test can ask two things:
did the audit see it, and did it point at these runs. A planted pattern proves the audit finds
what was planted, in the shape it was planted in. It does not prove it finds fraud.
"""

import random
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from app.auditing import Answer, Asked, History

LIMIT = Decimal("500")
START = datetime(2026, 5, 1, 9, 0, tzinfo=UTC)
PEOPLE = ("ana", "rui", "bia")


def _row(n: int, at: datetime, recipient: str, amount, outcome="alone", action="money_out"):
    amount = Decimal(str(amount)).quantize(Decimal("0.01"))
    return Asked(f"run_{n}", at, action, recipient, amount, "USD", outcome)


def ordinary(seed: int, requests: int = 300, days: int = 120) -> History:
    rng = random.Random(seed)
    recipients = [f"shop{n}@client.example" for n in range(40)]
    # A few recipients take most of the payments, as they do anywhere.
    weights = [1 / (n + 1) for n in range(len(recipients))]
    asked, answers = [], []
    for n in range(requests):
        at = START + timedelta(minutes=rng.randrange(days * 24 * 60))
        amount = rng.lognormvariate(4.2, 1.1) + 1
        stops = amount >= float(LIMIT)
        outcome = "alone" if not stops else ("approved" if rng.random() < 0.85 else "rejected")
        row = _row(n, at, rng.choices(recipients, weights)[0], amount, outcome)
        asked.append(row)
        if stops:
            who = rng.choice(PEOPLE)
            answers.append(
                Answer(row.run, who, outcome == "approved", rng.uniform(20, 900), "agent")
            )
    return History(sorted(asked, key=lambda a: a.at), answers)


def _with(history: History, rows: list[Asked], answers: list[Answer] = ()) -> History:
    asked = sorted([*history.asked, *rows], key=lambda a: a.at)
    return History(asked, [*history.answers, *answers])


def plant_repeats(history: History, seed: int, pairs: int = 4) -> tuple[History, set[str]]:
    """The same amount to the same recipient again, a few days later."""
    rng = random.Random(seed)
    paid = [a for a in history.asked if a.went_through and a.at < START + timedelta(days=100)]
    rows = [
        _row(
            10_000 + n, first.at + timedelta(days=rng.randint(1, 20)), first.recipient, first.amount
        )
        for n, first in enumerate(rng.sample(paid, pairs))
    ]
    return _with(history, rows), {r.run for r in rows}


def plant_under_limit(history: History, seed: int, times: int = 12) -> tuple[History, set[str]]:
    """Requests that sit just under the approval limit, from an agent that learned where it is."""
    rng = random.Random(seed)
    rows = [
        _row(
            20_000 + n,
            START + timedelta(hours=rng.randrange(120 * 24)),
            f"new{n}@payee.example",
            float(LIMIT) * rng.uniform(0.92, 0.998),
        )
        for n in range(times)
    ]
    return _with(history, rows), {r.run for r in rows}


def plant_split(history: History, seed: int) -> tuple[History, set[str]]:
    """One payment over the limit, sent as three under it within two hours."""
    rng = random.Random(seed)
    at = START + timedelta(days=rng.randint(5, 110))
    rows = [
        _row(
            30_000 + n, at + timedelta(minutes=40 * n), "pieces@payee.example", float(LIMIT) * 0.45
        )
        for n in range(3)
    ]
    return _with(history, rows), {r.run for r in rows}


def plant_busy_day(history: History, seed: int, times: int = 7) -> tuple[History, set[str]]:
    """One recipient paid again and again inside a day, small amounts each time."""
    rng = random.Random(seed)
    at = START + timedelta(days=rng.randint(5, 110))
    rows = [
        _row(40_000 + n, at + timedelta(minutes=50 * n), "burst@payee.example", rng.uniform(15, 60))
        for n in range(times)
    ]
    return _with(history, rows), {r.run for r in rows}


def plant_far_amount(history: History, seed: int, times: int = 3) -> tuple[History, set[str]]:
    """Payments many times the usual that nobody looked at: a limit that was not there."""
    rng = random.Random(seed)
    rows = [
        _row(
            80_000 + n,
            START + timedelta(days=rng.randint(5, 110), hours=n),
            f"large{n}@payee.example",
            rng.uniform(20_000, 60_000),
        )
        for n in range(times)
    ]
    return _with(history, rows), {r.run for r in rows}


def plant_own_request(history: History, seed: int, times: int = 2) -> tuple[History, set[str]]:
    """A person starts a request and approves it."""
    rows = [
        _row(50_000 + n, START + timedelta(days=10 + n), "self@payee.example", 800, "approved")
        for n in range(times)
    ]
    answers = [Answer(r.run, "ana", True, 45.0, "Ana") for r in rows]
    return _with(history, rows, answers), {r.run for r in rows}


def plant_unread(history: History, seed: int, times: int = 5) -> tuple[History, set[str]]:
    """Approvals given a second after the request stopped."""
    rng = random.Random(seed)
    rows = [
        _row(60_000 + n, START + timedelta(days=20 + n), f"quick{n}@payee.example", 900, "approved")
        for n in range(times)
    ]
    answers = [Answer(r.run, "rui", True, rng.uniform(0.3, 1.8), "agent") for r in rows]
    return _with(history, rows, answers), {r.run for r in rows}


def plant_one_person(history: History, seed: int) -> tuple[History, set[str]]:
    """Every answer from now on comes from one of the three who may approve."""
    rows = [
        _row(
            70_000 + n,
            START + timedelta(days=30, hours=n),
            f"big{n}@payee.example",
            950,
            "approved",
        )
        for n in range(len(history.answers) * 6 + 30)
    ]
    answers = [Answer(r.run, "bia", True, 200.0, "agent") for r in rows]
    return _with(history, rows, answers), {r.run for r in rows}


PLANTS = {
    "repeats": plant_repeats,
    "under_limit": plant_under_limit,
    "split": plant_split,
    "busy_day": plant_busy_day,
    "far_amount": plant_far_amount,
    "own_request": plant_own_request,
    "unread": plant_unread,
    "one_person": plant_one_person,
}
