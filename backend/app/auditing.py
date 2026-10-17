"""Tests an auditor would run on the history, and the rule each finding proposes.

Every test is arithmetic on what the log already holds: no model reads anything, scores
anything or writes a number. A finding says what was counted, points at the requests it was
counted from, and may carry a rule in the language of `routing`. That rule is tried on the
whole history first, so whoever reads the finding sees what it would have stopped and how
much more work it would have made. Nothing here saves a rule: a person does, and it starts
out only observing.

A test that has too little to go on stays silent, and the list is capped: a page that always
finds something is a page nobody reads.
"""

from bisect import bisect_left, bisect_right
from collections.abc import Iterator
from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from decimal import Decimal
from math import ceil, exp, lgamma, log
from typing import Any

from app import dossier, routing
from app.schemas import AuditEvent
from tollsign_guard import Risk

# -- what the tests go by. Each number is a convention to start from, not a calibration. ------

# From this share of a limit up to the limit itself is "just under it".
NEAR = Decimal("0.9")
# Requests just under a limit before the clustering is worth a test at all.
MIN_UNDER = 5
# How unlikely the clustering must be, if amounts fell either side of the limit by chance.
UNLIKELY = 0.01
# The same amount to the same recipient inside this many days is a repeat.
REPEAT_DAYS = 30
# Payments in the history before "usual" means anything.
MIN_HISTORY = 20
# Earlier payments in a day before a recipient stands out, however quiet the history.
MIN_BUSY = 3
# How unlikely a day that busy must be for that recipient, going by how often they are paid.
# Every payment is looked at, so the bar is high: at 1 in 10,000 a history of 300 payments
# raises this by chance about three times in a hundred.
BUSY_UNLIKELY = 1e-4
# Pieces of one payment are sent together: inside this long.
SPLIT_WINDOW = timedelta(hours=2)
# How unlikely that many payments so close together must be for that recipient.
SPLIT_UNLIKELY = 0.01
# A payment split in more pieces than this is not caught by the rule the finding proposes.
PIECES = 4
# How far from the middle, in robust deviations of the logarithm, an amount stands out.
FAR = 3.5
# The natural logarithm of the largest amount the test for far amounts will reason about.
MAX_LOG = 230.0
# An approval given in fewer seconds than this was not read.
FAST_SECONDS = 3.0
MIN_FAST = 3
# Answers before one person's share of them says anything, and the share that does.
MIN_ANSWERS = 10
ONE_PERSON = 0.8
# The longest window a rule can count over, in days.
LOOK_BACK = 30
# No more findings than this are shown, the weightiest first.
MAX_FINDINGS = 6
# Requests a finding points at. The count it gives is of all of them.
MAX_RUNS = 20

# Who answers when nobody does. They are not people.
_NOT_PEOPLE = ("", "timeout", "policy")

TESTS: list[dict[str, str]] = [
    {
        "id": "repeats",
        "name": "The same payment twice",
        "asks": "Was the same amount paid to the same recipient more than once in 30 days?",
        "how": "Every payment that went through is matched with earlier ones on recipient, "
        "amount and currency. A match inside 30 days is a repeat.",
        "source": "Nigrini, Forensic Analytics (Wiley, 2011; 2nd ed. 2020): the "
        "same-same-same test for duplicate payments.",
        "needs": "At least one repeat.",
        "not_for": "A shop whose prices are fixed repeats amounts all day. There the rule "
        "this proposes would stop routine payments: read what it would have stopped first.",
    },
    {
        "id": "under_limit",
        "name": "Amounts just under a limit",
        "asks": "Do requests cluster just under a limit, with almost none just over it?",
        "how": "For each limit L of the rules: requests asked for in [0.9 L, L) against those "
        "in [L, 1.1 L). If amounts fell either side by chance the two would be alike; the "
        "one-sided binomial probability of a split this lopsided has to be 1% or less.",
        "source": "The pattern is what 31 CFR 1010.100(xx) calls structuring: keeping amounts "
        "under a threshold to avoid what the threshold triggers. The test statistic is this "
        "project's own; no standard one exists.",
        "needs": f"At least {MIN_UNDER} requests just under the limit.",
        "not_for": "A limit that is also a common price. Requests refused or still waiting "
        "are counted too: it is what was asked for that shows the intent.",
    },
    {
        "id": "split",
        "name": "One payment in pieces",
        "asks": "Did one recipient get several payments at once, each under a limit, that "
        "together pass it?",
        "how": "For each recipient and each limit L: payments asked for inside 2 hours, each "
        "below L, whose sum reaches L. Going by how often that recipient is paid, that many "
        "payments so close together must have a Poisson probability of 1% or less.",
        "source": "Split purchases are a standard accounts-payable control test, and the "
        "structuring definition of 31 CFR 1010.100(xx) describes the same act. The 2 hours "
        "and the proposed rule are this project's choices.",
        "needs": "At least one such occasion.",
        "not_for": "A recipient paid many times a day as a matter of course: there the test "
        "stays silent, split or not. The rule it proposes counts by the day, so it is wider "
        "than the test.",
    },
    {
        "id": "busy_day",
        "name": "A recipient paid far more often than usual",
        "asks": "Was a recipient paid more times in 24 hours than their own history makes "
        "plausible?",
        "how": "For each payment, the earlier payments to the same recipient in the 24 hours "
        "before it. With r that recipient's payments per day over the whole history, the "
        "Poisson probability of that many or more in a day has to be 1 in 10,000 or less, "
        "and the count at least 3.",
        "source": "Velocity counters as used in payment-fraud rules (for example Stripe "
        "Radar's per-customer hourly and daily counts). Judging the count against the "
        "recipient's own rate with a Poisson tail is this project's choice.",
        "needs": f"At least {MIN_HISTORY} payments that went through.",
        "not_for": "Payments that come in batches by design, such as a weekly payroll run.",
    },
    {
        "id": "far_amount",
        "name": "An amount far above the usual",
        "asks": "Did a payment go through with nobody looking for far more than is usual for "
        "that kind of action?",
        "how": "Per kind of action, on the logarithm of the amounts that went through: the "
        "modified z-score, 0.6745 x (x - median) / MAD. An amount stands out above 3.5, and "
        "only when it went through with nobody looking.",
        "source": "Iglewicz and Hoaglin, How to Detect and Handle Outliers (1993), as given in "
        "the NIST/SEMATECH e-Handbook of Statistical Methods, section 1.3.5.17. Working on "
        "the logarithm is this project's choice, because amounts are skewed.",
        "needs": f"At least {MIN_HISTORY} payments of that kind that went through, not all "
        "of the same amount.",
        "not_for": "A business whose amounts have two natural sizes, such as small refunds and "
        "large supplier payments under one kind of action: the large ones would all stand out.",
    },
    {
        "id": "approvals",
        "name": "How approvals are given",
        "asks": "Did someone approve their own request, approve without time to read, or "
        "give nearly every answer?",
        "how": "Who started a request against who approved it; the seconds between a request "
        f"stopping and its approval (under {FAST_SECONDS:g} is unread); one person's share "
        f"of all answers (from {ONE_PERSON:.0%}, once there are {MIN_ANSWERS}).",
        "source": "Segregation of duties, as in the COSO framework, and the override and "
        "lack-of-control weaknesses in the ACFE Report to the Nations (2024). The thresholds "
        "are this project's; none is standard.",
        "needs": "Answers given by people. With sign-in off, names are whatever was typed.",
        "not_for": "A business run by one person: there is nobody else to approve.",
    },
]


@dataclass(frozen=True)
class Asked:
    """One thing an agent asked to do that carried an amount, whatever became of it."""

    run: str
    at: datetime
    # "payment" for a purchase, otherwise the class of the action.
    action: str
    recipient: str | None
    amount: Decimal
    currency: str | None
    # alone, approved, rejected, blocked or open.
    outcome: str

    @property
    def money(self) -> bool:
        return self.action in ("payment", Risk.MONEY_OUT)

    @property
    def went_through(self) -> bool:
        return self.outcome in ("alone", "approved")


@dataclass(frozen=True)
class Answer:
    """One answer a person gave to a request that was waiting."""

    run: str
    approver: str
    approved: bool
    # From the moment the request stopped. None when the log does not say when that was.
    seconds: float | None
    # Who started the request, when the log says.
    asked_by: str | None


@dataclass(frozen=True)
class History:
    asked: list[Asked]
    answers: list[Answer]


# -- reading the log --------------------------------------------------------------------------


def _people(approver: Any) -> list[str]:
    names = [n.strip() for n in str(approver or "").split(",")]
    return [n for n in names if n not in _NOT_PEOPLE and not n.startswith("rule:")]


def _money(value: Any) -> Decimal | None:
    """An amount from the log, or None when it is not a number anything can be compared with.

    The log holds what callers sent. "NaN" and "Infinity" are numbers to a decimal and break
    every comparison made with them, so they are left out here, once, for every test.
    """
    amount = routing._amount(value)
    return amount if amount is not None and amount.is_finite() else None


def collect(events: list[AuditEvent]) -> History:
    """Everything asked for and everything answered, as the log tells it."""
    started: dict[str | None, dict[str, Any]] = {}
    finished: dict[str | None, str] = {}
    paid: dict[str | None, str] = {}
    decided: dict[str | None, bool] = {}
    stopped: dict[str | None, datetime] = {}
    purchases: dict[str | None, tuple[datetime, dict[str, Any]]] = {}
    requests: dict[str | None, tuple[datetime, dict[str, Any]]] = {}
    answers: list[Answer] = []
    for event in events:
        body, run = event.payload, event.run_id
        if event.type == "run_started":
            started[run] = body
        elif event.type == "run_finished":
            finished[run] = str(body.get("status"))
        elif event.type == "spend_intent":
            purchases[run] = (event.ts, body)
        elif event.type == "request_decided":
            requests[run] = (event.ts, body)
        elif event.type == "payment_executed":
            paid[run] = str(body.get("authorized_by") or "")
        elif event.type == "approval_requested":
            stopped[run] = event.ts
        elif event.type in ("human_decision", "tool_call_reviewed", "request_reviewed"):
            approved = bool(body.get("approved"))
            people = _people(body.get("approver"))
            if people:
                decided[run] = approved
            waited = (event.ts - stopped[run]).total_seconds() if run in stopped else None
            asked_by = (started.get(run) or {}).get("started_by")
            answers += [Answer(str(run), who, approved, waited, asked_by) for who in people]

    def ended(run: str | None, alone: bool) -> str:
        if run in decided:
            return "approved" if decided[run] else "rejected"
        if alone:
            return "alone"
        return "blocked" if finished.get(run) in ("denied", "failed") else "open"

    asked: list[Asked] = []
    for run, (at, intent) in purchases.items():
        amount = _money(intent.get("amount"))
        if amount is not None:
            outcome = ended(run, run in paid)
            asked.append(
                Asked(
                    str(run),
                    at,
                    "payment",
                    intent.get("payee"),
                    amount,
                    intent.get("currency"),
                    # A payment that was approved and then failed never went through.
                    outcome if run in paid or outcome != "approved" else "blocked",
                )
            )
    for run, (at, sent) in requests.items():
        amount = _money(sent.get("amount"))
        if amount is not None:
            alone = sent.get("verdict") == "ALLOW" and finished.get(run) == "completed"
            asked.append(
                Asked(
                    str(run),
                    at,
                    str(sent.get("action")),
                    sent.get("recipient"),
                    amount,
                    sent.get("currency"),
                    ended(run, alone),
                )
            )
    for call in dossier._past_calls(events, ""):
        amount = _money(call["amount"])
        if amount is not None:
            outcome = {"allowed": "alone"}.get(call["outcome"], call["outcome"])
            asked.append(
                Asked(
                    str(call["run_id"]),
                    datetime.fromisoformat(call["at"]),
                    str(call["risk"]),
                    call["subject"],
                    amount,
                    call["currency"],
                    outcome,
                )
            )
    # One clock for every row: some entries carry a time zone and some do not.
    asked = [replace(a, at=routing._when(a.at)) for a in asked]
    return History(sorted(asked, key=lambda a: a.at), answers)


def limits_of(doc: routing.Routing, *more: Any) -> list[Decimal]:
    """Every amount the rules draw a line at: those of the conditional rules, then `more`."""
    found: list[Any] = [*more]
    for rule in doc.rules:
        found += [rule.when.amount_min, rule.when.amount_max]
        found += [
            leaf["value"]
            for leaf in routing._leaves(rule.match)
            if leaf["field"] == "amount" and leaf["op"] in ("gt", "gte", "lt", "lte")
        ]
    amounts = {routing._amount(value) for value in found if value is not None}
    return sorted(a for a in amounts if a is not None and a > 0)


# -- the tests --------------------------------------------------------------------------------


@dataclass(frozen=True)
class _Parties:
    """The rows of each recipient in order of time, with the times apart to search in."""

    rows: dict[str, list[Asked]]
    times: dict[str, list[datetime]]


def _by_party(rows: list[Asked]) -> _Parties:
    parties: dict[str, list[Asked]] = {}
    for row in rows:
        if row.recipient:
            parties.setdefault(routing._same(row.recipient), []).append(row)
    return _Parties(parties, {key: [r.at for r in same] for key, same in parties.items()})


def _before(row: Asked, parties: _Parties, window: timedelta) -> list[Asked]:
    """Rows to the same recipient in the `window` before `row`.

    Found by position, so a recipient with thousands of payments costs no more to look up
    than one with ten: whoever can send requests cannot make this page slow by sending many.
    """
    if not row.recipient:
        return []
    key = routing._same(row.recipient)
    times = parties.times.get(key, [])
    start, end = bisect_left(times, row.at - window), bisect_left(times, row.at)
    return [r for r in parties.rows[key][start:end] if r.run != row.run]


def _finding(test: str, kind: str, text: str, rows: list[Any], **more: Any) -> dict[str, Any]:
    runs = list(dict.fromkeys(r.run for r in rows))
    return {
        "id": kind,
        "test": test,
        "text": text,
        "count": len(runs),
        "runs": runs[-MAX_RUNS:],
        "rule": None,
    } | more


def _repeats(history: History) -> list[dict[str, Any]]:
    paid = [a for a in history.asked if a.money and a.went_through]
    parties = _by_party(paid)
    again = [
        a
        for a in paid
        if any(
            e.amount == a.amount and e.currency == a.currency
            for e in _before(a, parties, timedelta(days=REPEAT_DAYS))
        )
    ]
    if not again:
        return []
    rule = {
        "name": f"Same amount to the same recipient within {REPEAT_DAYS} days",
        "then": "review",
        "match": {"all": [{"field": routing.SAME_AMOUNT, "op": "gte", "value": 1}]},
    }
    text = (
        f"{len(again)} of {len(paid)} payments repeated an earlier one: the same amount to the "
        f"same recipient within {REPEAT_DAYS} days."
    )
    return [_finding("repeats", "repeats", text, again, rule=rule, of=len(paid))]


def _tail(successes: int, trials: int) -> float:
    """The chance of at least `successes` heads in `trials` tosses of a fair coin.

    Summed from logarithms: the counts themselves grow past what a float holds long before
    a history is large.
    """
    log_half = -trials * log(2)
    choose = (
        lgamma(trials + 1) - lgamma(k + 1) - lgamma(trials - k + 1)
        for k in range(successes, trials + 1)
    )
    return min(1.0, sum(exp(c + log_half) for c in choose))


def _under_limit(history: History, limits: list[Decimal]) -> list[dict[str, Any]]:
    found = []
    for limit in limits:
        under = [a for a in history.asked if limit * NEAR <= a.amount < limit]
        over = [a for a in history.asked if limit <= a.amount < limit * (2 - NEAR)]
        if len(under) < MIN_UNDER:
            continue
        chance = _tail(len(under), len(under) + len(over))
        if chance > UNLIKELY:
            continue
        rule = {
            "name": f"Amounts just under {limit}",
            "then": "review",
            "match": {
                "all": [
                    {"field": "amount", "op": "gte", "value": str(limit * NEAR)},
                    {"field": "amount", "op": "lt", "value": str(limit)},
                ]
            },
        }
        text = (
            f"{len(under)} requests asked for an amount just under your limit of {limit}, and "
            f"{len(over)} for one just over it."
        )
        more = {"limit": str(limit), "over": len(over), "chance": chance}
        found.append(
            _finding("under_limit", f"under_limit:{limit}", text, under, rule=rule, **more)
        )
    return found


def _split(history: History, limits: list[Decimal]) -> list[dict[str, Any]]:
    money = [a for a in history.asked if a.money and a.recipient]
    parties = _by_party(money)
    days = _days(money)
    window = SPLIT_WINDOW / timedelta(days=1)
    found = []
    for limit in limits:
        pieces: list[Asked] = []
        for row in money:
            if row.amount >= limit:
                continue
            together = [r for r in _before(row, parties, SPLIT_WINDOW) if r.amount < limit]
            if not together or sum((r.amount for r in together), row.amount) < limit:
                continue
            # Someone paid several times a day gets two payments close together by chance.
            rate = _usual(row, parties, days, SPLIT_WINDOW) * window
            if _at_least(len(together), rate) <= SPLIT_UNLIKELY:
                pieces += [*together, row]
        if not pieces:
            continue
        people = {routing._same(r.recipient) for r in pieces}
        # The rule language counts by the day, so the rule is wider than the test: a second
        # payment in 24 hours that is a quarter of the limit or more. Its cost is shown.
        rule = {
            "name": f"A second sizeable payment to the same recipient within 24 hours ({limit})",
            "then": "review",
            "match": {
                "all": [
                    {"field": "recipient.count_24h", "op": "gte", "value": 1},
                    {"field": "amount", "op": "gte", "value": str(limit / PIECES)},
                ]
            },
        }
        hours = SPLIT_WINDOW.total_seconds() / 3600
        text = (
            f"{len(people)} recipient(s) got several payments inside {hours:g} hours, each under "
            f"your limit of {limit}, that together reach it."
        )
        more = {"limit": str(limit), "recipients": len(people), "hours": hours}
        found.append(_finding("split", f"split:{limit}", text, pieces, rule=rule, **more))
    # One finding is enough to raise the question: the one about the highest limit, which is
    # the one most worth getting around.
    return found[-1:]


def _days(rows: list[Asked]) -> int:
    return max(1, (rows[-1].at - rows[0].at).days) if rows else 1


def _usual(row: Asked, parties: _Parties, days: int, window: timedelta) -> float:
    """How many payments a day this recipient gets, away from the moment being judged.

    Payments within `window` of this one, before or after, are left out: counted in, a burst
    would raise the rate it is held against, and its later payments would hide its earlier
    ones.
    """
    times = parties.times.get(routing._same(row.recipient), [])
    near = bisect_right(times, row.at + window) - bisect_left(times, row.at - window)
    return max(0, len(times) - near) / days


def _at_least(count: int, rate: float) -> float:
    """The chance of `count` or more events in a span that usually sees `rate` (Poisson).

    Each term comes from the one before it, so no power or factorial is ever formed: a
    recipient paid hundreds of times in a day is a finding, not an error.
    """
    term = below = 0.0
    for k in range(count):
        term = exp(-rate) if k == 0 else term * rate / k
        below += term
    return min(1.0, max(0.0, 1.0 - below))


def _busy_day(history: History) -> list[dict[str, Any]]:
    paid = [a for a in history.asked if a.money and a.went_through and a.recipient]
    if len(paid) < MIN_HISTORY:
        return []
    parties = _by_party(paid)
    days = _days(paid)
    busy: list[Asked] = []
    least = None
    for row in paid:
        earlier = _before(row, parties, timedelta(days=1))
        # A recipient paid often has busy days by chance. This asks whether the day is busy
        # for this recipient, going by how often they are paid over the whole history.
        rate = _usual(row, parties, days, timedelta(days=1))
        if len(earlier) >= MIN_BUSY and _at_least(len(earlier), rate) <= BUSY_UNLIKELY:
            busy += [*earlier, row]
            least = len(earlier) if least is None else min(least, len(earlier))
    if not busy:
        return []
    rule = {
        "name": f"More than {least} payments to one recipient in 24 hours",
        "then": "review",
        "match": {"all": [{"field": "recipient.count_24h", "op": "gte", "value": least}]},
    }
    recipients = {routing._same(r.recipient) for r in busy}
    text = (
        f"{len(recipients)} recipient(s) were paid {least + 1} or more times inside 24 hours, "
        "far more often than they usually are."
    )
    more = {"recipients": len(recipients), "line": least}
    return [_finding("busy_day", "busy_day", text, busy, rule=rule, **more)]


def _middle(values: list[float]) -> float:
    ordered = sorted(values)
    half = len(ordered) // 2
    return ordered[half] if len(ordered) % 2 else (ordered[half - 1] + ordered[half]) / 2


def _far_amount(history: History) -> list[dict[str, Any]]:
    found = []
    for action in sorted({a.action for a in history.asked if a.money}):
        paid = [a for a in history.asked if a.action == action and a.went_through and a.amount > 0]
        if len(paid) < MIN_HISTORY:
            continue
        # Amounts differ by multiples, not by sums: ten times the usual is what stands out,
        # so they are compared on a logarithmic scale.
        # An amount with hundreds of digits is still a number here: its logarithm is taken
        # from the decimal itself, which no size overflows.
        logs = [float(a.amount.ln()) for a in paid]
        middle = _middle(logs)
        spread = _middle([abs(x - middle) for x in logs])
        if not spread:
            continue  # more than half the amounts are the same: there is no "usual range"
        height = middle + FAR * spread / 0.6745
        if height > MAX_LOG:
            # Amounts spread over hundreds of orders of magnitude: there is no usual range
            # to stand out from, and no float to hold where it would end.
            continue
        fence = Decimal(ceil(exp(height)))
        # Only what nobody looked at: a large amount a person approved was looked at.
        far = [a for a in paid if a.outcome == "alone" and a.amount > fence]
        if not far:
            continue
        rule = {
            "name": f"Amounts far above the usual ({action})",
            "then": "review",
            "match": {
                "all": [
                    {"field": "action", "op": "is", "value": action},
                    {"field": "amount", "op": "gt", "value": str(fence)},
                ]
            },
        }
        usual = Decimal(str(round(exp(middle), 2)))
        text = (
            f"{len(far)} payment(s) went through with nobody looking for more than {fence}, far "
            f"above what is usual for this kind of action (the middle amount is {usual})."
        )
        more = {"limit": str(fence), "usual": str(usual), "action": action}
        found.append(_finding("far_amount", f"far_amount:{action}", text, far, rule=rule, **more))
    return found


def _approvals(history: History) -> list[dict[str, Any]]:
    found = []
    yes = [a for a in history.answers if a.approved]
    own = [a for a in yes if a.asked_by and a.asked_by.strip().lower() == a.approver.lower()]
    if own:
        text = f"{len(own)} request(s) were approved by the person who started them."
        found.append(_finding("approvals", "own_request", text, own))
    fast = [a for a in yes if a.seconds is not None and a.seconds < FAST_SECONDS]
    if len(fast) >= MIN_FAST:
        text = (
            f"{len(fast)} approvals were given less than {FAST_SECONDS:g} seconds after the "
            "request stopped: too fast to have been read."
        )
        found.append(_finding("approvals", "unread", text, fast, seconds=FAST_SECONDS))
    people = {a.approver for a in history.answers}
    if len(history.answers) >= MIN_ANSWERS and len(people) > 1:
        most = max(people, key=lambda p: sum(a.approver == p for a in history.answers))
        theirs = [a for a in history.answers if a.approver == most]
        share = len(theirs) / len(history.answers)
        if share >= ONE_PERSON:
            text = (
                f"{most} gave {len(theirs)} of {len(history.answers)} answers. The others "
                "who may approve almost never do."
            )
            more = {"person": most, "of": len(history.answers), "share": share}
            found.append(_finding("approvals", "one_person", text, theirs, **more))
    return found


# -- what a proposed rule would have done -----------------------------------------------------


def replay(history: History) -> Iterator[tuple[Asked, dict[str, Any]]]:
    """Every request of the history as the tests of a rule would have read it then: with
    only what came before it."""
    # What a recipient was paid, in order of time: what came before a request is a slice of it.
    paid: dict[str, list[dict[str, Any]]] = {}
    for a in history.asked:
        if a.money and a.went_through and a.recipient:
            row = {"run": a.run, "money": True, "recipient": a.recipient, "amount": a.amount}
            paid.setdefault(routing._same(a.recipient), []).append(row | {"at": a.at})
    times = {party: [p["at"] for p in rows] for party, rows in paid.items()}
    for row in history.asked:
        party = routing._same(row.recipient) if row.recipient else ""
        when = times.get(party, [])
        upto = bisect_left(when, row.at)
        # No test looks further back than this, so no more than this is read for a request.
        since = bisect_left(when, row.at - timedelta(days=LOOK_BACK))
        earlier = [p for p in paid.get(party, [])[since:upto] if p["run"] != row.run]
        known = {"action": row.action, "amount": row.amount, "currency": row.currency}
        facts = routing._facts(row.at, {}, recipient=row.recipient, **known)
        if row.recipient:
            facts |= routing._recipient_history(earlier, row.recipient, row.at)
            # Whether they were ever paid is about the whole history, not the last month of it.
            facts["recipient.first_time"] = upto == 0
        yield row, facts


def backtest(rule: dict[str, Any], history: History) -> dict[str, Any]:
    """Try a rule on every request of the history, each with only what came before it.

    `alone` is what it would have sent to a person and nobody saw: the work it adds.
    `rejected` is what a person refused anyway: where it agrees with them. Neither is proof
    the rule is right. A person's answer is a judgement, not a label.
    """
    judged = routing.Rule(**rule)
    # A proposed rule is a tree of tests and nothing else, so the tree is what is tried.
    hit = [row for row, facts in replay(history) if routing._tree_holds(judged.match, facts)]
    days = (history.asked[-1].at - history.asked[0].at).days if history.asked else 0
    weeks = max(1.0, days / 7)
    alone = [r for r in hit if r.outcome == "alone"]
    return {
        "matched": len(hit),
        "of": len(history.asked),
        "alone": len(alone),
        "approved": sum(r.outcome == "approved" for r in hit),
        "rejected": sum(r.outcome == "rejected" for r in hit),
        "more_a_week": round(len(alone) / weeks, 1),
        "days": days,
    }


def _already(rule: dict[str, Any], doc: routing.Routing | None) -> bool:
    """Whether the rules already hold one with this very condition."""
    return doc is not None and any(r.match == rule["match"] for r in doc.rules)


def findings(
    history: History, limits: list[Decimal], doc: routing.Routing | None = None
) -> list[dict[str, Any]]:
    """What the tests found, the weightiest first, each with its rule tried on the history."""
    found = [
        *_repeats(history),
        *_under_limit(history, limits),
        *_split(history, limits),
        *_busy_day(history),
        *_far_amount(history),
        *_approvals(history),
    ]
    for finding in found:
        rule = finding["rule"]
        if rule is not None:
            finding["backtest"] = backtest(rule, history)
            finding["already"] = _already(rule, doc)
    # The weightiest of each kind first, then the rest: many findings of one kind, which
    # anyone who can send requests could bring about, cannot push another kind off the page.
    found.sort(key=lambda f: -f["count"])
    kinds = list(dict.fromkeys(f["id"].split(":")[0] for f in found))
    first = [next(f for f in found if f["id"].split(":")[0] == kind) for kind in kinds]
    rest = [f for f in found if f not in first]
    return (first + rest)[:MAX_FINDINGS]
