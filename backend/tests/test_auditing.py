"""The audit's tests against histories with a known answer, and against a real log."""

import pytest
from fastapi.testclient import TestClient

from app import auditing, routing
from app.config import Settings
from app.main import create_app
from tests.golden import LIMIT, PLANTS, ordinary

SEEDS = range(40)
EXPECTED = {name: name for name in PLANTS} | {
    "under_limit": f"under_limit:{LIMIT}",
    "split": f"split:{LIMIT}",
    "far_amount": "far_amount:money_out",
}


def found(history, kind):
    return next((f for f in auditing.findings(history, [LIMIT]) if f["id"] == kind), None)


def test_an_ordinary_history_is_mostly_left_alone():
    raised = [auditing.findings(ordinary(seed), [LIMIT]) for seed in SEEDS]
    kinds = [f["id"] for findings in raised for f in findings]
    # A page that always finds something is a page nobody reads. What does come up is a real
    # coincidence, the same amount to the same recipient twice, not an invention.
    assert sum(bool(findings) for findings in raised) <= len(SEEDS) * 0.2
    assert not {"busy_day", "own_request", "unread"} & set(kinds)


@pytest.mark.parametrize("name", [n for n in PLANTS if n != "under_limit"])
def test_what_was_planted_is_found_and_pointed_at(name):
    for seed in SEEDS:
        history, planted = PLANTS[name](ordinary(seed), seed)
        finding = found(history, EXPECTED[name])
        assert finding is not None, (name, seed)
        if finding["count"] <= auditing.MAX_RUNS:
            assert planted <= set(finding["runs"]), (name, seed)


def test_amounts_under_a_limit_are_found_when_the_clustering_is_beyond_chance():
    # Twelve requests just under the limit, among the four or so that fall there anyway and
    # as many just over it: sometimes that is still a split chance could make, and the test
    # says nothing. It has to see most of them and never point at the wrong requests.
    seen = 0
    for seed in SEEDS:
        history, planted = PLANTS["under_limit"](ordinary(seed), seed)
        finding = found(history, EXPECTED["under_limit"])
        if finding:
            seen += 1
            assert planted <= set(finding["runs"])
            assert finding["chance"] <= auditing.UNLIKELY
    assert seen >= len(SEEDS) * 0.75


def test_every_proposed_rule_is_one_the_rules_accept_and_only_ever_asks_a_person():
    for name in PLANTS:
        history, _ = PLANTS[name](ordinary(3), 3)
        for finding in auditing.findings(history, [LIMIT]):
            if finding["rule"] is None:
                continue
            rule = routing.Rule(**finding["rule"])
            # A finding never proposes letting something through, and never refusing it.
            assert rule.then == "review"
            assert finding["backtest"]["matched"] >= 1


def test_a_rule_is_tried_on_each_request_with_only_what_came_before_it():
    history, _ = PLANTS["repeats"](ordinary(5), 5)
    rule = found(history, "repeats")["rule"]
    whole = auditing.backtest(rule, history)
    # Cutting the history short takes away later requests and changes nothing about earlier
    # ones: no request is judged by something that had not happened yet.
    half = auditing.History(history.asked[: len(history.asked) // 2], history.answers)
    first = auditing.backtest(rule, half)
    assert first["matched"] <= whole["matched"] and first["of"] == len(half.asked)
    again = auditing.History(history.asked[: len(history.asked) // 2], history.answers)
    assert auditing.backtest(rule, again) == first
    # The planted repeats went through alone, so they are what the rule would have added.
    assert whole["alone"] >= 4


def test_a_flood_of_payments_is_a_finding_and_not_a_way_to_break_or_blind_the_audit():
    base = ordinary(2)
    # Four hundred payments to one recipient in a day: counted without overflow, and found.
    history, planted = PLANTS["busy_day"](base, 2, times=400)
    finding = found(history, "busy_day")
    assert finding is not None and finding["count"] >= 390
    # A burst cannot hide itself by being large, nor a split by coming with small payments
    # around it on the same day.
    history, _ = PLANTS["split"](history, 2)
    assert found(history, EXPECTED["split"]) is not None
    assert auditing._at_least(500, 800.0) <= 1.0 and auditing._tail(900, 1000) < 1e-100
    assert auditing._tail(0, 5000) == 1.0


def test_an_absurd_amount_in_the_log_is_never_an_error():
    from datetime import timedelta
    from decimal import Decimal

    from tests.golden import START

    base = ordinary(6)

    def row(n, amount, outcome="alone"):
        at = START + timedelta(days=3, hours=n)
        return auditing.Asked(
            f"run_x{n}", at, "money_out", "x@payee.example", amount, "USD", outcome
        )

    # One payment with four hundred digits that nobody looked at: found, not a crash.
    huge = auditing.History(sorted([*base.asked, row(1, Decimal("1e400"))], key=lambda a: a.at), [])
    finding = found(huge, "far_amount:money_out")
    assert finding is not None and "run_x1" in finding["runs"]
    # More than half the history that absurd: there is no usual range, and still no error.
    many = [row(n, Decimal(10) ** (n * 3)) for n in range(400)]
    wild = auditing.History(sorted([*base.asked, *many], key=lambda a: a.at), [])
    assert isinstance(auditing.findings(wild, [LIMIT]), list)
    # What is not a number never becomes a row at all.
    assert auditing._money("NaN") is None and auditing._money("Infinity") is None
    assert auditing._money("12.50") == Decimal("12.50")


def test_many_findings_of_one_kind_do_not_push_the_others_off_the_page():
    history, _ = PLANTS["repeats"](ordinary(4), 4)
    history, _ = PLANTS["under_limit"](history, 4, times=40)
    # A limit drawn every five dollars makes a finding of the same kind at each.
    limits = [LIMIT - 5 * n for n in range(8)]
    shown = auditing.findings(history, limits)
    assert len(shown) <= auditing.MAX_FINDINGS
    assert "repeats" in [f["id"] for f in shown]


def test_too_little_history_says_nothing():
    few = ordinary(1, requests=10)
    history, _ = PLANTS["busy_day"](few, 1, times=4)
    assert found(history, "busy_day") is None
    assert auditing.findings(auditing.History([], []), [LIMIT]) == []


def test_the_limits_are_those_the_rules_draw():
    doc = routing.demo()
    limits = auditing.limits_of(doc, "20", None, 0)
    assert all(limit > 0 for limit in limits) and limits == sorted(limits)
    assert routing._amount("1000") in limits and routing._amount("20") in limits


@pytest.fixture
def client(tmp_path):
    app = create_app(Settings(_env_file=None, data_dir=tmp_path, payment_gateway="mock"))
    with TestClient(app) as client:
        yield client


def test_a_repeat_in_the_real_log_becomes_a_rule_that_observes_the_next_one(client):
    client.put("/agents/billing_bot", json={"name": "Billing", "alone_below": "50"})
    body = {
        "agent": "billing_bot",
        "summary": "Refund order 1182",
        "action": "money_out",
        "amount": "30",
        "currency": "USD",
        "recipient": "ana@client.example",
    }
    first = client.post("/requests", json=body).json()
    second = client.post("/requests", json=body).json()
    assert first["status"] == second["status"] == "completed"

    report = client.get("/findings").json()
    finding = next(f for f in report["findings"] if f["id"] == "repeats")
    assert finding["runs"] == [second["id"]] and finding["already"] is False
    assert finding["backtest"]["matched"] == 1 and finding["backtest"]["alone"] == 1
    assert {t["id"] for t in report["tests"]} >= {"repeats", "under_limit", "split", "far_amount"}

    # A person saves it, only observing. Nothing here did that for them.
    doc = client.get("/routing").json()
    doc["rules"].insert(0, finding["rule"] | {"observe": True})
    assert client.put("/routing", json=doc).status_code == 200
    assert next(f for f in client.get("/findings").json()["findings"] if f["id"] == "repeats")[
        "already"
    ]

    preview = client.post("/requests/preview", json=body).json()
    watching = preview["trace"][0]
    assert watching["state"] == "observing"
    assert watching["tests"][0]["field"] == routing.SAME_AMOUNT
    assert watching["tests"][0]["actual"] == 2 and watching["tests"][0]["held"] is True
    # A different amount to the same recipient is not a repeat.
    other = client.post("/requests/preview", json=body | {"amount": "31"}).json()
    assert other["trace"][0]["state"] == "no_match"


def test_a_key_that_only_writes_requests_cannot_read_the_findings(tmp_path):
    settings = Settings(
        _env_file=None, data_dir=tmp_path, payment_gateway="mock", approvers="ana:secret"
    )
    with TestClient(create_app(settings)) as client:
        person = {"Authorization": "Bearer secret"}
        assert client.get("/findings").status_code == 401
        assert client.get("/findings", headers=person).status_code == 200
        key = client.post(
            "/keys", json={"name": "bot", "scopes": ["requests:write"]}, headers=person
        ).json()
        only_asks = {"Authorization": f"Bearer {key['secret']}"}
        assert client.get("/findings", headers=only_asks).status_code == 403
