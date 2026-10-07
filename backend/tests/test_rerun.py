"""Sending a request again, as the same agent or another: a copy that always waits for a
person, and never for fewer people than the first one did."""

import json

import pytest

from app.service import RERUNS
from tests.test_answers import (
    ANA,
    BIA,
    GUI,
    LEO,
    RUI,
    TWO_THEN_ONE,
    locked,  # noqa: F401 - a fixture
    packet_verifies,
    payloads,
    purchase,
    refund,
    routed,
    run_of,
    say,
)
from tests.test_requests import (
    client,  # noqa: F401 - a fixture
    cond,
    events,
    key,
    register,
    rule,
    rules,
    sent,
)

COPIED = ("action", "summary", "amount", "currency", "counterparty", "message", "fields")
REPEAT = rule("Invoice already paid", "deny", cond("fields.invoice_number", "seen_before", True))
FINANCE_TWICE = [{"group": "Finance", "approvals": 2}]
CANNOT = "The person who sent a request again cannot be the one to approve it"
TOO_FEW = "The {} group has too few people left to approve this; hand it to another group."


def again(api, run_id, headers=None, **body):
    return api.post(f"/runs/{run_id}/again", json=body, headers=headers)


def copy(api, run_id, headers=None, **body):
    resp = again(api, run_id, headers, **body)
    assert resp.status_code == 201, resp.text
    return resp.json()


# -- the copy ---------------------------------------------------------------------------------


def test_a_request_sent_again_is_a_copy_that_waits_for_a_person(client):  # noqa: F811
    rules(client)
    register(client)
    first = sent(client, message="see attached", fields={"invoice_number": "INV-1", "po": "PO-7"})
    assert first["status"] == "completed" and first["decided_by"] == "rules"
    new = copy(client, first["id"], note="The bank bounced it", approver="gui")
    assert new["id"] != first["id"] and new["rerun_of"] == first["id"]
    assert new["kind"] == "request" and new["agent"] == "payables"
    assert {k: new[k] for k in COPIED} == {k: first[k] for k in COPIED}
    assert new["rerun_note"] == "The bank bounced it" and new["rerun_by"] == "gui"
    # The first went through alone. The copy never does: a person sent it, not the agent.
    assert new["status"] == "awaiting_approval" and new["decision"]["verdict"] == "ALLOW"
    assert new["routing"]["verdict"] == "REVIEW" and new["routing"]["route"] == []
    assert new["routing"]["reasons"] == [
        "Within what 'payables' may do alone.",
        "Sent again by gui: it waits for a person.",
    ]
    assert client.get(f"/runs/{new['id']}").json() == new
    log = events(client, new["id"])
    assert [e["type"] for e in log] == ["run_started", "request_decided", "approval_requested"]
    assert log[0]["payload"]["rerun_of"] == first["id"] and log[0]["payload"]["rerun_by"] == "gui"
    assert log[0]["payload"]["started_by"] == "gui"
    assert log[1]["payload"]["verdict"] == "REVIEW"
    # One that had finished is left as it was.
    assert run_of(client, first["id"]) == first
    assert "request_superseded" not in [e["type"] for e in events(client)]
    # Where nobody signs in, the body names who asks, and nothing is named by default.
    assert copy(client, first["id"])["rerun_by"] == "operator"
    assert say(client, new["id"], action="approve", approver="bia").status_code == 202
    assert run_of(client, new["id"])["status"] == "completed"


def test_running_a_completed_payment_again_is_what_the_duplicate_rule_catches(client):  # noqa: F811
    register(client)
    rules(client, REPEAT)
    paid = sent(client, fields={"invoice_number": "INV-1"})
    assert paid["status"] == "completed"
    new = copy(client, paid["id"])
    # A refusal by a rule stays a refusal.
    assert new["status"] == "denied" and "Invoice already paid" in new["reason"]
    assert new["decided_by"] == "rules" and new["rerun_of"] == paid["id"]
    assert run_of(client, paid["id"])["status"] == "completed"


def test_a_waiting_request_is_closed_before_its_replacement_is_judged(client):  # noqa: F811
    register(client)
    rules(client, REPEAT)
    waiting = sent(client, amount="900.00", fields={"invoice_number": "INV-2"})
    assert waiting["status"] == "awaiting_approval"
    # While it waits, a copy sent the ordinary way is a repeat.
    assert sent(client, amount="900.00", fields={"invoice_number": "INV-2"})["status"] == "denied"

    new = copy(client, waiting["id"], note="Asked twice by mistake", approver="gui")
    # Not a repeat of the very request it replaces, and waiting for a person all the same.
    assert new["status"] == "awaiting_approval" and new["approvals"] == []
    old = run_of(client, waiting["id"])
    assert old["status"] == "denied" and old["superseded_by"] == new["id"]
    assert old["reason"] == f"Replaced by a new request ({new['id']})."
    assert old["decided_by"] == "gui"
    log = events(client, waiting["id"])
    assert [e["type"] for e in log][-2:] == ["request_superseded", "run_finished"]
    assert log[-2]["payload"] == {
        "superseded_by": new["id"],
        "by": "gui",
        "note": "Asked twice by mistake",
    }
    assert log[-1]["payload"] == {"status": "denied", "reason": old["reason"]}
    assert [r["id"] for r in client.get("/approvals").json()] == [new["id"]]
    assert say(client, waiting["id"], action="approve").status_code == 409
    # The log puts the closing before the new request starts.
    order = [(e["type"], e["run_id"]) for e in events(client)]
    assert order.index(("run_finished", waiting["id"])) < order.index(("run_started", new["id"]))
    packet = packet_verifies(client, waiting["id"])
    assert packet["summary"] == {"status": "denied", "decisions": []}
    packet_verifies(client, new["id"])
    # Nobody refused the one that was replaced, so the dossier does not count it as a refusal.
    dossier = client.get(f"/runs/{new['id']}/dossier").json()
    assert waiting["id"] not in [row["run_id"] for row in dossier["related"]]
    assert dossier["same_action"]["rejected"] == 0


# -- no way past the approvers ----------------------------------------------------------------


def test_sent_again_as_an_agent_with_a_wider_limit_it_still_needs_the_same_people(locked):  # noqa: F811
    register(locked, headers=GUI)
    register(locked, "bulk", alone_below="100000", headers=GUI, name="Bulk payments")
    # Only payables is routed: on its own, a request of `bulk` would go through alone.
    routed(locked, FINANCE_TWICE)
    doc = locked.get("/routing", headers=GUI).json()
    both = [cond("amount", "gte", 1000), cond("agent", "is", "payables")]
    doc["rules"][0]["match"] = {"all": both}
    assert locked.put("/routing", json=doc, headers=GUI).status_code == 200
    assert sent(locked, GUI, agent="bulk", amount="1840.00")["status"] == "completed"

    run_id = sent(locked, GUI, amount="1840.00")["id"]
    assert say(locked, run_id, BIA, action="approve").status_code == 202
    new = copy(locked, run_id, LEO, agent="bulk")
    assert new["agent"] == "bulk" and new["decision"]["verdict"] == "ALLOW"
    assert new["status"] == "awaiting_approval" and new["approvals"] == []
    assert new["routing"]["route"] == FINANCE_TWICE and new["rerun_by"] == "leo"
    # Two of Finance are still needed, and Leo, who sent it again, is not one of them: the
    # copy is made and says that the group is now one short.
    assert new["routing"]["reasons"] == [
        "Within what 'bulk' may do alone.",
        "Sent again by leo: it waits for a person.",
        "It keeps the approvals the first request needed: Finance.",
        TOO_FEW.format("Finance"),
    ]
    assert new["reason"].endswith(TOO_FEW.format("Finance"))
    for other in (GUI, ANA):
        assert say(locked, new["id"], other, action="approve").status_code == 403
    mine = say(locked, new["id"], LEO, action="approve")
    assert mine.status_code == 403 and mine.json()["detail"] == CANNOT
    assert say(locked, new["id"], BIA, action="approve").status_code == 202
    assert run_of(locked, new["id"], GUI)["status"] == "awaiting_approval"
    assert say(locked, new["id"], LEO, action="approve").status_code == 403
    # He may hand the step on, to a group that has two people without him.
    short = say(locked, new["id"], LEO, action="forward", forward_to="Solo")
    assert short.status_code == 422
    assert say(locked, new["id"], LEO, action="forward", forward_to="Treasury").status_code == 202
    for person in (ANA, RUI):
        assert say(locked, new["id"], person, action="approve").status_code == 202
    done = run_of(locked, new["id"], GUI)
    assert done["status"] == "completed" and done["decided_by"] == "ana, rui"
    packet_verifies(locked, new["id"], GUI)


def test_the_copy_asks_for_everyone_either_route_names(locked):  # noqa: F811
    register(locked, headers=GUI)
    register(locked, "bulk", alone_below="100000", headers=GUI, name="Bulk payments")
    doc = locked.get("/routing", headers=GUI).json()
    doc["groups"] = [
        {"name": "Finance", "members": ["bia", "leo", "rui"]},
        {"name": "Treasury", "members": ["ana"]},
        {"name": "Managers", "members": ["gui"]},
    ]
    one, two = {"group": "Finance", "approvals": 1}, {"group": "Finance", "approvals": 2}
    managers, treasury = ({"group": g, "approvals": 1} for g in ("Managers", "Treasury"))
    doc["rules"] = [
        rule("Payables", "review", cond("agent", "is", "payables"), route=[one, managers]),
        rule("Bulk", "review", cond("agent", "is", "bulk"), route=[treasury, two]),
    ]
    assert locked.put("/routing", json=doc, headers=GUI).status_code == 200
    first = sent(locked, GUI)
    assert first["routing"]["route"] == [one, managers]
    new = copy(locked, first["id"], BIA, agent="bulk")
    # The first one's steps in their order, the larger count where both name a group, then
    # the step only the new judging asks for.
    assert new["routing"]["route"] == [two, managers, treasury]
    assert new["routing"]["rule"]["name"] == "Bulk"
    assert new["routing"]["reasons"][-1] == (
        "It keeps the approvals the first request needed: Finance, then Managers."
    )
    # A chain sheds nothing either: the copy of the copy starts from what the copy needed.
    assert say(locked, new["id"], LEO, action="approve").status_code == 202
    third = copy(locked, new["id"], BIA, agent="payables")
    assert third["routing"]["route"] == [two, managers, treasury] and third["approvals"] == []
    assert third["rerun_of"] == new["id"]
    assert TOO_FEW.format("Finance") not in third["routing"]["reasons"]
    assert say(locked, third["id"], BIA, action="approve").json()["detail"] == CANNOT
    for person in (LEO, RUI, GUI, ANA):
        assert say(locked, third["id"], person, action="approve").status_code == 202
    assert run_of(locked, third["id"], GUI)["decided_by"] == "leo, rui, gui, ana"


def test_a_forwarded_step_stays_forwarded_in_the_copy(locked):  # noqa: F811
    register(locked, headers=GUI)
    routed(locked, TWO_THEN_ONE)
    run_id = sent(locked, GUI, amount="1840.00")["id"]
    assert say(locked, run_id, BIA, action="forward", forward_to="Treasury").status_code == 202
    # Its step is Treasury's now: Finance can no longer close it either.
    assert again(locked, run_id, LEO).status_code == 403
    new = copy(locked, run_id, ANA)
    assert new["routing"]["route"] == [
        {"group": "Treasury", "approvals": 2},
        {"group": "Managers", "approvals": 1},
        {"group": "Finance", "approvals": 2},
    ]
    assert "forwards" not in new


def test_only_who_may_answer_a_waiting_request_sends_it_again(locked):  # noqa: F811
    register(locked, headers=GUI)
    routed(locked, TWO_THEN_ONE)
    asker = key(locked, "bot", ["requests:write", "requests:read"], GUI, agent="payables")
    decider = key(locked, "decider", ["decisions:write"], GUI)
    reader = key(locked, "reader", ["requests:read", "rules:read"], GUI)
    run_id = sent(locked, asker, amount="1840.00")["id"]
    assert say(locked, run_id, BIA, action="approve").status_code == 202

    # The agent's own key never, and nobody without a credential.
    assert again(locked, run_id).status_code == 401
    for other in (asker, reader):
        refused = again(locked, run_id, other)
        assert refused.status_code == 403 and "decisions:write" in refused.json()["detail"]
    # Not the manager's step, not someone who already answered, never a key; and the name in
    # the body is not who asks.
    for other in (GUI, ANA, BIA, decider):
        assert again(locked, run_id, other, approver="leo").status_code == 403
    waiting = run_of(locked, run_id, GUI)
    assert waiting["status"] == "awaiting_approval" and len(waiting["approvals"]) == 1
    assert "superseded_by" not in waiting and len(locked.get("/runs", headers=GUI).json()) == 1

    new = copy(locked, run_id, LEO, approver="gui")
    # The route starts over: the approval the old one had does not carry.
    assert new["status"] == "awaiting_approval" and new["approvals"] == []
    assert new["routing"]["route"] == TWO_THEN_ONE and "approved_amount" not in new
    assert new["rerun_by"] == "leo"
    assert events(locked, new["id"], GUI)[0]["payload"]["started_by"] == "leo"
    old = run_of(locked, run_id, GUI)
    assert old["status"] == "denied" and old["decided_by"] == "leo"
    assert say(locked, new["id"], GUI, action="approve").status_code == 403
    # The one that was replaced is not sent again: its copy is the request now.
    for other in (decider, GUI):
        replaced = again(locked, run_id, other)
        assert replaced.status_code == 409 and new["id"] in replaced.json()["detail"]
    # One that has finished is nobody's step: who may decide may send it again, and the copy
    # needs the same people whoever sent it.
    assert say(locked, new["id"], LEO, action="reject").status_code == 202
    done = copy(locked, new["id"], decider)
    assert done["rerun_by"] == "key:decider" and done["routing"]["route"] == TWO_THEN_ONE
    assert done["status"] == "awaiting_approval"
    assert copy(locked, new["id"], GUI)["routing"]["route"] == TWO_THEN_ONE
    for other in (asker, reader):
        assert again(locked, run_id, other).status_code == 403


def test_with_sign_in_off_sending_again_follows_what_an_approval_does(client):  # noqa: F811
    register(client, alone_below="5000")
    run_id = sent(client, amount="1840.00")["id"]  # the demo rule: two people of Finance
    for name in ({}, {"approver": "carla"}, {"approver": "key:bot"}):
        refused = again(client, run_id, **name)
        assert refused.status_code == 403 and "Finance" in refused.json()["detail"]
    assert run_of(client, run_id)["status"] == "awaiting_approval"
    new = copy(client, run_id, approver="bia")
    assert new["routing"]["route"] == FINANCE_TWICE and new["rerun_by"] == "bia"


def test_who_sent_a_request_again_is_not_the_one_person_who_approves_it(locked):  # noqa: F811
    register(locked, headers=GUI)
    rules(locked, headers=GUI)
    decider = key(locked, "decider", ["decisions:write"], GUI)
    first = sent(locked, GUI)
    assert first["status"] == "completed"
    new = copy(locked, first["id"], GUI)
    assert new["routing"]["route"] == [] and new["rerun_by"] == "gui"
    mine = say(locked, new["id"], GUI, action="approve")
    assert mine.status_code == 403 and mine.json()["detail"] == CANNOT
    assert say(locked, new["id"], GUI, action="approve", amount="1").status_code == 403
    assert run_of(locked, new["id"], GUI)["status"] == "awaiting_approval"
    assert say(locked, new["id"], BIA, action="approve").status_code == 202
    assert run_of(locked, new["id"], GUI)["decided_by"] == "bia"

    # A key that decides is held to the same.
    by_key = copy(locked, first["id"], decider)
    assert say(locked, by_key["id"], decider, action="approve").json()["detail"] == CANNOT
    # Gui made that key, so it is not his to approve either.
    assert say(locked, by_key["id"], GUI, action="approve").status_code == 403
    assert say(locked, by_key["id"], BIA, action="approve").status_code == 202
    # Saying no to one's own copy, or sending it back, is not approving it.
    third = copy(locked, first["id"], GUI)
    assert say(locked, third["id"], GUI, action="return", note="not needed").status_code == 202
    # Handing it to a group one belongs to does not make it one's own to approve either.
    doc = locked.get("/routing", headers=GUI).json()
    doc["groups"] = [{"name": "Managers", "members": ["gui", "rui"]}]
    assert locked.put("/routing", json=doc, headers=GUI).status_code == 200
    fourth = copy(locked, first["id"], GUI)
    assert (
        say(locked, fourth["id"], GUI, action="forward", forward_to="Managers").status_code == 202
    )
    assert say(locked, fourth["id"], GUI, action="approve").status_code == 403
    assert say(locked, fourth["id"], RUI, action="approve").status_code == 202


def test_one_of_a_group_cannot_bring_back_what_a_colleague_refused_and_approve_it(locked):  # noqa: F811
    register(locked, headers=GUI)
    routed(locked, [{"group": "Finance", "approvals": 1}])
    first = sent(locked, GUI, amount="1840.00")
    assert (
        say(locked, first["id"], LEO, action="reject", note="Not our supplier").status_code == 202
    )
    assert run_of(locked, first["id"], GUI)["status"] == "denied"
    new = copy(locked, first["id"], BIA)
    assert new["status"] == "awaiting_approval" and new["rerun_by"] == "bia"
    assert new["routing"]["route"] == [{"group": "Finance", "approvals": 1}]
    assert TOO_FEW.format("Finance") not in new["routing"]["reasons"]
    # In the group the step is for, and still not hers to approve: she sent it again.
    mine = say(locked, new["id"], BIA, action="approve")
    assert mine.status_code == 403 and mine.json()["detail"] == CANNOT
    assert say(locked, new["id"], BIA, action="approve", amount="1").status_code == 403
    assert run_of(locked, new["id"], GUI)["status"] == "awaiting_approval"
    # Nor by handing it to another group of hers.
    assert say(locked, new["id"], BIA, action="forward", forward_to="OnlyBia").status_code == 422
    assert say(locked, new["id"], LEO, action="approve").status_code == 202
    done = run_of(locked, new["id"], GUI)
    assert done["status"] == "completed" and done["decided_by"] == "leo"
    # She may still say no to her own copy.
    other = copy(locked, first["id"], BIA)
    assert say(locked, other["id"], BIA, action="reject").status_code == 202


def test_a_key_of_the_person_who_sent_it_again_is_that_person(locked):  # noqa: F811
    register(locked, headers=GUI)
    rules(locked, headers=GUI)
    first = sent(locked, GUI)
    mine = key(locked, "gui-bot", ["decisions:write"], GUI)
    theirs = key(locked, "bia-bot", ["decisions:write"], BIA)
    # Sent again by the person, approved with a key that person made: one person all the same.
    new = copy(locked, first["id"], GUI)
    refused = say(locked, new["id"], mine, action="approve")
    assert refused.status_code == 403 and refused.json()["detail"] == CANNOT
    assert say(locked, new["id"], theirs, action="approve").status_code == 202
    # And the other way round: sent again with the key, approved by who made it.
    other = copy(locked, first["id"], mine)
    assert other["rerun_by"] == "key:gui-bot"
    assert say(locked, other["id"], GUI, action="approve").json()["detail"] == CANNOT
    assert say(locked, other["id"], BIA, action="approve").status_code == 202


def test_who_sent_a_copy_stays_that_person_when_the_key_is_revoked_and_its_name_reused(locked):  # noqa: F811
    register(locked, headers=GUI)
    rules(locked, headers=GUI)
    first = sent(locked, GUI)
    mine = key(locked, "bot", ["decisions:write"], GUI)
    new = copy(locked, first["id"], mine)
    assert new["rerun_by"] == "key:bot"
    # The key is revoked and someone else makes one with its name: the copy was still sent by
    # the first person, who cannot approve it with their own code.
    made = [k for k in locked.get("/keys", headers=GUI).json() if k["name"] == "bot"]
    assert locked.delete(f"/keys/{made[0]['id']}", headers=GUI).status_code in (200, 204)
    key(locked, "bot", ["decisions:write"], BIA)
    refused = say(locked, new["id"], GUI, action="approve")
    assert refused.status_code == 403 and refused.json()["detail"] == CANNOT
    assert say(locked, new["id"], BIA, action="approve").status_code == 202


def test_with_sign_in_off_nobody_is_told_apart_so_the_copy_is_not_held_to_who_sent_it(client):  # noqa: F811
    register(client, alone_below="5000")
    run_id = sent(client, amount="1840.00")["id"]
    new = copy(client, run_id, approver="bia")
    assert TOO_FEW.format("Finance") not in new["routing"]["reasons"]
    assert say(client, new["id"], action="approve", approver="bia").status_code == 202
    assert say(client, new["id"], action="approve", approver="leo").status_code == 202
    assert run_of(client, new["id"])["status"] == "completed"


def test_a_request_sent_again_is_judged_as_things_are_now(client):  # noqa: F811
    rules(client)
    register(client, alone_below="500")
    alone = sent(client, amount="100.00")
    approved = sent(client, amount="900.00")
    say(client, approved["id"], action="approve", approver="gui")
    assert run_of(client, approved["id"])["status"] == "completed"
    # A yes a person gave once is not a yes to the copy.
    new = copy(client, approved["id"])
    assert new["status"] == "awaiting_approval" and new["decided_by"] == ""
    assert "above what 'payables' may do alone" in new["reason"]
    # The limit as it is now is what the copy is held against.
    register(client, alone_below="50")
    assert copy(client, alone["id"])["decision"]["verdict"] == "REVIEW"
    # And a saved rule that cannot be read holds it like any other request.
    register(client, alone_below="500")
    broken = rule("From before", "deny", cond("no.such.field", "is", "x")) | {"id": "rule_old"}
    doc = client.get("/routing").json() | {"rules": [broken]}
    client.app.state.runtime.store.set_config("routing", json.dumps(doc))
    held = copy(client, alone["id"])
    assert held["status"] == "awaiting_approval" and "could not be read" in held["reason"]


def test_a_request_is_sent_again_as_another_agent(client):  # noqa: F811
    rules(client)
    register(client, alone_below="500")
    register(client, "treasury", alone_below="5000", name="Treasury", currency="EUR")
    register(client, "bulk", alone_below="5000", name="Bulk payments")
    first = sent(client, amount="900.00")
    assert first["status"] == "awaiting_approval"
    new = copy(client, first["id"], agent="bulk")
    # Judged by the limit of the agent it is sent as, and waiting all the same.
    assert new["agent"] == "bulk" and new["decision"]["verdict"] == "ALLOW"
    assert new["status"] == "awaiting_approval"
    assert run_of(client, first["id"])["superseded_by"] == new["id"]
    # What was asked stays what it was, currency included.
    other = copy(client, new["id"], agent="treasury")
    assert other["currency"] == "USD" and "limits are in EUR" in other["reason"]
    for nobody in ("nobody", "support", "buyer"):
        resp = again(client, first["id"], agent=nobody)
        assert resp.status_code == 404 and "Register it first" in resp.json()["detail"]
    kept = sent(client, amount="900.00")
    client.delete("/agents/payables")
    assert again(client, kept["id"]).status_code == 404
    assert again(client, kept["id"], agent="bulk").status_code == 201
    # The first one was replaced, and is not sent again as any agent.
    assert again(client, first["id"], agent="bulk").status_code == 409


@pytest.mark.parametrize(
    "body",
    [
        {"approved": True},
        {"note": "x" * 501},
        {"agent": ""},
        {"agent": "x" * 41},
        {"amount": 1},
        {"approver": ""},
        {"approver": "x" * 81},
    ],
)
def test_a_body_that_does_not_fit_sends_nothing_again(client, body):  # noqa: F811
    rules(client)
    register(client)
    run = sent(client)
    assert again(client, run["id"], **body).status_code == 422
    assert len(client.get("/runs").json()) == 1


def test_only_a_request_of_a_registered_agent_is_sent_again(client):  # noqa: F811
    assert again(client, "run_nope").status_code == 404
    for run in (refund(client), purchase(client)):
        resp = again(client, run["id"])
        assert resp.status_code == 409 and "registered agent" in resp.json()["detail"]
        assert run_of(client, run["id"])["status"] == "awaiting_approval"


def test_a_request_is_sent_again_five_times_and_no_more(client):  # noqa: F811
    rules(client)
    register(client)
    run = sent(client)
    assert RERUNS == 5
    made = [again(client, run["id"]) for _ in range(RERUNS)]
    assert [r.status_code for r in made] == [201] * RERUNS
    sixth = again(client, run["id"])
    assert sixth.status_code == 409 and "5 times" in sixth.json()["detail"]
    assert len(client.get("/runs").json()) == 1 + RERUNS
    # The count is per request: a copy has its own.
    assert again(client, made[0].json()["id"]).status_code == 201


def test_a_copy_names_the_run_the_original_followed_and_reports_no_cost(client):  # noqa: F811
    rules(client)
    register(client)
    order = sent(client, summary="Order 40 chairs", amount="90.00")
    usage = {"model": "tiny", "input_tokens": 10, "output_tokens": 2}
    payment = sent(client, follows=order["id"], usage=usage)
    new = copy(client, payment["id"])
    assert new["follows"] == order["id"] and "usage" not in new
    assert payloads(client, new["id"], "run_started")[0]["follows"] == order["id"]
