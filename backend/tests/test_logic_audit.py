"""Sequences of calls that once ended somewhere they should not: a route lost along a chain
of copies, a run that went on after a no, a run left hanging by a restart."""

import time

import pytest
from fastapi.testclient import TestClient

import mandatepay_mcp as mcp
from app import routing
from app.main import create_app
from tests.test_answers import (
    ANA,
    BIA,
    GROUPS,
    GUI,
    ONE_THEN_ONE,
    locked,  # noqa: F401 - a fixture
    purchase,
    routed,
    run_of,
    say,
    settings_for,
    wait_for,
)
from tests.test_requests import (
    client,  # noqa: F401 - a fixture
    cond,
    events,
    register,
    rule,
    rules,
    sent,
)

FINANCE_TWICE = [{"group": "Finance", "approvals": 2}]
FINANCE_ONCE = [{"group": "Finance", "approvals": 1}]
TO_MANAGER = [{"group": "Managers", "approvals": 1}]
REFUND = "Please refund my order."
NEVER_ARRIVED = "Hello, my order never arrived. Could you refund it?"


def again(api, run_id, headers, **body):
    return api.post(f"/runs/{run_id}/again", json=body, headers=headers)


def copy(api, run_id, headers, **body):
    resp = again(api, run_id, headers, **body)
    assert resp.status_code == 201, resp.text
    return resp.json()


@pytest.fixture
def api(tmp_path, monkeypatch):
    with TestClient(create_app(settings_for(tmp_path, signed_in=False))) as api:
        monkeypatch.setattr(mcp, "http", api)
        yield api


# -- sending again ----------------------------------------------------------------------------


def test_a_chain_of_copies_through_a_denied_one_keeps_the_route(locked):  # noqa: F811
    register(locked, headers=GUI)
    register(locked, "treasury", alone_below="5000", headers=GUI)
    register(locked, "sandbox", alone_below="0", headers=GUI)
    doc = locked.get("/routing", headers=GUI).json()
    doc["groups"] = GROUPS
    big = {"all": [cond("agent", "is", "payables"), cond("amount", "gte", 1000)]}
    doc["rules"] = [
        rule("Sandbox never pays", "deny", cond("agent", "is", "sandbox")),
        rule("Big payables", "review", big, route=FINANCE_TWICE),
    ]
    assert locked.put("/routing", json=doc, headers=GUI).status_code == 200
    first = sent(locked, GUI, amount="1500.00")
    assert first["routing"]["route"] == FINANCE_TWICE
    # bia is one of the two Finance people it needs. As `sandbox` a rule refuses the copy.
    denied = copy(locked, first["id"], BIA, agent="sandbox")
    assert denied["status"] == "denied" and denied["routing"]["verdict"] == "DENY"
    # The refused copy still says who the request needed, so the next copy does too.
    assert denied["routing"]["route"] == FINANCE_TWICE
    last = copy(locked, denied["id"], BIA, agent="treasury")
    assert last["status"] == "awaiting_approval" and last["routing"]["route"] == FINANCE_TWICE
    # ana is in no step of the route.
    assert say(locked, last["id"], ANA, action="approve").status_code == 403
    assert run_of(locked, last["id"], GUI)["status"] == "awaiting_approval"


def test_a_copy_keeps_a_group_the_new_route_asks_twice():
    finance, managers = FINANCE_ONCE[0], TO_MANAGER[0]
    # Judged now it would need Finance, a manager, and Finance again.
    now = [finance, managers, finance]
    assert routing.at_least([finance], now) == now
    assert routing.at_least([], now) == now
    # What the first one had is still never shortened.
    assert routing.at_least(now, [finance]) == now
    assert routing.at_least([finance], [FINANCE_TWICE[0], managers]) == [
        FINANCE_TWICE[0],
        managers,
    ]


def test_a_request_that_was_replaced_is_not_sent_again(locked):  # noqa: F811
    register(locked, headers=GUI)
    routed(locked, FINANCE_ONCE)
    first = sent(locked, GUI, amount="1500.00")
    new = copy(locked, first["id"], BIA)
    assert run_of(locked, first["id"], GUI)["superseded_by"] == new["id"]
    # ana is not in Finance and could not have closed the first one.
    resp = again(locked, first["id"], ANA)
    assert resp.status_code == 409 and new["id"] in resp.json()["detail"]
    assert [r["id"] for r in locked.get("/approvals", headers=GUI).json()] == [new["id"]]
    # The replacement itself can be sent again, by who may answer it.
    assert again(locked, new["id"], BIA).status_code == 201


# -- a no ends a support run ------------------------------------------------------------------


@pytest.mark.parametrize(
    "answer", [{"action": "return", "note": "wrong customer"}, {"action": "reject"}]
)
def test_a_support_run_ends_at_the_call_a_person_refused(client, answer):  # noqa: F811
    custom = {"dispute_amount": "100", "accept_dispute": True, "send_invoice_to": "ana@client.com"}
    started = client.post("/toolkit/runs", json={"task": NEVER_ARRIVED, "custom": custom})
    run = wait_for(client, started.json()["id"], "awaiting_approval")
    assert run["current"]["tool"] == "accept_dispute_claim"
    assert say(client, run["id"], approver="gui", **answer).status_code == 202
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        now = run_of(client, run["id"])
        if now["status"] != "resuming" and not now.get("current"):
            break
        time.sleep(0.05)
    # The invoice that came after the refund is neither asked about nor sent.
    assert now["status"] == "denied" and not now.get("current")
    assert [r["tool"] for r in now["results"]] == ["get_dispute", "accept_dispute_claim"]
    assert bool(now.get("returned")) is (answer["action"] == "return")
    assert client.get("/approvals").json() == []


# -- a restart --------------------------------------------------------------------------------


def test_a_run_whose_answer_was_claimed_when_the_server_stopped_waits_again(tmp_path):
    with TestClient(create_app(settings_for(tmp_path, signed_in=False))) as api:  # noqa: F811
        run = purchase(api)
        # What an answer does first. The server stops before the run has resumed.
        assert api.app.state.runtime.store.claim_run(run["id"], "awaiting_approval", "resuming")
    with TestClient(create_app(settings_for(tmp_path, signed_in=False))) as api:
        assert run_of(api, run["id"])["status"] == "awaiting_approval"
        assert [r["id"] for r in api.get("/approvals").json()] == [run["id"]]
        log = events(api, run["id"])
        assert log[-1]["type"] == "run_recovered"
        assert log[-1]["payload"] == {"status": "awaiting_approval"}
        assert say(api, run["id"], action="approve", approver="gui").status_code == 202
        assert wait_for(api, run["id"], "paid")["receipt"]["authorized_by"] == "human:gui"
        assert api.get("/audit/verify").json()["valid"] is True


def test_a_run_that_was_working_when_the_server_stopped_is_marked_failed(tmp_path):
    with TestClient(create_app(settings_for(tmp_path, signed_in=False))) as api:  # noqa: F811
        store = api.app.state.runtime.store
        store.create_run("run_orphan", "running", {"task": "t", "mandate_id": "mdt_x"})
        waiting = purchase(api)
    with TestClient(create_app(settings_for(tmp_path, signed_in=False))) as api:
        orphan = run_of(api, "run_orphan")
        assert orphan["status"] == "failed"
        assert orphan["reason"] == "The server stopped while this run was working."
        log = events(api, "run_orphan")
        assert [e["type"] for e in log] == ["run_failed"]
        assert log[0]["payload"] == {"error": orphan["reason"]}
        # One that was only waiting is left as it was.
        assert run_of(api, waiting["id"]) == waiting
        assert "run_recovered" not in [e["type"] for e in events(api)]


# -- rules ------------------------------------------------------------------------------------


def test_a_rule_can_test_the_currency_of_a_request(client):  # noqa: F811
    register(client)
    rules(
        client,
        rule("Never above 5000", "deny", cond("amount", "gt", 5000)),
        rule("Only dollars", "deny", cond("currency", "is_not", "usd")),
    )
    assert sent(client, amount="5001.00")["status"] == "denied"
    # A rule on the amount compares the number: 4999 KWD is not above 5000. The rule on the
    # currency is what catches it.
    run = sent(client, amount="4999.00", currency="KWD")
    assert run["status"] == "denied" and run["routing"]["rule"]["name"] == "Only dollars"
    # Left out, the currency is the one of the agent's limit.
    assert sent(client, amount="100.00")["status"] == "completed"
    listed = {f["name"]: f for f in client.get("/routing/fields").json()["fields"]}
    assert listed["currency"]["type"] == "text" and "is_not" in listed["currency"]["ops"]
    preview = {"agent": "payables", "summary": "x", "amount": "10", "recipient": "a@b.example"}
    assert client.post("/requests/preview", json=preview | {"currency": "EUR"}).json()[
        "verdict"
    ] == ("DENY")


def test_the_currency_field_reads_a_purchase_and_a_support_call(api):
    doc = api.get("/routing").json()
    doc["rules"] = [rule("Dollars wait", "review", cond("currency", "is", "USD"))]
    assert api.put("/routing", json=doc).status_code == 200
    assert mcp.preview_dispute_case(REFUND, 10, "marco@client.com")["verdict"] == "REVIEW"
    mandate_id = api.get("/mandates").json()[0]["id"]
    body = {"task": "t", "mandate_id": mandate_id, "custom": {"offer_id": "api-credits-10k"}}
    assert api.post("/agent/preview", json=body).json()["rule"]["name"] == "Dollars wait"
    assert "currency" in [f["name"] for f in mcp.list_fields()["fields"]]


def test_a_group_a_request_waits_for_cannot_be_renamed_away(locked):  # noqa: F811
    register(locked, headers=GUI)
    routed(locked, FINANCE_ONCE)
    run = sent(locked, GUI, amount="1500.00")
    saved = locked.get("/routing", headers=GUI).json()
    doc = locked.get("/routing", headers=GUI).json()
    for group in doc["groups"]:
        if group["name"] == "Finance":
            group["name"] = "FinOps"
    doc["rules"][0]["route"] = [{"group": "FinOps", "approvals": 1}]
    resp = locked.put("/routing", json=doc, headers=GUI)
    assert resp.status_code == 409
    assert resp.json()["detail"] == (
        "1 request is waiting for the Finance group, which would no longer exist. "
        "Answer or forward what waits first."
    )
    assert locked.get("/routing", headers=GUI).json() == saved
    # Once it is answered the group can go.
    assert say(locked, run["id"], BIA, action="approve").status_code == 202
    assert locked.put("/routing", json=doc, headers=GUI).status_code == 200


def test_a_group_keeps_the_people_a_waiting_step_still_needs(locked):  # noqa: F811
    register(locked, headers=GUI)
    routed(locked, FINANCE_TWICE)
    run = sent(locked, GUI, amount="1500.00")
    doc = locked.get("/routing", headers=GUI).json()
    doc["rules"] = []
    for group in doc["groups"]:
        if group["name"] == "Finance":
            group["members"] = ["bia"]
    resp = locked.put("/routing", json=doc, headers=GUI)
    assert resp.status_code == 409
    assert resp.json()["detail"] == (
        "1 request is waiting for the Finance group, which would have 1 of the 2 people "
        "it still needs. Answer or forward what waits first."
    )
    # With one approval in, the step needs one more person, and not the one who gave it.
    assert say(locked, run["id"], BIA, action="approve").status_code == 202
    assert locked.put("/routing", json=doc, headers=GUI).status_code == 409
    for group in doc["groups"]:
        if group["name"] == "Finance":
            group["members"] = ["leo"]
    assert locked.put("/routing", json=doc, headers=GUI).status_code == 200


def test_editing_a_rule_through_mcp_keeps_its_place(api):
    doc = api.get("/routing").json()
    doc["rules"] = [
        {
            "id": "rule_a",
            "name": "No refund above 1000",
            "then": "deny",
            "when": {"actions": ["money_out"], "amount_min": "1000"},
        },
        {
            "id": "rule_b",
            "name": "Refunds go to a manager",
            "then": "review",
            "when": {"actions": ["money_out"]},
            "route": TO_MANAGER,
        },
    ]
    assert api.put("/routing", json=doc).status_code == 200
    assert mcp.preview_dispute_case(REFUND, 1500, "marco@client.com")["verdict"] == "DENY"
    # Only the name changes.
    mcp.save_rule(
        rule_id="rule_b",
        name="Refunds go to a manager first",
        then="review",
        actions=["money_out"],
        route=TO_MANAGER,
    )
    saved = api.get("/routing").json()["rules"]
    assert [r["id"] for r in saved] == ["rule_a", "rule_b"]
    assert saved[1]["name"] == "Refunds go to a manager first"
    assert mcp.preview_dispute_case(REFUND, 1500, "marco@client.com")["verdict"] == "DENY"
    # A position that is given is where it goes, and a new rule still goes to the top.
    mcp.save_rule(rule_id="rule_b", name="b", then="review", route=TO_MANAGER, position=0)
    assert [r["id"] for r in api.get("/routing").json()["rules"]] == ["rule_b", "rule_a"]
    mcp.save_rule(name="New", then="review")
    assert api.get("/routing").json()["rules"][0]["name"] == "New"


def test_editing_a_rule_through_mcp_keeps_it_off_or_observing(api):
    doc = api.get("/routing").json()
    doc["rules"] = [
        rule("Off", "deny", cond("amount", "gt", 5), id="rule_off", enabled=False),
        rule("Watching", "deny", cond("amount", "gt", 5), id="rule_watch", observe=True),
    ]
    assert api.put("/routing", json=doc).status_code == 200
    mcp.save_rule(rule_id="rule_off", name="Still off", then="deny", amount_min=5)
    mcp.save_rule(rule_id="rule_watch", name="Still watching", then="deny", amount_min=5)
    off, watching = api.get("/routing").json()["rules"]
    assert (off["name"], off["enabled"], off["observe"]) == ("Still off", False, False)
    assert (watching["name"], watching["enabled"], watching["observe"]) == (
        "Still watching",
        True,
        True,
    )
    # Said, they are what was said.
    mcp.save_rule(rule_id="rule_off", name="On", then="deny", amount_min=5, enabled=True)
    mcp.save_rule(rule_id="rule_watch", name="Decides", then="deny", amount_min=5, observe=False)
    off, watching = api.get("/routing").json()["rules"]
    assert off["enabled"] is True and watching["observe"] is False


# -- what the approver is shown ---------------------------------------------------------------


def test_the_dossier_counts_what_was_approved_not_what_was_asked(client):  # noqa: F811
    rules(client)
    register(client)
    first = sent(client, amount="900.00")
    less = say(client, first["id"], action="approve", approver="gui", amount="50")
    assert less.status_code == 202
    assert run_of(client, first["id"])["approved_amount"] == "50"
    second = sent(client, amount="800.00")
    dossier = client.get(f"/runs/{second['id']}/dossier").json()
    assert dossier["same_action"]["largest_approved"] == "50"
    assert "above_usual" in dossier["signals"]
    notes = client.get("/approvals/insights").json()["pending"][second["id"]]["notes"]
    assert "Larger than any you approved before (largest so far 50)." in notes


# -- the time to answer -----------------------------------------------------------------------


def test_each_step_of_a_routed_request_gets_the_whole_time_to_answer(locked):  # noqa: F811
    register(locked, headers=GUI)
    routed(locked, ONE_THEN_ONE)
    run = sent(locked, GUI, amount="1500.00")
    time.sleep(0.01)
    assert say(locked, run["id"], BIA, action="approve").status_code == 202
    after = run_of(locked, run["id"], GUI)
    assert after["status"] == "awaiting_approval" and len(after["approvals"]) == 1
    # As for a purchase or a support call, the next step starts its own clock.
    assert after["waiting_since"] > run["waiting_since"]


# -- previews ---------------------------------------------------------------------------------


def test_a_preview_refuses_a_request_that_follows_a_run_that_does_not_exist(client):  # noqa: F811
    register(client)
    body = {"agent": "payables", "summary": "x", "amount": "1", "recipient": "a@b.example"}
    first = sent(client)
    assert client.post("/requests/preview", json=body | {"follows": first["id"]}).status_code == 200
    for path in ("/requests", "/requests/preview"):
        resp = client.post(path, json=body | {"follows": "run_nope"})
        assert resp.status_code == 422
        assert resp.json()["detail"] == "The run this request says it follows does not exist"
