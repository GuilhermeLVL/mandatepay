"""Fields a rule reads from earlier requests: what the same recipient was sent before, and
whether a custom field already carried the same value in another run."""

import time
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app import routing
from app.config import Settings
from app.main import create_app
from app.schemas import AuditEvent

NOW = datetime(2026, 10, 7, 12, 0, tzinfo=UTC)
# The payee registered for DataFeed, so one history serves both agents.
PAYEE = "billing@datafeed.example"
HISTORY = [
    "recipient.first_time",
    "recipient.count_24h",
    "recipient.count_7d",
    "recipient.count_30d",
    "recipient.sum_7d",
    "recipient.sum_30d",
]
# The two built-in agents, and one the owner registered.
AGENTS = ["support", "buyer", "payables"]


def cond(field, op, value):
    return {"field": field, "op": op, "value": value}


def ago(**delta):
    return NOW - timedelta(**delta)


def entry(type_, payload, run_id, at):
    return AuditEvent(
        seq=0, run_id=run_id, type=type_, ts=at, payload=payload, prev_hash="", hash=""
    )


def call(run_id, to, amount, at, verdict="ALLOW", answer=None, blocked=False, **more):
    """The log of one support call of another run, as the guard writes it."""
    facts = {"amount": amount, "currency": more.get("currency", "USD"), "recipients": [to]}
    body = {
        "id": f"call_{run_id}",
        "tool": more.get("tool", "accept_dispute_claim"),
        "risk": more.get("risk", "money_out"),
        "facts": facts,
        "decision": {"verdict": verdict, "reasons": []},
    }
    rows = [entry("tool_call_decided", body, run_id, at)]
    if answer is not None:
        approved = answer != "no"
        reviewed = {"id": body["id"], "approved": approved, "approver": answer, "note": ""}
        rows.append(entry("tool_call_reviewed", reviewed, run_id, at))
    if blocked:
        rows.append(entry("tool_call_blocked", {"id": body["id"], "status": "denied"}, run_id, at))
    return rows


def paid(run_id, amount, at, payee=PAYEE, currency="USD"):
    """The log entry of one executed payment of another run."""
    receipt = {"payee": payee, "amount": amount, "currency": currency, "run_id": run_id}
    return [entry("payment_executed", receipt, run_id, at)]


def asked(run_id, to, amount, at, action="money_out", status="completed", currency="USD"):
    """The log of one request of a registered agent of another run, and how it ended."""
    sent = {"action": action, "amount": amount, "currency": currency, "recipient": to}
    rows = [entry("request_decided", sent | {"verdict": "ALLOW", "reasons": []}, run_id, at)]
    if status:
        rows.append(entry("run_finished", {"status": status, "reason": None}, run_id, at))
    return rows


def stored(run_id, fields, status="completed", at=None):
    """A row of the run table."""
    return {
        "id": run_id,
        "status": status,
        "created_at": (at or ago(days=1)).isoformat(),
        "fields": fields,
    }


def assess(agent, match, events=(), runs=(), fields=None, to=PAYEE, currency="USD", **rule):
    """What one refusing rule makes of a 60.00 request by `agent`, and what its tests read."""
    spec = {"name": "Under test", "then": "deny", "match": match} | rule
    doc = routing.Routing(rules=[routing.Rule(**spec)])
    trace = []
    events, runs = list(events), list(runs)
    if agent == "support":
        facts = {"amount": "60.00", "currency": currency, "verified": True}
        facts["recipients"] = [to] if to else []
        made = {"facts": facts, "risk": "money_out"}
        made["decision"] = {"verdict": "REVIEW", "reasons": []}
        run = {"run_id": "run_now", "task": "", "fields": fields or {}}
        outcome = routing.assess(made, run, events, doc, NOW, trace, runs=lambda: runs)
    elif agent == "payables":
        sent = {"agent": agent, "action": "money_out", "amount": "60.00", "currency": currency}
        sent |= {"recipient": to, "message": "", "fields": fields or {}}
        outcome = routing.assess_request(
            sent,
            {"verdict": "REVIEW", "reasons": []},
            doc,
            NOW,
            trace,
            run_id="run_now",
            events=lambda: events,
            runs=lambda: runs,
        )
    else:
        intent = {"amount": "60.00", "currency": currency, "justification": ""}
        intent["merchant_id"] = "datafeed" if to == PAYEE else "nobody"
        outcome = routing.assess_payment(
            intent,
            {"verdict": "ALLOW", "rules": []},
            doc,
            fields,
            NOW,
            trace,
            run_id="run_now",
            events=lambda: events,
            runs=lambda: runs,
        )
    return outcome["verdict"] == "DENY", {t["field"]: t["actual"] for t in trace[0]["tests"]}


def read(agent, events=(), **more):
    """The value each history field has for a request by `agent`."""
    tests = [cond("recipient", "exists", True), cond("recipient.first_time", "is", True)]
    tests += [cond(name, "gte", 0) for name in HISTORY[1:]]
    return assess(agent, {"any": tests}, events, **more)[1]


# -- what the same recipient was sent before ---------------------------------------------------


@pytest.mark.parametrize("agent", AGENTS)
def test_a_recipient_nobody_sent_anything_to_is_new_and_counts_nothing(agent):
    seen = read(agent)
    assert seen["recipient.first_time"] is True
    assert [seen[name] for name in HISTORY[1:4]] == [0, 0, 0]
    assert [Decimal(seen[name]) for name in HISTORY[4:]] == [0, 0]
    # Somebody else's history is not this recipient's.
    other = [
        *call("r1", "someone@else.example", "40.00", ago(hours=1)),
        *paid("r2", "9.00", ago(hours=1), payee="payments@cloudhost.example"),
    ]
    assert read(agent, other) == seen


@pytest.mark.parametrize("agent", AGENTS)
def test_each_history_field_counts_what_both_agents_sent_the_recipient(agent):
    events = [
        *call("r1", PAYEE, "40.00", ago(days=2)),
        *paid("r2", "25.00", ago(days=10)),
        *call("r3", PAYEE, "5.00", ago(hours=3), verdict="REVIEW", answer="ana"),
        *paid("r4", "100.00", ago(days=31)),
        *asked("r5", PAYEE, "7.00", ago(days=5)),
    ]
    seen = read(agent, events)
    assert seen["recipient.first_time"] is False
    assert seen["recipient.count_24h"] == 1
    assert seen["recipient.count_7d"] == 3
    assert seen["recipient.count_30d"] == 4
    assert Decimal(seen["recipient.sum_7d"]) == Decimal("52.00")
    assert Decimal(seen["recipient.sum_30d"]) == Decimal("77.00")


@pytest.mark.parametrize("agent", AGENTS)
@pytest.mark.parametrize(
    ("field", "days"),
    [("recipient.count_24h", 1), ("recipient.count_7d", 7), ("recipient.count_30d", 30)],
)
def test_a_window_includes_its_first_instant_and_nothing_before_it(agent, field, days):
    for make in (
        lambda at: call("r1", PAYEE, "40.00", at),
        lambda at: paid("r1", "40.00", at),
        lambda at: asked("r1", PAYEE, "40.00", at),
    ):
        assert read(agent, make(ago(days=days)))[field] == 1
        assert read(agent, make(ago(days=days, seconds=1)))[field] == 0


@pytest.mark.parametrize("agent", AGENTS)
@pytest.mark.parametrize(("field", "days"), [("recipient.sum_7d", 7), ("recipient.sum_30d", 30)])
def test_a_sum_has_the_same_window_as_its_count(agent, field, days):
    assert Decimal(read(agent, paid("r1", "40.00", ago(days=days)))[field]) == 40
    assert Decimal(read(agent, paid("r1", "40.00", ago(days=days, seconds=1)))[field]) == 0


@pytest.mark.parametrize("agent", AGENTS)
def test_the_request_being_assessed_is_never_part_of_its_own_history(agent):
    own = [*call("run_now", PAYEE, "40.00", ago(hours=1)), *paid("run_now", "25.00", NOW)]
    seen = read(agent, own)
    assert seen["recipient.first_time"] is True and seen["recipient.count_30d"] == 0
    assert read(agent, [*own, *paid("r2", "1.00", NOW)])["recipient.count_30d"] == 1


@pytest.mark.parametrize("agent", AGENTS)
@pytest.mark.parametrize(
    "history",
    [
        call("r1", PAYEE, "40.00", ago(hours=1), verdict="DENY"),
        call("r1", PAYEE, "40.00", ago(hours=1), verdict="REVIEW", answer="no"),
        # Sent to a person who never answered, or refused when nobody did in time.
        call("r1", PAYEE, "40.00", ago(hours=1), verdict="REVIEW"),
        call("r1", PAYEE, "40.00", ago(hours=1), verdict="REVIEW", answer="timeout"),
        # Allowed by the base rules, then refused by a conditional rule.
        call("r1", PAYEE, "40.00", ago(hours=1), blocked=True),
        # Of a registered agent: refused, still waiting, or never finished.
        asked("r1", PAYEE, "40.00", ago(hours=1), status="denied"),
        asked("r1", PAYEE, "40.00", ago(hours=1), status=None),
        asked("r1", PAYEE, "40.00", ago(hours=1), status="failed"),
    ],
)
def test_a_request_that_did_not_go_through_is_not_history(agent, history):
    seen = read(agent, history)
    assert seen["recipient.first_time"] is True
    assert seen["recipient.count_24h"] == 0 and Decimal(seen["recipient.sum_30d"]) == 0


@pytest.mark.parametrize("agent", AGENTS)
@pytest.mark.parametrize(
    "history",
    [
        call("r1", PAYEE, "40.00", ago(hours=1)),
        call("r1", PAYEE, "40.00", ago(hours=1), verdict="REVIEW", answer="ana"),
        call("r1", PAYEE, "40.00", ago(hours=1), verdict="REVIEW", answer="rule:Small refunds"),
        paid("r1", "40.00", ago(hours=1)),
        asked("r1", PAYEE, "40.00", ago(hours=1)),
    ],
)
def test_a_request_the_rules_allowed_or_a_person_approved_is_history(agent, history):
    seen = read(agent, history)
    assert seen["recipient.first_time"] is False
    assert seen["recipient.count_24h"] == 1 and Decimal(seen["recipient.sum_7d"]) == 40


@pytest.mark.parametrize("agent", AGENTS)
@pytest.mark.parametrize(
    "harmless",
    [
        # What the base rules let an agent do alone, naming whoever it likes.
        call("r1", PAYEE, "40.00", ago(hours=1), tool="create_invoice", risk="draft"),
        call("r1", PAYEE, "40.00", ago(hours=1), tool="send_invoice", risk="customer_facing"),
        asked("r1", PAYEE, "40.00", ago(hours=1), action="draft"),
        asked("r1", PAYEE, "40.00", ago(hours=1), action="customer_facing"),
        asked("r1", PAYEE, "40.00", ago(hours=1), action="money_in"),
    ],
)
def test_a_call_that_moved_no_money_does_not_make_the_recipient_known(agent, harmless):
    seen = read(agent, harmless)
    assert seen["recipient.first_time"] is True
    assert seen["recipient.count_30d"] == 0 and Decimal(seen["recipient.sum_30d"]) == 0
    # So a rule about the first payment to someone new still catches the payment.
    assert assess(agent, cond("recipient.first_time", "is", True), harmless)[0] is True
    after = [*harmless, *paid("r2", "1.00", ago(minutes=5))]
    assert read(agent, after)["recipient.first_time"] is False


@pytest.mark.parametrize("agent", AGENTS)
def test_a_recipient_is_the_same_one_in_any_case(agent):
    events = [
        *call("r1", "Billing@DataFeed.Example", "40.00", ago(hours=1)),
        *paid("r2", "25.00", ago(hours=2), payee=" BILLING@DATAFEED.EXAMPLE "),
    ]
    seen = read(agent, events)
    assert seen["recipient.first_time"] is False and seen["recipient.count_24h"] == 2
    if agent != "buyer":
        # However the request itself writes it.
        assert read(agent, events, to="BILLING@datafeed.EXAMPLE")["recipient.count_24h"] == 2


@pytest.mark.parametrize("agent", AGENTS)
def test_a_sum_adds_every_amount_whatever_its_currency(agent):
    events = [
        *paid("r1", "40.00", ago(hours=1)),
        *paid("r2", "25.00", ago(hours=2), currency="EUR"),
        *paid("r3", "5.00", ago(hours=3), currency="usd"),
        *call("r4", PAYEE, "1.00", ago(hours=4), currency=None),
    ]
    # Nothing is converted and nothing is left out: splitting a total across currencies
    # does not keep it low. Whatever currency the request being judged is in.
    for currency in ("USD", "EUR", None):
        seen = read(agent, events, currency=currency)
        assert seen["recipient.count_7d"] == 4 and Decimal(seen["recipient.sum_7d"]) == 71


@pytest.mark.parametrize("agent", AGENTS)
def test_a_request_with_no_recipient_has_no_recipient_history(agent):
    events = paid("r1", "40.00", ago(hours=1))
    assert read(agent, events, to=None) == dict.fromkeys(["recipient", *HISTORY])
    # Like every test on something missing, none of these holds.
    for test in (
        cond("recipient.first_time", "is", True),
        cond("recipient.first_time", "is", False),
        cond("recipient.count_30d", "is", 0),
        cond("recipient.count_30d", "is_not", 5),
        cond("recipient.sum_30d", "lte", 1000),
    ):
        assert assess(agent, test, events, to=None)[0] is False


@pytest.mark.parametrize("agent", AGENTS)
def test_history_fields_decide_like_any_other_field(agent):
    events = [*paid("r1", "450.00", ago(days=1)), *paid("r2", "450.00", ago(days=2))]
    # Two payments of 450 and this one of 60: split to stay under 1000.
    split = {"all": [cond("recipient.count_7d", "gte", 2), cond("recipient.sum_7d", "gt", "899")]}
    assert assess(agent, split, events)[0] is True
    assert assess(agent, split, events[:1])[0] is False
    assert assess(agent, cond("recipient.first_time", "is", True))[0] is True
    assert assess(agent, cond("recipient.first_time", "is", True), events)[0] is False
    assert assess(agent, cond("recipient.first_time", "is", False), events)[0] is True


# -- a custom field that another run already carried -------------------------------------------

INVOICE = "fields.invoice_number"


def seen_before(agent, sent, runs, want=True):
    fields = None if sent is None else {"invoice_number": sent}
    return assess(agent, cond(INVOICE, "seen_before", want), runs=runs, fields=fields)[0]


@pytest.mark.parametrize("agent", AGENTS)
def test_seen_before_holds_when_another_run_carried_the_same_value(agent):
    runs = [stored("r1", {"invoice_number": "INV-7", "team": "ops"})]
    assert seen_before(agent, "INV-7", runs) is True
    assert seen_before(agent, "INV-8", runs) is False
    assert seen_before(agent, "INV-7", runs, want=False) is False
    assert seen_before(agent, "INV-8", runs, want=False) is True
    assert seen_before(agent, "INV-7", []) is False
    # The same value under another key is another thing.
    assert seen_before(agent, "ops", runs) is False


@pytest.mark.parametrize("agent", AGENTS)
def test_seen_before_compares_without_case_or_the_space_around(agent):
    runs = [stored("r1", {"invoice_number": " Inv-7 "})]
    assert seen_before(agent, "inv-7", runs) is True
    assert seen_before(agent, "  INV-7", runs) is True
    assert seen_before(agent, "inv 7", runs) is False


@pytest.mark.parametrize("agent", AGENTS)
@pytest.mark.parametrize(
    "disguised",
    ["INV-7\u200b", "\u200bINV\u200d-7", "\ufeffINV-7", "ＩＮＶ-７", "INV-7\u00a0", "inv\u00ad-7"],
)
def test_seen_before_is_not_dodged_by_characters_that_do_not_show(agent, disguised):
    runs = [stored("r1", {"invoice_number": "INV-7"})]
    assert seen_before(agent, disguised, runs) is True
    # And the other way round: the disguised one was sent first.
    assert seen_before(agent, "INV-7", [stored("r1", {"invoice_number": disguised})]) is True


@pytest.mark.parametrize("sent", ["partner ", " Partner", "part\u200bner", "ｐａｒｔｎｅｒ"])
def test_a_text_test_is_not_dodged_by_space_or_characters_that_do_not_show(sent):
    for match in (
        cond("fields.channel", "is", "partner"),
        cond("fields.channel", "in", ["partner", "marketplace"]),
    ):
        assert assess("support", match, fields={"channel": sent})[0] is True
    assert (
        assess("support", cond("fields.channel", "is_not", "partner"), fields={"channel": sent})[0]
        is False
    )


def test_a_recipient_written_with_characters_that_do_not_show_is_the_same_one():
    events = paid("r1", "40.00", ago(hours=1))
    for to in (PAYEE + "\u200b", "billing@data\u200dfeed.example", " BILLING@datafeed.example"):
        assert read("payables", events, to=to)["recipient.first_time"] is False


@pytest.mark.parametrize("agent", AGENTS)
@pytest.mark.parametrize("want", [True, False])
def test_seen_before_on_a_field_the_request_did_not_send_is_false_either_way(agent, want):
    runs = [stored("r1", {"invoice_number": "INV-7"}), stored("r2", {})]
    assert seen_before(agent, None, runs, want) is False


@pytest.mark.parametrize("agent", AGENTS)
def test_a_blank_value_was_never_seen_before(agent):
    runs = [stored("r1", {"invoice_number": ""}), stored("r2", {"invoice_number": "  "})]
    assert seen_before(agent, "", runs) is False
    assert seen_before(agent, " ", runs, want=False) is True


@pytest.mark.parametrize("agent", AGENTS)
def test_seen_before_counts_every_other_run_but_a_refused_one(agent):
    # A run that failed counts: the provider may have acted before the failure.
    for status in ("paid", "completed", "awaiting_approval", "running", "failed"):
        assert seen_before(agent, "INV-7", [stored("r1", {"invoice_number": "INV-7"}, status)])
    # What was never done is not a repeat.
    undone = [stored("r1", {"invoice_number": "INV-7"}, "denied")]
    assert seen_before(agent, "INV-7", undone) is False
    # The run being assessed is in the table with its own fields.
    own = [stored("run_now", {"invoice_number": "INV-7"}, "running")]
    assert seen_before(agent, "INV-7", own) is False
    assert seen_before(agent, "INV-7", own, want=False) is True


@pytest.mark.parametrize("agent", AGENTS)
def test_seen_before_looks_back_a_year(agent):
    def at(**delta):
        return [stored("r1", {"invoice_number": "INV-7"}, at=ago(**delta))]

    assert seen_before(agent, "INV-7", at(days=365)) is True
    assert seen_before(agent, "INV-7", at(days=365, seconds=1)) is False


def test_the_trace_shows_what_the_request_sent_for_a_seen_before_test():
    runs = [stored("r1", {"invoice_number": "INV-7"})]
    held, actual = assess(
        "buyer", cond(INVOICE, "seen_before", True), runs=runs, fields={"invoice_number": "inv-7"}
    )
    assert held is True and actual == {INVOICE: "inv-7"}


# -- what a rule may say -----------------------------------------------------------------------


def refused(match, then="deny"):
    with pytest.raises(ValidationError) as caught:
        routing.Rule(name="Wrong", then=then, match=match)
    return str(caught.value)


@pytest.mark.parametrize("field", ["recipient", "amount", "agent", "recipient.first_time"])
def test_seen_before_is_only_for_custom_fields(field):
    said = refused(cond(field, "seen_before", True))
    assert (
        f"Rule 'Wrong': field '{field}' cannot be tested with 'seen_before'. Use one of: " in said
    )
    assert "seen_before" not in said.split("Use one of: ")[1]


@pytest.mark.parametrize("value", ["yes", 1, None, "true", ["x"]])
def test_seen_before_takes_true_or_false(value):
    said = refused(cond(INVOICE, "seen_before", value))
    assert f"Rule 'Wrong': field '{INVOICE}' with 'seen_before' needs true or false" in said
    assert routing.Rule(name="Fine", then="deny", match=cond(INVOICE, "seen_before", False))


@pytest.mark.parametrize(
    ("field", "op", "value", "said"),
    [
        ("recipient.first_time", "is_not", True, "cannot be tested with 'is_not'. Use one of: is."),
        ("recipient.first_time", "is", "yes", "with 'is' needs true or false"),
        ("recipient.count_7d", "contains", "1", "cannot be tested with 'contains'"),
        ("recipient.count_24h", "gte", "many", "with 'gte' needs a number"),
        ("recipient.sum_30d", "in", ["1"], "cannot be tested with 'in'"),
        ("recipient.sum_7d", "lt", None, "with 'lt' needs a number"),
        ("recipient.count_90d", "gte", 1, "tests a field that does not exist: recipient.count_90d"),
    ],
)
def test_a_history_field_has_the_operators_and_values_of_its_type(field, op, value, said):
    assert said in refused(cond(field, op, value))


def test_history_fields_take_the_values_of_their_type():
    tree = {
        "all": [
            cond("recipient.first_time", "is", False),
            cond("recipient.count_24h", "gte", 3),
            cond("recipient.count_7d", "is", "2"),
            cond("recipient.count_30d", "lt", 10),
            cond("recipient.sum_7d", "gt", "899.99"),
            cond("recipient.sum_30d", "lte", 5000),
        ]
    }
    assert routing.Rule(name="Fine", then="review", match=tree).match == tree


def test_an_exception_cannot_depend_on_whether_a_custom_field_was_seen_before():
    bounded = [cond("action", "is", "money_out"), cond("amount", "lte", "100")]
    for supplied in (
        cond(INVOICE, "seen_before", False),
        {"any": [cond(INVOICE, "seen_before", True), bounded[0]]},
    ):
        said = refused({"all": [*bounded, supplied]}, then="allow")
        assert "cannot depend on a field the request itself supplies: fields.invoice_number" in said
    # Routing or refusing on it only tightens, and history the server counted is not supplied.
    routing.Rule(name="y", then="review", match=cond(INVOICE, "seen_before", True))
    known = cond("recipient.first_time", "is", False)
    routing.Rule(name="z", then="allow", match={"all": [*bounded, known]})


# -- the catalog -------------------------------------------------------------------------------


def test_the_catalog_lists_the_history_fields_and_seen_before_for_custom_fields():
    rows = {row["name"]: row for row in routing.catalog([stored("r1", {"invoice_number": "I"})])}
    compare = ["is", "is_not", "gt", "gte", "lt", "lte"]
    assert rows["recipient.first_time"]["type"] == "bool"
    assert rows["recipient.first_time"]["ops"] == ["is"]
    for name in HISTORY[1:4]:
        assert (rows[name]["type"], rows[name]["ops"]) == ("number", compare)
    for name in HISTORY[4:]:
        assert (rows[name]["type"], rows[name]["ops"]) == ("money", compare)
    assert all(rows[name]["custom"] is False for name in HISTORY)
    assert rows[INVOICE]["custom"] is True
    assert rows[INVOICE]["ops"] == [*routing.OPS["text"], "seen_before"]
    # A built-in text is not a custom field, and keeps the operators it had.
    assert rows["recipient"]["ops"] == list(routing.OPS["text"])
    assert {"gt", "gte", "lt", "lte"} <= set(rows["recipient"]["ops"])
    assert "seen_before" not in rows["recipient"]["ops"]


# -- history is read only for a rule that tests it ---------------------------------------------


def never():
    raise AssertionError("history was read for rules that do not test it")


def lazily(agent, *rules, events=never, runs=never):
    doc = routing.Routing(rules=[routing.Rule(**spec) for spec in rules])
    if agent == "support":
        facts = {"amount": "60.00", "currency": "USD", "recipients": [PAYEE], "verified": True}
        made = {"facts": facts, "risk": "money_out"}
        made["decision"] = {"verdict": "REVIEW", "reasons": []}
        run = {"run_id": "run_now", "task": "", "fields": {"invoice_number": "INV-7"}}
        # The support agent's log is always in hand: `refunds_30d` is part of every answer.
        return routing.assess(made, run, [], doc, NOW, runs=runs)
    intent = {"amount": "60.00", "merchant_id": "datafeed", "justification": ""}
    return routing.assess_payment(
        intent,
        {"verdict": "ALLOW", "rules": []},
        doc,
        {"invoice_number": "INV-7"},
        NOW,
        run_id="run_now",
        events=events,
        runs=runs,
    )


PLAIN = {"name": "Plain", "then": "deny", "match": cond("fields.team", "is", "lab")}
BY_RECIPIENT = {"name": "New", "then": "deny", "match": cond("recipient.first_time", "is", True)}
BY_INVOICE = {"name": "Twice", "then": "deny", "match": cond(INVOICE, "seen_before", True)}


@pytest.mark.parametrize("agent", AGENTS)
def test_nothing_is_read_when_no_enabled_rule_tests_history(agent):
    assert lazily(agent)["verdict"] != "DENY"
    assert lazily(agent, PLAIN, {"name": "When", "then": "review", "when": {"amount_min": "1"}})
    # A rule that is switched off is not a reason to read anything.
    assert lazily(agent, BY_RECIPIENT | {"enabled": False}, BY_INVOICE | {"enabled": False})


@pytest.mark.parametrize("agent", AGENTS)
def test_each_reader_is_called_only_for_the_rule_that_needs_it(agent):
    assert lazily(agent, BY_RECIPIENT, events=list)["verdict"] == "DENY"
    assert lazily(agent, BY_INVOICE, runs=list)["verdict"] != "DENY"
    with pytest.raises(AssertionError, match="history was read"):
        lazily(agent, BY_INVOICE, events=list)
    # A rule that only observes still has to be worked out.
    with pytest.raises(AssertionError, match="history was read"):
        lazily(agent, PLAIN, BY_INVOICE | {"observe": True})


def test_the_log_is_read_for_a_purchase_only_when_a_rule_tests_the_recipient():
    with pytest.raises(AssertionError, match="history was read"):
        lazily("buyer", BY_RECIPIENT, runs=list)
    # With no payee there is no history to look up.
    doc = routing.Routing(rules=[routing.Rule(**BY_RECIPIENT)])
    intent = {"amount": "60.00", "merchant_id": "nobody", "justification": ""}
    decision = {"verdict": "ALLOW", "rules": []}
    assert routing.assess_payment(intent, decision, doc, events=never)["verdict"] == "ALLOW"


def test_without_readers_there_is_no_history():
    doc = routing.Routing(rules=[routing.Rule(**BY_INVOICE), routing.Rule(**BY_RECIPIENT)])
    intent = {"amount": "60.00", "merchant_id": "datafeed", "justification": ""}
    trace = []
    answer = routing.assess_payment(
        intent, {"verdict": "ALLOW", "rules": []}, doc, {"invoice_number": "INV-7"}, trace=trace
    )
    assert answer["rule"]["name"] == "New" and trace[0]["tests"][0]["held"] is False


# -- through the HTTP API ----------------------------------------------------------------------

DONE = ("completed", "denied", "failed", "paid")


@pytest.fixture
def client(tmp_path):
    settings = Settings(_env_file=None, data_dir=tmp_path, payment_gateway="mock")
    with TestClient(create_app(settings)) as client:
        yield client


def settle(client, run_id):
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        run = client.get(f"/runs/{run_id}").json()
        if run["status"] in ("awaiting_approval", *DONE):
            return run
        time.sleep(0.05)
    raise AssertionError(f"run stuck in {run['status']}")


def put_rules(client, *rules):
    doc = client.get("/routing").json()
    resp = client.put("/routing", json=doc | {"rules": list(rules)})
    assert resp.status_code == 200, resp.text


def purchase(client, fields=None, offer="api-credits-10k"):
    mandate_id = client.get("/mandates").json()[0]["id"]
    body = {"task": "t", "mandate_id": mandate_id, "custom": {"offer_id": offer}}
    return body if fields is None else body | {"fields": fields}


def dispute(customer, amount, fields=None):
    custom = {"dispute_amount": amount, "customer_email": customer, "accept_dispute": True}
    body = {"task": "Hello, my order never arrived. Could you refund it?", "custom": custom}
    return body if fields is None else body | {"fields": fields}


def actuals(answer):
    return {t["field"]: t["actual"] for rule in answer["trace"] for t in rule["tests"]}


def test_a_second_purchase_with_the_same_invoice_number_is_refused(client):
    twice = {
        "name": "This invoice was already paid",
        "then": "deny",
        "match": {"all": [cond("action", "is", "payment"), cond(INVOICE, "seen_before", True)]},
    }
    put_rules(client, twice)
    sent = {"invoice_number": "INV-2026-041"}
    assert client.post("/agent/preview", json=purchase(client, sent)).json()["verdict"] == "ALLOW"
    first = settle(client, client.post("/agent/runs", json=purchase(client, sent)).json()["id"])
    assert first["status"] == "paid", first.get("reason")

    again = {"invoice_number": " inv-2026-041 "}
    second = settle(client, client.post("/agent/runs", json=purchase(client, again)).json()["id"])
    assert second["status"] == "denied"
    assert "Rule 'This invoice was already paid' never allows this." in second["reason"]
    assert second["routing"]["rule"]["name"] == "This invoice was already paid"
    preview = client.post("/agent/preview", json=purchase(client, again)).json()
    assert preview["verdict"] == "DENY" and actuals(preview)[INVOICE] == " inv-2026-041 "

    # Another invoice, or none, is paid as before; so is a support request that never sent it.
    for other in ({"invoice_number": "INV-2026-042"}, None):
        run = settle(client, client.post("/agent/runs", json=purchase(client, other)).json()["id"])
        assert run["status"] == "paid", run.get("reason")
    # The same number on a request of the other agent is the same number.
    put_rules(client, twice | {"match": cond(INVOICE, "seen_before", True)})
    seen = client.post("/toolkit/preview", json=dispute("marco@client.com", "60", sent)).json()
    assert seen["verdict"] == "DENY"
    fresh = dispute("marco@client.com", "60", {"invoice_number": "INV-9"})
    assert client.post("/toolkit/preview", json=fresh).json()["verdict"] == "REVIEW"


def test_a_refused_run_does_not_make_its_invoice_number_seen(client):
    lab = {"name": "No lab", "then": "deny", "match": cond("fields.team", "is", "lab")}
    twice = {"name": "Twice", "then": "deny", "match": cond(INVOICE, "seen_before", True)}
    put_rules(client, lab, twice)
    sent = {"invoice_number": "INV-1", "team": "lab"}
    refused = settle(client, client.post("/agent/runs", json=purchase(client, sent)).json()["id"])
    assert refused["status"] == "denied" and "No lab" in refused["reason"]
    retry = purchase(client, {"invoice_number": "INV-1"})
    assert settle(client, client.post("/agent/runs", json=retry).json()["id"])["status"] == "paid"


def test_the_previews_show_what_the_recipient_was_sent_before(client):
    watch = {
        "name": "Recipient history",
        "then": "review",
        "observe": True,
        "match": {
            "any": [
                cond("recipient.first_time", "is", True),
                *(cond(name, "gte", 1) for name in HISTORY[1:]),
            ]
        },
    }
    exception = next(r for r in client.get("/routing").json()["rules"] if r["then"] == "allow")
    put_rules(client, watch, exception)

    before = actuals(client.post("/agent/preview", json=purchase(client)).json())
    assert before["recipient.first_time"] is True and before["recipient.count_24h"] == 0
    run = settle(client, client.post("/agent/runs", json=purchase(client)).json()["id"])
    assert run["status"] == "paid", run.get("reason")
    paid_amount = Decimal(run["receipt"]["amount"])
    after = actuals(client.post("/agent/preview", json=purchase(client)).json())
    assert after["recipient.first_time"] is False
    assert [after[name] for name in HISTORY[1:4]] == [1, 1, 1]
    assert [Decimal(after[name]) for name in HISTORY[4:]] == [paid_amount, paid_amount]
    # Another merchant has a payee of its own.
    cloud = client.post("/agent/preview", json=purchase(client, offer="server-annual")).json()
    assert actuals(cloud)["recipient.first_time"] is True

    def refund_preview():
        answer = client.post("/toolkit/preview", json=dispute("dana@bigcorp.example", "80")).json()
        return actuals(answer["steps"][-1])

    assert refund_preview()["recipient.first_time"] is True
    done = settle(
        client,
        client.post("/toolkit/runs", json=dispute("dana@bigcorp.example", "80")).json()["id"],
    )
    assert done["status"] == "completed", done.get("reason")
    seen = refund_preview()
    assert seen["recipient.first_time"] is False and seen["recipient.count_30d"] == 1
    assert Decimal(seen["recipient.sum_30d"]) == 80
