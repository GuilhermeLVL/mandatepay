"""More answers than yes and no: send it back, hand it to another group, approve for less."""

import csv
import io
import time

import pytest
from fastapi.testclient import TestClient

from app import routing
from app.config import Settings
from app.main import create_app
from tests.test_requests import (
    client,  # noqa: F401 - a fixture
    cond,
    events,
    key,
    register,
    rule,
    rules,
    sent,
    types,
)

PEOPLE = ("gui", "bia", "leo", "ana", "rui")
CODE = {name: {"Authorization": f"Bearer code-{name}"} for name in PEOPLE}
GUI, BIA, LEO, ANA, RUI = (CODE[name] for name in PEOPLE)
GROUPS = [
    {"name": "Finance", "members": ["bia", "leo"]},
    {"name": "Treasury", "members": ["ana", "rui"]},
    {"name": "Managers", "members": ["gui"]},
    {"name": "Solo", "members": ["ana"]},
    {"name": "Mixed", "members": ["bia", "ana"]},
    {"name": "OnlyBia", "members": ["bia"]},
]
DONE = ("completed", "denied", "failed", "paid")
TWO_THEN_ONE = [{"group": "Finance", "approvals": 2}, {"group": "Managers", "approvals": 1}]
ONE_THEN_ONE = [{"group": "Finance", "approvals": 1}, {"group": "Managers", "approvals": 1}]


def settings_for(data_dir, signed_in=True):
    approvers = ",".join(f"{name}:code-{name}" for name in PEOPLE) if signed_in else ""
    return Settings(_env_file=None, data_dir=data_dir, payment_gateway="mock", approvers=approvers)


@pytest.fixture
def locked(tmp_path):
    with TestClient(create_app(settings_for(tmp_path))) as api:
        yield api


def routed(api, route, headers=GUI, **when):
    """Groups of five people, and one rule that sends every big request down `route`."""
    doc = api.get("/routing", headers=headers).json()
    doc["groups"] = GROUPS
    doc["rules"] = [rule("Big ones", "review", cond("amount", "gte", 1000), route=route, **when)]
    resp = api.put("/routing", json=doc, headers=headers)
    assert resp.status_code == 200, resp.text


def say(api, run_id, headers=None, **body):
    return api.post(f"/approvals/{run_id}", json=body, headers=headers)


def run_of(api, run_id, headers=None):
    return api.get(f"/runs/{run_id}", headers=headers).json()


def wait_for(api, run_id, *statuses, headers=None, approvals=None):
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        run = run_of(api, run_id, headers)
        if run["status"] in statuses and approvals in (None, len(run.get("approvals") or [])):
            return run
        time.sleep(0.05)
    raise AssertionError(f"run stuck in {run['status']}")


def refund(api, amount="1500", customer="marco@client.com", headers=None):
    """A support refund. The demo rules send 1500 for this customer to two people of Finance."""
    custom = {"dispute_amount": amount, "customer_email": customer, "accept_dispute": True}
    body = {"task": "Hello, my order never arrived. Could you refund it?", "custom": custom}
    resp = api.post("/toolkit/runs", json=body, headers=headers)
    assert resp.status_code == 202, resp.text
    return wait_for(api, resp.json()["id"], "awaiting_approval", headers=headers)


def purchase(api, headers=None, route=None):
    """A purchase that waits for a person, down `route` when one is given."""
    if route is not None:
        doc = api.get("/routing", headers=headers).json()
        to_people = {"name": "Every payment", "when": {"actions": ["payment"]}, "then": "review"}
        doc["rules"].insert(0, to_people | {"route": route})
        assert api.put("/routing", json=doc, headers=headers).status_code == 200
    mandate_id = api.get("/mandates", headers=headers).json()[0]["id"]
    body = {"task": "t", "mandate_id": mandate_id, "scenario": "needs_approval"}
    resp = api.post("/agent/runs", json=body, headers=headers)
    assert resp.status_code == 202, resp.text
    return wait_for(api, resp.json()["id"], "awaiting_approval", headers=headers)


def payloads(api, run_id, kind, headers=None):
    return [e["payload"] for e in events(api, run_id, headers) if e["type"] == kind]


def packet_verifies(api, run_id, headers=None):
    packet = api.get(f"/runs/{run_id}/evidence", headers=headers).json()
    verdict = api.post("/evidence/verify", json=packet, headers=headers).json()
    assert verdict == {"valid": True, "signed_by_this_server": True, "problems": []}
    assert api.get("/audit/verify", headers=headers).json()["valid"] is True
    return packet


# -- the body ---------------------------------------------------------------------------------


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"action": "approve", "approved": False},
        {"action": "reject", "approved": True},
        {"action": "return", "approved": True, "note": "fix it"},
        {"action": "forward", "approved": True, "forward_to": "Finance"},
        {"action": "return"},
        {"action": "return", "note": "   "},
        {"action": "return", "note": "x" * 501},
        {"action": "forward"},
        {"action": "forward", "forward_to": ""},
        {"action": "forward", "forward_to": "x" * 61},
        {"action": "forward", "forward_to": "Finance", "note": "x" * 501},
        {"action": "approve", "forward_to": "Finance"},
        {"approved": True, "forward_to": "Finance"},
        {"action": "reject", "amount": "5"},
        {"action": "return", "note": "fix it", "amount": "5"},
        {"action": "forward", "forward_to": "Finance", "amount": "5"},
        {"approved": False, "amount": "5"},
        {"action": "approve", "amount": "0"},
        {"action": "approve", "amount": "-5"},
        {"action": "approve", "amount": "a little"},
        {"action": "approve", "amount": "1.00001"},
        {"action": "escalate"},
    ],
)
def test_an_answer_that_contradicts_itself_is_refused_and_nothing_changes(client, body):  # noqa: F811
    rules(client)
    register(client)
    run = sent(client, amount="900.00")
    assert say(client, run["id"], **body).status_code == 422
    assert run_of(client, run["id"]) == run


def test_an_action_alone_says_yes_or_no_and_the_old_body_still_works(client):  # noqa: F811
    rules(client)
    register(client)
    yes, no, old, agreeing = (sent(client, amount="900.00")["id"] for _ in range(4))
    resp = say(client, yes, action="approve", approver="gui")
    assert resp.status_code == 202 and resp.json() == {"run_id": yes, "approved": True}
    assert run_of(client, yes)["status"] == "completed"
    resp = say(client, no, action="reject", approver="gui", note="no")
    assert resp.json() == {"run_id": no, "approved": False}
    done = run_of(client, no)
    assert done["status"] == "denied" and done["reason"] == "Rejected by gui. no"
    assert "returned" not in done
    assert say(client, old, approved=True, approver="gui", note="").status_code == 202
    assert run_of(client, old)["approvals"] == [{"approved": True, "approver": "gui", "note": ""}]
    assert say(client, agreeing, action="approve", approved=True).status_code == 202


# -- sent back --------------------------------------------------------------------------------


def test_a_request_sent_back_ends_as_a_no_that_says_what_to_fix(client):  # noqa: F811
    register(client)
    twice = rule("Invoice already paid", "deny", cond("fields.invoice_number", "seen_before", True))
    rules(client, twice)
    run = sent(client, amount="900.00", fields={"invoice_number": "INV-9"})
    resp = say(client, run["id"], action="return", approver="gui", note=" Wrong cost centre ")
    assert resp.status_code == 202
    assert resp.json() == {"run_id": run["id"], "approved": False, "action": "return"}
    done = run_of(client, run["id"])
    assert done["status"] == "denied" and done["returned"] is True
    assert done["decided_by"] == "gui" and done["reason"] == "Sent back by gui: Wrong cost centre"
    assert done["approvals"][-1]["returned"] is True and done["approvals"][-1]["approved"] is False
    log = events(client, run["id"])
    assert [e["type"] for e in log][-2:] == ["request_reviewed", "run_finished"]
    assert log[-2]["payload"] == {
        "approved": False,
        "approver": "gui",
        "note": " Wrong cost centre ",
        "returned": True,
    }
    assert log[-1]["payload"] == {"status": "denied", "reason": done["reason"]}
    assert say(client, run["id"], action="approve").status_code == 409
    # Asking again after fixing it is not a repeat of what was sent back.
    fixed = sent(client, amount="900.00", fields={"invoice_number": "INV-9"})
    assert fixed["status"] == "awaiting_approval"
    [decision] = packet_verifies(client, run["id"])["summary"]["decisions"]
    assert decision["returned"] is True and decision["approved"] is False


def test_only_who_the_step_is_for_sends_a_request_back(locked):
    register(locked, headers=GUI)
    routed(locked, TWO_THEN_ONE)
    asker = key(locked, "bot", ["requests:write", "requests:read"], GUI, agent="payables")
    decider = key(locked, "decider", ["decisions:write"], GUI)
    run_id = sent(locked, asker, amount="1840.00")["id"]
    back = {"action": "return", "note": "fix it"}
    assert say(locked, run_id, **back).status_code == 401
    assert say(locked, run_id, GUI, **back).status_code == 403
    assert say(locked, run_id, asker, **back).status_code == 403
    assert say(locked, run_id, decider, **back).status_code == 403
    assert run_of(locked, run_id, GUI)["status"] == "awaiting_approval"
    assert say(locked, run_id, BIA, action="approve").status_code == 202
    # The name in the body is not who answers.
    assert say(locked, run_id, LEO, approver="gui", **back).status_code == 202
    done = run_of(locked, run_id, GUI)
    assert done["status"] == "denied" and done["returned"] is True
    assert done["reason"] == "Sent back by leo: fix it"


def test_a_support_refund_sent_back_is_not_carried_out(client):  # noqa: F811
    run_id = refund(client)["id"]
    assert say(client, run_id, action="return", approver="ana", note="x").status_code == 403
    assert say(client, run_id, action="approve", approver="bia").status_code == 202
    wait_for(client, run_id, "awaiting_approval", approvals=1)
    resp = say(client, run_id, action="return", approver="leo", note="Ask for the tracking number")
    assert resp.status_code == 202 and resp.json()["action"] == "return"
    done = wait_for(client, run_id, *DONE)
    assert done["status"] == "denied" and done["returned"] is True
    assert done["reason"] == "Sent back by leo: Ask for the tracking number"
    assert done["results"][-1]["outcome"] == "rejected" and done["results"][-1]["returned"] is True
    kinds = types(client, run_id)
    assert "tool_call_executed" not in kinds[kinds.index("approval_requested") :]
    [reviewed] = payloads(client, run_id, "tool_call_reviewed")
    assert reviewed["returned"] is True and reviewed["approved"] is False
    assert reviewed["approver"] == "leo"
    assert payloads(client, run_id, "tool_call_blocked")[-1]["returned"] is True
    [decision] = packet_verifies(client, run_id)["summary"]["decisions"]
    assert decision["returned"] is True and decision["approver"] == "leo"


def test_a_plain_refusal_of_a_support_refund_carries_no_flag(client):  # noqa: F811
    run_id = refund(client)["id"]
    assert say(client, run_id, approved=False, approver="bia", note="no").status_code == 202
    done = wait_for(client, run_id, *DONE)
    assert done["status"] == "denied" and "returned" not in done
    assert "returned" not in payloads(client, run_id, "tool_call_reviewed")[-1]


def test_a_purchase_sent_back_is_not_paid(client):  # noqa: F811
    run_id = purchase(client)["id"]
    resp = say(client, run_id, action="return", approver="gui", note="Take the monthly plan")
    assert resp.status_code == 202
    done = wait_for(client, run_id, *DONE)
    assert done["status"] == "denied" and done["returned"] is True
    assert done["reason"] == "Sent back by gui: Take the monthly plan"
    assert "receipt" not in done and "payment_executed" not in types(client, run_id)
    [decision] = payloads(client, run_id, "human_decision")
    assert decision == {
        "approved": False,
        "approver": "gui",
        "note": "Take the monthly plan",
        "returned": True,
    }
    blocked = payloads(client, run_id, "payment_blocked")[-1]
    assert blocked == {"reason": done["reason"], "returned": True}
    [shown] = packet_verifies(client, run_id)["summary"]["decisions"]
    assert shown["returned"] is True


def test_a_refused_purchase_names_who_refused_it_not_who_approved_before(client):  # noqa: F811
    run_id = purchase(client, route=[{"group": "Finance", "approvals": 2}])["id"]
    assert say(client, run_id, approved=True, approver="bia").status_code == 202
    wait_for(client, run_id, "awaiting_approval", approvals=1)
    assert say(client, run_id, approved=False, approver="leo", note="too much").status_code == 202
    done = wait_for(client, run_id, *DONE)
    assert done["status"] == "denied" and done["reason"] == "Rejected by leo. too much"
    assert "returned" not in done


# -- handed to another group ------------------------------------------------------------------


def test_a_step_is_forwarded_and_only_the_new_group_can_fill_it(locked):
    register(locked, headers=GUI)
    routed(locked, TWO_THEN_ONE)
    asker = key(locked, "bot", ["requests:write", "requests:read"], GUI, agent="payables")
    decider = key(locked, "decider", ["decisions:write"], GUI)
    run_id = sent(locked, asker, amount="1840.00")["id"]
    on = {"action": "forward", "forward_to": "Treasury"}

    # Not the manager's step, and never a key's.
    assert say(locked, run_id, **on).status_code == 401
    assert say(locked, run_id, GUI, **on).status_code == 403
    assert say(locked, run_id, ANA, **on).status_code == 403
    assert say(locked, run_id, asker, **on).status_code == 403
    assert say(locked, run_id, decider, **on).status_code == 403
    assert say(locked, run_id, BIA, action="approve").status_code == 202
    assert say(locked, run_id, BIA, **on).status_code == 403  # already answered this request

    # A group that exists, is another one, and has the two people the step asks for.
    for group, why in (("Nobody", "no group"), ("Finance", "already"), ("Solo", "would need 2")):
        bad = say(locked, run_id, LEO, action="forward", forward_to=group)
        assert bad.status_code == 422 and why in bad.json()["detail"], bad.text
    before = run_of(locked, run_id, GUI)
    assert before["status"] == "awaiting_approval"
    assert [a["approver"] for a in before["approvals"]] == ["bia"] and "forwards" not in before

    resp = say(locked, run_id, LEO, note="Treasury owns this supplier", **on)
    assert resp.status_code == 202
    assert resp.json() == {"run_id": run_id, "approved": False, "action": "forward"}
    run = run_of(locked, run_id, GUI)
    assert run["status"] == "awaiting_approval" and run["approvals"] == []
    assert run["routing"]["route"] == [
        {"group": "Treasury", "approvals": 2},
        {"group": "Managers", "approvals": 1},
    ]
    assert run["waiting_since"] > before["waiting_since"]
    [handed] = run["forwards"]
    entry = {
        "from": "Finance",
        "to": "Treasury",
        "by": "leo",
        "note": "Treasury owns this supplier",
        "discarded": ["bia"],
    }
    assert handed == entry | {"step": 0, "at": handed["at"]}
    log = events(locked, run_id, GUI)
    assert [e["type"] for e in log][-2:] == ["approval_forwarded", "approval_requested"]
    assert log[-2]["payload"] == entry
    assert [r["id"] for r in locked.get("/approvals", headers=GUI).json()] == [run_id]

    # The old group is out, and the step still takes two different people.
    for old in (BIA, LEO):
        refused = say(locked, run_id, old, action="approve")
        assert refused.status_code == 403 and "Treasury" in refused.json()["detail"]
    assert say(locked, run_id, GUI, action="approve").status_code == 403
    assert say(locked, run_id, ANA, action="approve").status_code == 202
    assert say(locked, run_id, ANA, action="approve").status_code == 403
    assert run_of(locked, run_id, GUI)["status"] == "awaiting_approval"
    assert say(locked, run_id, RUI, action="approve").status_code == 202
    # No step was skipped: the managers' one is still to come.
    assert run_of(locked, run_id, GUI)["status"] == "awaiting_approval"
    assert say(locked, run_id, RUI, action="approve").status_code == 403
    assert say(locked, run_id, GUI, action="approve").status_code == 202
    done = run_of(locked, run_id, GUI)
    assert done["status"] == "completed" and done["decided_by"] == "ana, rui, gui"
    steps = payloads(locked, run_id, "approval_recorded", GUI)
    assert [(s["approver"], s["group"]) for s in steps] == [
        ("bia", "Finance"),
        ("ana", "Treasury"),
        ("rui", "Treasury"),
        ("gui", "Managers"),
    ]
    packet = packet_verifies(locked, run_id, GUI)
    assert "approval_forwarded" in [e["type"] for e in packet["events"]]
    assert packet["run"]["forwards"] == [handed]


def test_forwarding_a_later_step_keeps_what_the_earlier_ones_got(locked):
    register(locked, headers=GUI)
    routed(locked, ONE_THEN_ONE)
    run_id = sent(locked, GUI, amount="1840.00")["id"]
    assert say(locked, run_id, BIA, action="approve").status_code == 202
    # Nobody answers twice: a group whose only member already approved cannot take the step.
    alone = say(locked, run_id, GUI, action="forward", forward_to="OnlyBia")
    assert alone.status_code == 422 and "0 people" in alone.json()["detail"]
    assert say(locked, run_id, GUI, action="forward", forward_to="Mixed").status_code == 202
    run = run_of(locked, run_id, GUI)
    assert [a["approver"] for a in run["approvals"]] == ["bia"]
    assert run["routing"]["route"] == [
        {"group": "Finance", "approvals": 1},
        {"group": "Mixed", "approvals": 1},
    ]
    assert run["forwards"][0]["step"] == 1 and run["forwards"][0]["discarded"] == []
    assert payloads(locked, run_id, "approval_forwarded", GUI)[0]["from"] == "Managers"
    assert say(locked, run_id, GUI, action="approve").status_code == 403
    assert say(locked, run_id, BIA, action="approve").status_code == 403
    assert say(locked, run_id, ANA, action="approve").status_code == 202
    done = run_of(locked, run_id, GUI)
    assert done["status"] == "completed" and done["decided_by"] == "bia, ana"


def test_a_step_is_forwarded_three_times_and_no_more(locked):
    register(locked, headers=GUI)
    routed(locked, [{"group": "Finance", "approvals": 1}])
    run_id = sent(locked, GUI, amount="1840.00")["id"]
    assert routing.FORWARDS_PER_STEP == 3
    hops = (("Treasury", BIA), ("Finance", ANA), ("Treasury", LEO))
    for group, person in hops:
        assert say(locked, run_id, person, action="forward", forward_to=group).status_code == 202
    fourth = say(locked, run_id, RUI, action="forward", forward_to="Finance")
    assert fourth.status_code == 409 and "3 times" in fourth.json()["detail"]
    run = run_of(locked, run_id, GUI)
    assert run["status"] == "awaiting_approval" and len(run["forwards"]) == 3
    assert run["routing"]["route"] == [{"group": "Treasury", "approvals": 1}]
    assert [e["type"] for e in events(locked, run_id, GUI)].count("approval_forwarded") == 3
    # It can still be decided.
    assert say(locked, run_id, RUI, action="approve").status_code == 202
    assert run_of(locked, run_id, GUI)["status"] == "completed"
    assert say(locked, run_id, ANA, action="forward", forward_to="Finance").status_code == 409


def test_a_request_anyone_could_answer_is_forwarded_to_a_group(client):  # noqa: F811
    rules(client)
    register(client)
    run = sent(client, amount="900.00")
    assert run["routing"]["route"] == []
    # With sign-in off the name in the body is who answers, as it is for an approval.
    resp = say(client, run["id"], action="forward", forward_to="Managers", approver="zed")
    assert resp.status_code == 202
    waiting = run_of(client, run["id"])
    assert waiting["routing"]["route"] == [{"group": "Managers", "approvals": 1}]
    [entry] = payloads(client, run["id"], "approval_forwarded")
    assert entry == {"from": None, "to": "Managers", "by": "zed", "note": "", "discarded": []}
    refused = say(client, run["id"], action="approve", approver="zed")
    assert refused.status_code == 403 and "Managers" in refused.json()["detail"]
    assert say(client, run["id"], action="approve", approver="carla").status_code == 202
    assert run_of(client, run["id"])["status"] == "completed"


def test_forwarding_announces_the_request_again(client):  # noqa: F811
    announced = []

    async def notifier(payload):
        announced.append(payload)
        return True

    client.app.state.runtime.notifier = notifier
    register(client, alone_below="5000")
    run_id = sent(client, amount="1840.00")["id"]
    assert say(client, run_id, action="approve", approver="bia").status_code == 202
    resp = say(client, run_id, action="forward", forward_to="Support", approver="leo")
    assert resp.status_code == 202
    deadline = time.monotonic() + 3
    while len(announced) < 2 and time.monotonic() < deadline:
        time.sleep(0.05)
    assert ["Finance" in n["text"] for n in announced] == [True, False]
    assert "Support" in announced[1]["text"] and announced[1]["run_id"] == run_id
    assert announced[1]["route"] == [{"group": "Support", "approvals": 2}]


def test_a_forwarded_request_is_still_forwarded_after_a_restart(tmp_path):
    with TestClient(create_app(settings_for(tmp_path))) as first:
        register(first, headers=GUI)
        routed(first, TWO_THEN_ONE)
        run_id = sent(first, GUI, amount="1840.00")["id"]
        assert say(first, run_id, BIA, action="forward", forward_to="Treasury").status_code == 202
    with TestClient(create_app(settings_for(tmp_path))) as second:
        run = run_of(second, run_id, GUI)
        assert run["status"] == "awaiting_approval"
        assert run["routing"]["route"][0] == {"group": "Treasury", "approvals": 2}
        assert say(second, run_id, BIA, action="approve").status_code == 403
        assert say(second, run_id, LEO, action="approve").status_code == 403
        for person in (ANA, RUI, GUI):
            assert say(second, run_id, person, action="approve").status_code == 202
        assert run_of(second, run_id, GUI)["status"] == "completed"
        assert second.get("/audit/verify", headers=GUI).json()["valid"] is True


def test_a_forwarded_support_refund_runs_only_after_the_new_group_approves(client):  # noqa: F811
    run_id = refund(client)["id"]
    on = {"action": "forward", "forward_to": "Support"}
    assert say(client, run_id, approver="carla", **on).status_code == 403
    assert (
        say(client, run_id, approver="bia", forward_to="Managers", action="forward").status_code
        == 422
    )
    assert say(client, run_id, approver="bia", action="approve").status_code == 202
    wait_for(client, run_id, "awaiting_approval", approvals=1)
    assert (
        say(client, run_id, approver="leo", note="Support knows the case", **on).status_code == 202
    )
    run = wait_for(client, run_id, "awaiting_approval", approvals=0)
    assert run["current"]["routing"]["route"] == [{"group": "Support", "approvals": 2}]
    assert run["forwards"][0]["discarded"] == ["bia"] and run["forwards"][0]["from"] == "Finance"
    log = events(client, run_id)
    assert [e["type"] for e in log][-2:] == ["approval_forwarded", "approval_requested"]
    assert log[-2]["payload"] == {
        "from": "Finance",
        "to": "Support",
        "by": "leo",
        "note": "Support knows the case",
        "discarded": ["bia"],
    }
    assert "tool_call_executed" not in [e["type"] for e in log]

    # The old group can no longer approve, and one of the new group is not enough.
    for old in ("bia", "leo"):
        refused = say(client, run_id, approver=old, action="approve")
        assert refused.status_code == 403 and "Support" in refused.json()["detail"]
    assert say(client, run_id, approver="ana", action="approve").status_code == 202
    waiting = wait_for(client, run_id, "awaiting_approval", approvals=1)
    assert "tool_call_executed" not in types(client, run_id)
    assert [a["approver"] for a in waiting["approvals"]] == ["ana"]
    assert say(client, run_id, approver="ana", action="approve").status_code == 403
    assert say(client, run_id, approver="rui", action="approve").status_code == 202
    done = wait_for(client, run_id, *DONE)
    assert done["status"] == "completed" and done["decided_by"] == "ana, rui"
    assert done["results"][-1]["outcome"] == "executed"
    steps = payloads(client, run_id, "approval_recorded")
    assert [(s["approver"], s["group"]) for s in steps] == [
        ("bia", "Finance"),
        ("ana", "Support"),
        ("rui", "Support"),
    ]
    [reviewed] = payloads(client, run_id, "tool_call_reviewed")
    assert reviewed["approver"] == "ana, rui" and reviewed["approved"] is True
    packet_verifies(client, run_id)


def test_a_forwarded_support_call_survives_a_restart_and_is_bounded(tmp_path):
    settings = settings_for(tmp_path, signed_in=False)
    with TestClient(create_app(settings)) as first:
        # An order, whose simulated record a restart does not lose as it does a dispute's.
        doc = first.get("/routing").json()
        orders = {"name": "Orders", "when": {"actions": ["customer_facing"]}, "then": "review"}
        doc["rules"].insert(0, orders | {"route": [{"group": "Finance", "approvals": 1}]})
        assert first.put("/routing", json=doc).status_code == 200
        started = first.post("/toolkit/runs", json={"task": "t", "scenario": "order"})
        run_id = wait_for(first, started.json()["id"], "awaiting_approval")["id"]
        hops = (("Support", "bia"), ("Managers", "ana"), ("Finance", "carla"))
        for count, (group, person) in enumerate(hops, start=1):
            resp = say(first, run_id, approver=person, action="forward", forward_to=group)
            assert resp.status_code == 202
            deadline = time.monotonic() + 10
            while len(run_of(first, run_id).get("forwards") or []) < count:
                assert time.monotonic() < deadline
                time.sleep(0.05)
            wait_for(first, run_id, "awaiting_approval")
        fourth = say(first, run_id, approver="leo", action="forward", forward_to="Support")
        assert fourth.status_code == 409
    with TestClient(create_app(settings)) as second:
        run = run_of(second, run_id)
        assert run["status"] == "awaiting_approval" and len(run["forwards"]) == 3
        assert run["current"]["routing"]["route"] == [{"group": "Finance", "approvals": 1}]
        # Back with Finance, but not with the one of them who handed it on.
        handed = say(second, run_id, approver="bia", action="approve")
        assert handed.status_code == 403 and "handed this step on" in handed.json()["detail"]
        assert say(second, run_id, approver="ana", action="approve").status_code == 403
        assert say(second, run_id, approver="leo", action="approve").status_code == 202
        done = wait_for(second, run_id, *DONE)
        assert done["status"] == "completed", done.get("reason")
        assert done["results"] == [done["results"][0] | {"outcome": "executed"}]
        assert second.get("/audit/verify").json()["valid"] is True


def test_a_forwarded_purchase_is_paid_only_after_the_new_group_approves(client):  # noqa: F811
    run_id = purchase(client, route=[{"group": "Finance", "approvals": 2}])["id"]
    on = {"action": "forward", "forward_to": "Support"}
    assert say(client, run_id, approver="ana", **on).status_code == 403
    assert say(client, run_id, approver="bia", action="approve").status_code == 202
    wait_for(client, run_id, "awaiting_approval", approvals=1)
    assert (
        say(client, run_id, approver="leo", action="forward", forward_to="Managers").status_code
        == 422
    )
    assert say(client, run_id, approver="leo", **on).status_code == 202
    run = wait_for(client, run_id, "awaiting_approval", approvals=0)
    assert run["routing"]["route"] == [{"group": "Support", "approvals": 2}]
    assert run["forwards"][0]["discarded"] == ["bia"]
    assert "forwarded" not in run
    log = events(client, run_id)
    assert [e["type"] for e in log][-2:] == ["approval_forwarded", "approval_requested"]
    assert log[-2]["payload"]["from"] == "Finance" and log[-2]["payload"]["to"] == "Support"

    for old in ("bia", "leo"):
        refused = say(client, run_id, approver=old, action="approve")
        assert refused.status_code == 403 and "Support" in refused.json()["detail"]
    assert say(client, run_id, approver="ana", action="approve").status_code == 202
    waiting = wait_for(client, run_id, "awaiting_approval", approvals=1)
    assert "receipt" not in waiting and "payment_executed" not in types(client, run_id)
    assert say(client, run_id, approver="rui", action="approve").status_code == 202
    done = wait_for(client, run_id, *DONE)
    assert done["status"] == "paid" and done["receipt"]["authorized_by"] == "human:ana, rui"
    assert [d["approver"] for d in payloads(client, run_id, "human_decision")] == [
        "bia",
        "ana",
        "rui",
    ]
    packet_verifies(client, run_id)


def test_a_purchase_anyone_could_answer_is_forwarded_and_survives_a_restart(tmp_path):
    settings = settings_for(tmp_path, signed_in=False)
    with TestClient(create_app(settings)) as first:
        run = purchase(first)
        assert run["routing"]["route"] == []
        resp = say(first, run["id"], approver="zed", action="forward", forward_to="Managers")
        assert resp.status_code == 202
        deadline = time.monotonic() + 10
        while not run_of(first, run["id"]).get("forwards"):
            assert time.monotonic() < deadline
            time.sleep(0.05)
        wait_for(first, run["id"], "awaiting_approval")
    with TestClient(create_app(settings)) as second:
        waiting = run_of(second, run["id"])
        assert waiting["routing"]["route"] == [{"group": "Managers", "approvals": 1}]
        assert say(second, run["id"], approver="zed", action="approve").status_code == 403
        assert say(second, run["id"], approver="carla", action="approve").status_code == 202
        assert wait_for(second, run["id"], *DONE)["status"] == "paid"


# -- a yes to less ----------------------------------------------------------------------------


def test_a_request_is_approved_for_less_than_it_asked(client):  # noqa: F811
    rules(client)
    register(client)
    run = sent(client, amount="900.00")
    for amount in ("900.01", "5000"):
        above = say(client, run["id"], action="approve", approver="gui", amount=amount)
        assert above.status_code == 422 and "above what was asked" in above.json()["detail"]
    assert run_of(client, run["id"]) == run
    resp = say(client, run["id"], approved=True, approver="gui", amount="450.00", note="half")
    assert resp.status_code == 202 and resp.json() == {"run_id": run["id"], "approved": True}
    done = run_of(client, run["id"])
    assert done["status"] == "completed" and done["amount"] == "900.00"
    assert done["approved_amount"] == "450.00" and done["decided_by"] == "gui"
    assert done["reason"] == "Approved by gui for 450.00 USD instead of 900.00 USD."
    assert done["approvals"] == [
        {"approved": True, "approver": "gui", "note": "half", "amount": "450.00"}
    ]
    log = events(client, run["id"])
    assert log[-2]["type"] == "request_reviewed" and log[-2]["payload"] == {
        "approved": True,
        "approver": "gui",
        "note": "half",
        "approved_amount": "450.00",
    }
    [decision] = packet_verifies(client, run["id"])["summary"]["decisions"]
    assert decision["amount"] == "900.00" and decision["approved_amount"] == "450.00"


def test_the_whole_amount_is_a_plain_yes_and_a_request_with_no_amount_has_none_to_cut(
    client,  # noqa: F811
):
    rules(client)
    register(client)
    whole = sent(client, amount="900.00")
    assert (
        say(client, whole["id"], action="approve", approver="gui", amount="900").status_code == 202
    )
    done = run_of(client, whole["id"])
    assert done["reason"] == "Approved by gui." and "approved_amount" not in done
    bare = sent(client, action="destructive", amount=None, summary="Delete the old ledger")
    assert bare["status"] == "awaiting_approval"
    resp = say(client, bare["id"], action="approve", approver="gui", amount="5")
    assert resp.status_code == 409 and "no amount" in resp.json()["detail"]
    assert run_of(client, bare["id"])["status"] == "awaiting_approval"


def test_the_lowest_amount_any_approver_said_is_what_the_yes_is_for(locked):
    register(locked, headers=GUI)
    routed(locked, TWO_THEN_ONE)
    asker = key(locked, "bot", ["requests:write", "requests:read"], GUI, agent="payables")
    decider = key(locked, "decider", ["decisions:write"], GUI)
    run_id = sent(locked, asker, amount="1840.00")["id"]
    less = {"action": "approve", "amount": "1000"}
    # Cutting the amount is an approval of the step: it takes who the step is for.
    for other in (GUI, asker, decider):
        assert say(locked, run_id, other, **less).status_code == 403
    assert say(locked, run_id, BIA, **less).status_code == 202
    waiting = run_of(locked, run_id, GUI)
    assert waiting["status"] == "awaiting_approval" and waiting["approved_amount"] == "1000"
    assert say(locked, run_id, LEO, action="approve", amount="800.50").status_code == 202
    assert run_of(locked, run_id, GUI)["approved_amount"] == "800.50"
    # A later approver cannot raise it again, by naming more or by naming nothing.
    assert say(locked, run_id, GUI, action="approve", amount="1840.01").status_code == 422
    assert say(locked, run_id, GUI, action="approve", amount="1500").status_code == 202
    done = run_of(locked, run_id, GUI)
    assert done["status"] == "completed" and done["approved_amount"] == "800.50"
    assert done["amount"] == "1840.00"
    assert done["reason"] == ("Approved by bia, leo, gui for 800.50 USD instead of 1840.00 USD.")
    steps = payloads(locked, run_id, "approval_recorded", GUI)
    assert [s.get("amount") for s in steps] == ["1000", "800.50", "1500"]
    assert payloads(locked, run_id, "request_reviewed", GUI)[0]["approved_amount"] == "800.50"


def test_an_amount_given_for_a_step_that_was_forwarded_goes_with_it(locked):
    register(locked, headers=GUI)
    routed(locked, TWO_THEN_ONE)
    run_id = sent(locked, GUI, amount="1840.00")["id"]
    assert say(locked, run_id, BIA, action="approve", amount="1000").status_code == 202
    assert say(locked, run_id, LEO, action="forward", forward_to="Treasury").status_code == 202
    assert run_of(locked, run_id, GUI)["approved_amount"] is None
    for person in (ANA, RUI, GUI):
        assert say(locked, run_id, person, action="approve").status_code == 202
    done = run_of(locked, run_id, GUI)
    assert done["status"] == "completed" and done["reason"] == "Approved by ana, rui, gui."
    assert not done["approved_amount"]


def test_what_this_server_carries_out_itself_cannot_be_approved_for_less(client):  # noqa: F811
    for run in (refund(client), purchase(client, route=[{"group": "Finance", "approvals": 1}])):
        resp = say(client, run["id"], action="approve", approver="bia", amount="1")
        assert resp.status_code == 409 and "registered agent" in resp.json()["detail"]
        assert run_of(client, run["id"])["status"] == "awaiting_approval"
        assert say(client, run["id"], action="approve", approver="bia").status_code == 202


# -- the export -------------------------------------------------------------------------------


def test_the_export_ends_with_the_new_columns(client):  # noqa: F811
    rules(client)
    register(client)
    cut = sent(client, amount="900.00")
    say(client, cut["id"], action="approve", approver="gui", amount="450")
    back = sent(client, amount="900.00")
    say(client, back["id"], action="return", approver="gui", note="=cmd|' /C calc'!A0")
    plain = sent(client, amount="5.00")
    text = client.get("/export/runs.csv").text
    head = text.splitlines()[0].split(",")
    assert head[:11] == [
        "id",
        "started",
        "agent",
        "status",
        "action",
        "amount",
        "counterparty",
        "decided_by",
        "rule",
        "reason",
        "task",
    ]
    assert head[11:] == ["approved_amount", "returned", "rerun_of", "outcome"]
    rows = {r["id"]: r for r in csv.DictReader(io.StringIO(text))}
    assert rows[cut["id"]]["approved_amount"] == "450" and rows[cut["id"]]["amount"] == "900.00"
    assert rows[back["id"]]["returned"] == "yes" and rows[back["id"]]["status"] == "denied"
    assert rows[back["id"]]["reason"].startswith("Sent back by gui: =cmd")
    assert [rows[plain["id"]][c] for c in head[11:]] == ["", "", "", ""]


def test_whoever_hands_a_step_on_is_not_one_of_those_who_then_approve_it(locked):
    register(locked, headers=GUI)
    routed(locked, [{"group": "Finance", "approvals": 2}])
    run_id = sent(locked, GUI, amount="1840.00")["id"]
    # Bia is in Mixed too. Handing the step to it must not let her pick who approves with her.
    short = say(locked, run_id, BIA, action="forward", forward_to="Mixed")
    assert short.status_code == 422 and "1 people" in short.json()["detail"]
    assert say(locked, run_id, LEO, action="forward", forward_to="Treasury").status_code == 202
    # Sent back to Finance by Treasury: Leo handed it on once and is out, so one is left of two.
    back = say(locked, run_id, ANA, action="forward", forward_to="Finance")
    assert back.status_code == 422 and "1 people" in back.json()["detail"]
    run = run_of(locked, run_id, GUI)
    assert run["routing"]["route"] == [{"group": "Treasury", "approvals": 2}]
    assert say(locked, run_id, ANA, action="approve").status_code == 202
    assert say(locked, run_id, RUI, action="approve").status_code == 202
    assert run_of(locked, run_id, GUI)["status"] == "completed"

    one = [{"group": "Finance", "approvals": 1}]
    routed(locked, one)
    run_id = sent(locked, GUI, amount="1840.00")["id"]
    assert say(locked, run_id, BIA, action="forward", forward_to="Mixed").status_code == 202
    mine = say(locked, run_id, BIA, action="approve")
    assert mine.status_code == 403 and "handed this step on" in mine.json()["detail"]
    assert say(locked, run_id, BIA, action="return", note="not ours").status_code == 202
    assert run_of(locked, run_id, GUI)["returned"] is True
