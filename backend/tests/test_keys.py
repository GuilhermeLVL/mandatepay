"""API keys: scoped, expiring credentials for agents and scripts, beside the personal codes."""

import json
import time
from datetime import datetime, timedelta

import pytest
from fastapi import Response
from fastapi.testclient import TestClient

from app import keys
from app.config import Settings
from app.main import create_app
from app.schemas import utcnow

GUI = {"Authorization": "Bearer code-1"}


@pytest.fixture
def client(tmp_path):
    app = create_app(Settings(_env_file=None, data_dir=tmp_path, payment_gateway="mock"))
    with TestClient(app) as client:
        yield client


@pytest.fixture
def locked(tmp_path):
    settings = Settings(
        _env_file=None, data_dir=tmp_path, payment_gateway="mock", approvers="gui:code-1"
    )
    with TestClient(create_app(settings)) as client:
        yield client


def make(client: TestClient, name: str, scopes: list[str], headers=None, **more) -> dict:
    resp = client.post("/keys", json={"name": name, "scopes": scopes, **more}, headers=headers)
    assert resp.status_code == 201, resp.text
    return resp.json()


def bearer(key: dict) -> dict:
    return {"Authorization": f"Bearer {key['secret']}"}


def store(client: TestClient):
    return client.app.state.runtime.store


def wait_for(client: TestClient, run_id: str, *statuses: str, headers=None) -> dict:
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        run = client.get(f"/runs/{run_id}", headers=headers).json()
        if run["status"] in statuses:
            return run
        time.sleep(0.05)
    raise AssertionError(f"run stuck in {run['status']}")


def url_of(path: str) -> str:
    for name in ("run_id", "mandate_id", "key_id", "rule_id"):
        path = path.replace("{" + name + "}", "nope")
    return path


# -- creating and listing ------------------------------------------------------------------


def test_creating_a_key_returns_the_secret_once_and_nothing_keeps_it(client, tmp_path):
    key = make(client, "ci", ["rules:read"])
    secret = key["secret"]
    assert secret.startswith("ts_test_") and len(secret) > 40
    assert key["id"].startswith("key_")
    assert key["prefix"] == secret[:12] and key["last4"] == secret[-4:]
    assert key["status"] == "active" and key["scopes"] == ["rules:read"]
    assert key["agent"] is None and key["revoked_at"] is None and key["last_used_at"] is None
    assert "hash" not in key

    listed = client.get("/keys")
    assert listed.status_code == 200
    [row] = listed.json()
    assert row == {k: v for k, v in key.items() if k != "secret"}
    assert "secret" not in row and "hash" not in row
    # Not in the list, not in the log, not in the database: only its hash is stored.
    assert secret not in listed.text
    assert secret not in client.get("/audit").text
    assert secret.encode() not in (tmp_path / "tollsign.db").read_bytes()
    assert store(client).list_keys()[0].hash == keys.digest(secret)


def test_keys_are_listed_newest_first(client):
    make(client, "first", ["rules:read"])
    make(client, "second", ["rules:read"])
    assert [k["name"] for k in client.get("/keys").json()] == ["second", "first"]


def test_two_live_keys_cannot_share_a_name(client):
    first = make(client, "ci", ["rules:read"])
    again = client.post("/keys", json={"name": " ci ", "scopes": ["rules:read"]})
    assert again.status_code == 409 and "ci" in again.json()["detail"]
    assert client.delete(f"/keys/{first['id']}").status_code == 200
    make(client, "ci", ["rules:read"])


def test_a_key_needs_a_name_and_known_scopes(client):
    assert client.post("/keys", json={"name": "  ", "scopes": ["rules:read"]}).status_code == 422
    assert client.post("/keys", json={"name": "x", "scopes": []}).status_code == 422
    assert client.post("/keys", json={"name": "x", "scopes": ["everything"]}).status_code == 422
    bad_agent = {"name": "x", "scopes": ["requests:write"], "agent": "nobody"}
    assert client.post("/keys", json=bad_agent).status_code == 422
    assert client.get("/keys").json() == []


def test_creating_and_revoking_a_key_is_logged_without_the_secret(locked):
    key = make(locked, "buyer-bot", ["requests:write"], GUI, agent="buyer")
    assert locked.delete(f"/keys/{key['id']}", headers=GUI).status_code == 200
    events = [e for e in locked.get("/audit", headers=GUI).json() if e["type"].startswith("key_")]
    assert [e["type"] for e in events] == ["key_created", "key_revoked"]
    for event in events:
        payload = event["payload"]
        assert payload["name"] == "buyer-bot" and payload["by"] == "gui"
        assert payload["prefix"] == key["prefix"] and payload["last4"] == key["last4"]
        assert payload["scopes"] == ["requests:write"] and payload["agent"] == "buyer"
        assert key["secret"] not in json.dumps(payload) and "hash" not in payload
    assert key["created_by"] == "gui"


# -- rules that no configuration turns off -------------------------------------------------


def test_a_key_cannot_both_send_requests_and_decide_them(client):
    body = {"name": "both", "scopes": ["requests:write", "decisions:write"]}
    resp = client.post("/keys", json=body)
    assert resp.status_code == 422
    assert resp.json()["detail"] == keys.ASKS_AND_APPROVES
    assert client.get("/keys").json() == []


@pytest.mark.parametrize("mode", ["client", "locked"])
def test_managing_keys_and_resetting_are_for_people_only(mode, request):
    api = request.getfixturevalue(mode)
    person = GUI if mode == "locked" else None
    # The widest keys the rules allow: one that asks, one that writes rules, one that decides.
    asker = make(api, "asker", ["requests:write", "requests:read", "rules:read"], person)
    strong = make(api, "strong", ["requests:read", "rules:read", "rules:write"], person)
    decider = make(api, "decider", ["decisions:write"], person)
    for method, path in sorted(keys.PEOPLE_ONLY):
        for key in (asker, strong, decider):
            resp = api.request(method, url_of(path), headers=bearer(key), json={})
            assert resp.status_code == 403, f"{method} {path} answered {resp.status_code}"
            assert resp.json()["detail"] == keys.PEOPLE_ONLY_MESSAGE
    assert len(api.get("/keys", headers=person).json()) == 3


def test_with_sign_in_on_keys_are_managed_with_a_personal_code(locked):
    body = {"name": "ci", "scopes": ["rules:read"]}
    assert locked.get("/keys").status_code == 401
    assert locked.post("/keys", json=body).status_code == 401
    assert locked.delete("/keys/nope").status_code == 401
    key = make(locked, "ci", ["rules:read"], GUI)
    assert locked.delete(f"/keys/{key['id']}", headers=GUI).status_code == 200


def test_every_key_expires(client):
    key = make(client, "default", ["rules:read"])
    life = lambda k: _when(k["expires_at"]) - _when(k["created_at"])  # noqa: E731
    assert life(key) == timedelta(days=90)
    assert life(make(client, "short", ["rules:read"], expires_in_days=1)) == timedelta(days=1)
    assert life(make(client, "long", ["rules:read"], expires_in_days=365)) == timedelta(days=365)
    for days in (0, -1, 366, None):
        body = {"name": f"bad{days}", "scopes": ["rules:read"], "expires_in_days": days}
        assert client.post("/keys", json=body).status_code == 422, days


def _when(text: str) -> datetime:
    return datetime.fromisoformat(text)


def test_an_expired_key_is_refused(client):
    key = make(client, "old", ["rules:read"])
    assert client.get("/routing", headers=bearer(key)).status_code == 200
    saved = store(client).get_key(key["id"])
    store(client).save_key(saved.model_copy(update={"expires_at": utcnow() - timedelta(seconds=1)}))
    resp = client.get("/routing", headers=bearer(key))
    assert resp.status_code == 401 and "expired" in resp.json()["detail"]
    assert client.get("/keys").json()[0]["status"] == "expired"


def test_a_revoked_key_is_refused_and_its_row_is_kept(client):
    key = make(client, "gone", ["rules:read"])
    assert client.get("/routing", headers=bearer(key)).status_code == 200
    revoked = client.delete(f"/keys/{key['id']}")
    assert revoked.status_code == 200
    assert revoked.json()["status"] == "revoked" and revoked.json()["revoked_at"]
    assert "secret" not in revoked.json() and "hash" not in revoked.json()
    resp = client.get("/routing", headers=bearer(key))
    assert resp.status_code == 401 and "revoked" in resp.json()["detail"]
    [row] = client.get("/keys").json()
    assert row["id"] == key["id"] and row["status"] == "revoked"
    assert client.delete("/keys/nope").status_code == 404
    # Revoking twice changes nothing and is not logged twice.
    assert client.delete(f"/keys/{key['id']}").json()["revoked_at"] == row["revoked_at"]
    assert [e["type"] for e in client.get("/audit").json()].count("key_revoked") == 1


def test_a_key_tied_to_an_agent_only_starts_that_agents_runs(client):
    buyer = make(client, "buyer", ["requests:write", "requests:read"], agent="buyer")
    support = make(client, "support", ["requests:write"], agent="support")
    free = make(client, "free", ["requests:write"])
    for path in ("/agent/runs", "/agent/preview", "/toolkit/runs", "/toolkit/preview"):
        mine = "buyer" if path.startswith("/agent") else "support"
        for key, agent in ((buyer, "buyer"), (support, "support")):
            resp = client.post(path, json={}, headers=bearer(key))
            if agent == mine:
                assert resp.status_code == 422, f"{agent} on {path}: {resp.status_code}"
            else:
                assert resp.status_code == 403 and agent in resp.json()["detail"]
        assert client.post(path, json={}, headers=bearer(free)).status_code == 422
    # The tie is about starting runs: reading is whatever the scopes say.
    assert client.get("/runs", headers=bearer(buyer)).status_code == 200


# -- scopes --------------------------------------------------------------------------------


@pytest.mark.parametrize("mode", ["client", "locked"])
def test_each_scope_lets_through_exactly_its_routes(mode, request, monkeypatch):
    api = request.getfixturevalue(mode)
    person = GUI if mode == "locked" else None
    # The real feed never ends; what is under test is who gets as far as opening it.
    monkeypatch.setattr("app.main.EventSourceResponse", lambda stream: Response("opened"))
    assert set(keys.ROUTE_SCOPES.values()) == set(keys.SCOPES)
    for scope in keys.SCOPES:
        key = make(api, f"only-{scope}", [scope], person)
        for (method, path), needed in sorted(keys.ROUTE_SCOPES.items()):
            resp = api.request(method, url_of(path), headers=bearer(key), json={})
            where = f"{scope} on {method} {path} answered {resp.status_code}"
            if needed == scope:
                assert resp.status_code not in (401, 403), where
            else:
                assert resp.status_code == 403, where
                assert needed in resp.json()["detail"]
        for method, path in keys.OPEN:
            assert api.request(method, path, headers=bearer(key)).status_code == 200


def test_every_route_is_open_people_only_or_has_a_scope(client):
    paths = client.get("/openapi.json").json()["paths"]
    routes = {(method.upper(), path) for path, item in paths.items() for method in item}
    groups = [keys.OPEN, keys.PEOPLE_ONLY, set(keys.ROUTE_SCOPES)]
    declared = set().union(*groups)
    assert routes - declared == set(), "routes a key rule was never written for"
    assert declared - routes == set(), "rules for routes that no longer exist"
    assert sum(len(g) for g in groups) == len(declared), "a route is in two groups"
    assert set(keys.ROUTE_SCOPES.values()) <= set(keys.SCOPES)
    # What the brief promises about who is kept out and who is let in.
    assert keys.OPEN == {("GET", "/health"), ("GET", "/me")}
    assert keys.PEOPLE_ONLY == {
        ("GET", "/keys"),
        ("POST", "/keys"),
        ("DELETE", "/keys/{key_id}"),
        ("POST", "/demo/reset"),
        ("POST", "/setup/check"),
        ("POST", "/routing/suggest"),
        ("POST", "/assistant/run"),
        ("POST", "/routing/rules/{rule_id}/activate"),
    }


def test_a_route_with_no_declared_scope_is_closed_to_keys(client, monkeypatch):
    key = make(client, "reader", ["rules:read"])
    assert client.get("/catalog", headers=bearer(key)).status_code == 200
    monkeypatch.delitem(keys.ROUTE_SCOPES, ("GET", "/catalog"))
    resp = client.get("/catalog", headers=bearer(key))
    assert resp.status_code == 403 and resp.json()["detail"] == keys.NO_SCOPE_MESSAGE
    assert client.get("/catalog").status_code == 200  # sign-in is off: open without a token


# -- authentication ------------------------------------------------------------------------


def test_a_bad_key_is_refused_even_with_sign_in_off(client):
    unknown = {"Authorization": "Bearer ts_test_" + "0" * 43}
    for path in ("/runs", "/routing", "/me", "/health", "/keys"):
        resp = client.get(path, headers=unknown)
        assert resp.status_code == 401, path
        assert "key" in resp.json()["detail"].lower()
    assert client.post("/agent/runs", json={}, headers=unknown).status_code == 401
    # No token at all: open, as before.
    assert client.get("/runs").status_code == 200
    # A valid key is held to its scopes even though the server is open.
    key = make(client, "reader", ["rules:read"])
    assert client.get("/routing", headers=bearer(key)).status_code == 200
    assert client.get("/runs", headers=bearer(key)).status_code == 403
    assert client.put("/routing", json={}, headers=bearer(key)).status_code == 403


def test_with_sign_in_on_a_key_gets_in_and_a_bad_one_does_not(locked):
    key = make(locked, "reader", ["requests:read"], GUI)
    assert locked.get("/runs", headers=bearer(key)).status_code == 200
    assert locked.get("/runs", headers={"Authorization": "Bearer mp_nope"}).status_code == 401
    # A key is read from the header like a code, never from the address.
    assert locked.get("/runs", params={"key": key["secret"]}).status_code == 401
    # A personal code still opens everything.
    assert locked.get("/runs", headers=GUI).status_code == 200
    assert locked.get("/routing", headers=GUI).status_code == 200


def test_me_says_which_key_was_sent(locked):
    key = make(locked, "reader", ["requests:read", "rules:read"], GUI)
    base = {"sign_in_required": True, "approver": None, "can_restart_demo": False}
    assert locked.get("/me").json() == base | {"key": None}
    assert locked.get("/me", headers=GUI).json() == base | {"approver": "gui", "key": None}
    assert locked.get("/me", headers=bearer(key)).json() == base | {
        "key": {"name": "reader", "scopes": ["requests:read", "rules:read"]}
    }


def test_using_a_key_records_when_at_most_once_a_minute(client):
    key = make(client, "reader", ["rules:read"])
    assert client.get("/routing", headers=bearer(key)).status_code == 200
    first = store(client).get_key(key["id"]).last_used_at
    assert first is not None
    assert client.get("/keys").json()[0]["last_used_at"]
    client.get("/routing", headers=bearer(key))
    assert store(client).get_key(key["id"]).last_used_at == first
    saved = store(client).get_key(key["id"])
    earlier = first - timedelta(minutes=2)
    store(client).save_key(saved.model_copy(update={"last_used_at": earlier}))
    client.get("/routing", headers=bearer(key))
    assert store(client).get_key(key["id"]).last_used_at > earlier + timedelta(minutes=1)


# -- who did it ----------------------------------------------------------------------------


def start(client: TestClient, headers: dict, scenario: str = "needs_approval") -> str:
    mandate_id = client.get("/mandates", headers=GUI).json()[0]["id"]
    body = {"task": "t", "mandate_id": mandate_id, "scenario": scenario}
    resp = client.post("/agent/runs", json=body, headers=headers)
    assert resp.status_code == 202, resp.text
    return resp.json()["id"]


def test_a_decision_made_with_a_key_is_recorded_under_the_keys_name(locked):
    asker = make(locked, "buyer-bot", ["requests:write"], GUI, agent="buyer")
    decider = make(locked, "approver-bot", ["decisions:write"], GUI)
    run_id = start(locked, bearer(asker))
    wait_for(locked, run_id, "awaiting_approval", headers=GUI)

    body = {"approved": True, "approver": "gui"}
    # Who asks does not approve.
    url = f"/approvals/{run_id}"
    assert locked.post(url, json=body, headers=bearer(asker)).status_code == 403
    assert locked.post(url, json=body, headers=bearer(decider)).status_code == 202
    run = wait_for(locked, run_id, "paid", "denied", "failed", headers=GUI)
    assert run["status"] == "paid"
    assert run["approval"]["approver"] == "key:approver-bot"
    events = locked.get("/audit", params={"run_id": run_id}, headers=GUI).json()
    [decision] = [e for e in events if e["type"] == "human_decision"]
    assert decision["payload"]["approver"] == "key:approver-bot"
    # And the run says which key started it.
    assert events[0]["type"] == "run_started"
    assert events[0]["payload"]["started_by"] == "key:buyer-bot"


def test_a_run_started_without_a_key_names_no_key(locked):
    run_id = start(locked, GUI, "auto_approve")
    events = locked.get("/audit", params={"run_id": run_id}, headers=GUI).json()
    assert "started_by" not in events[0]["payload"]


def test_a_support_run_started_with_a_key_says_so(locked):
    key = make(locked, "support-bot", ["requests:write"], GUI, agent="support")
    resp = locked.post(
        "/toolkit/runs", json={"task": "t", "scenario": "routine"}, headers=bearer(key)
    )
    assert resp.status_code == 202
    events = locked.get("/audit", params={"run_id": resp.json()["id"]}, headers=GUI).json()
    assert events[0]["payload"]["started_by"] == "key:support-bot"


def test_a_key_is_not_a_member_of_any_group(locked):
    doc = locked.get("/routing", headers=GUI).json()
    finance = next(g for g in doc["groups"] if g["name"] == "Finance")
    # Even written into the group by name, a key does not answer a step that belongs to people.
    finance["members"].append("key:approver-bot")
    doc["rules"].insert(
        0,
        {
            "name": "Every payment goes to Finance",
            "when": {"actions": ["payment"]},
            "then": "review",
            "route": [{"group": "Finance", "approvals": 1}],
        },
    )
    assert locked.put("/routing", json=doc, headers=GUI).status_code == 200
    decider = make(locked, "approver-bot", ["decisions:write"], GUI)
    run_id = start(locked, GUI)
    wait_for(locked, run_id, "awaiting_approval", headers=GUI)
    resp = locked.post(f"/approvals/{run_id}", json={"approved": True}, headers=bearer(decider))
    assert resp.status_code == 403 and "Finance" in resp.json()["detail"]
    assert locked.get(f"/runs/{run_id}", headers=GUI).json()["status"] == "awaiting_approval"


def test_a_change_made_with_a_key_names_the_key(locked):
    key = make(locked, "gitops", ["rules:read", "rules:write"], GUI)
    doc = locked.get("/routing", headers=bearer(key)).json()
    assert locked.put("/routing", json=doc, headers=bearer(key)).status_code == 200
    changed = [
        e for e in locked.get("/audit", headers=GUI).json() if e["type"] == "routing_changed"
    ]
    assert changed[-1]["payload"]["by"] == "key:gitops"


def test_starting_the_demo_over_forgets_the_keys(client):
    key = make(client, "reader", ["rules:read"])
    assert client.post("/demo/reset", headers={"X-Confirm": "restart-demo"}).status_code == 200
    assert client.get("/keys").json() == []
    assert client.get("/routing", headers=bearer(key)).status_code == 401


def test_a_receipt_names_a_key_as_a_key_and_a_person_as_a_person():
    from app.graph.build import _authorized_by

    assert _authorized_by(None) == "policy"
    assert _authorized_by({"approver": "ana"}) == "human:ana"
    assert _authorized_by({"approver": "key:ci"}) == "key:ci"


def test_a_key_cannot_both_send_requests_and_change_the_rules(client):
    # With both, a key could raise a limit and then send the request that passes under it.
    body = {"name": "both", "scopes": ["requests:write", "rules:write"]}
    resp = client.post("/keys", json=body)
    assert resp.status_code == 422
    assert resp.json()["detail"] == keys.ASKS_AND_APPROVES
    assert client.get("/keys").json() == []
    # Reading the rules beside sending requests stays allowed.
    fine = {"name": "agent", "scopes": ["requests:write", "rules:read", "requests:read"]}
    assert client.post("/keys", json=fine).status_code == 201


def test_marking_a_key_as_used_never_undoes_a_revocation(client):
    from datetime import timedelta

    from app.schemas import utcnow

    made = client.post("/keys", json={"name": "racer", "scopes": ["requests:read"]}).json()
    store = client.app.state.runtime.store
    stale = store.get_key(made["id"])  # the copy a request read before the revocation
    assert client.delete(f"/keys/{made['id']}").json()["status"] == "revoked"
    # The request that held the stale copy now records its use.
    after = store.change_key(
        stale.id,
        lambda k: None if k.revoked_at else k.model_copy(update={"last_used_at": utcnow()}),
    )
    assert after.revoked_at is not None
    assert store.get_key(made["id"]).revoked_at is not None
    headers = {"Authorization": f"Bearer {made['secret']}"}
    assert client.get("/runs", headers=headers).status_code == 401
    # And a key whose last use is old enough to be written again is still refused once revoked.
    other = client.post("/keys", json={"name": "old", "scopes": ["requests:read"]}).json()
    store.change_key(
        other["id"], lambda k: k.model_copy(update={"last_used_at": utcnow() - timedelta(hours=1)})
    )
    client.delete(f"/keys/{other['id']}")
    headers = {"Authorization": f"Bearer {other['secret']}"}
    assert client.get("/runs", headers=headers).status_code == 401
    assert store.get_key(other["id"]).revoked_at is not None


def test_a_key_that_only_sends_requests_gets_an_answer_but_not_the_rules(client):
    asker = make(client, "asker", ["requests:write"])
    reader = make(client, "reader", ["requests:write", "rules:read"])
    mandate_id = client.get("/mandates").json()[0]["id"]
    purchase = {"task": "t", "mandate_id": mandate_id, "custom": {"offer_id": "api-credits-10k"}}
    dispute = {
        "task": "Please refund my order.",
        "custom": {
            "dispute_amount": "80",
            "customer_email": "novo@startup.example",
            "accept_dispute": True,
        },
    }
    for path, body in (("/agent/preview", purchase), ("/toolkit/preview", dispute)):
        told = client.post(path, json=body, headers=bearer(asker))
        assert told.status_code == 200, told.text
        answer = told.json()
        assert answer["verdict"] in ("ALLOW", "REVIEW", "DENY")
        for part in (answer, *answer.get("steps", [])):
            assert "trace" not in part and "observing" not in part and "observed" not in part
        # With the permission to read rules, and with no key at all, the trace is there.
        assert client.post(path, json=body, headers=bearer(reader)).json()["trace"]
        assert client.post(path, json=body).json()["trace"]
