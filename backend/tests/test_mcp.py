"""The MCP server drives the same API as the console, and cannot decide for a person."""

import asyncio
from typing import get_args

import pytest
from fastapi.testclient import TestClient
from mcp.server.mcpserver.exceptions import ToolError

import tollsign_mcp as mcp
from app.config import Settings
from app.main import create_app


@pytest.fixture
def api(tmp_path, monkeypatch):
    settings = Settings(_env_file=None, data_dir=tmp_path, payment_gateway="mock")
    with TestClient(create_app(settings)) as client:
        monkeypatch.setattr(mcp, "http", client)
        yield client


def test_there_is_no_tool_that_approves_or_rejects():
    names = {tool.name for tool in asyncio.run(mcp.server.list_tools())}
    assert {"save_rule", "save_group", "save_customer", "preview_dispute_case"} <= names
    assert not [n for n in names if "approv" in n or "reject" in n or "resolve" in n]


def test_a_company_can_be_set_up_and_tried_through_the_tools(api):
    mcp.save_group("Legal", ["sara", "tom"])
    mcp.save_customer("cfo@megacorp.example", "MegaCorp", "enterprise", "2022-01-10", 900000)
    mcp.save_rule(
        name="Enterprise refunds over 500 go to Legal",
        then="review",
        route=[{"group": "Legal", "approvals": 1}],
        actions=["money_out"],
        tiers=["enterprise"],
        amount_min=500,
    )
    rules = mcp.get_rules()
    assert rules["rules"][0]["name"] == "Enterprise refunds over 500 go to Legal"
    assert "auto_refund_below" in rules["base_limits"]

    preview = mcp.preview_dispute_case("Please refund my order.", 800, "cfo@megacorp.example")
    assert preview["verdict"] == "REVIEW" and preview["route"] == [
        {"group": "Legal", "approvals": 1}
    ]
    small = mcp.preview_dispute_case("Please refund my order.", 80, "cfo@megacorp.example")
    assert small["verdict"] == "ALLOW"  # the demo's exception for loyal enterprise customers

    mcp.run_dispute_case("Please refund my order.", 800, "cfo@megacorp.example")
    for _ in range(100):
        waiting = mcp.list_waiting()
        if waiting:
            break
        asyncio.run(asyncio.sleep(0.05))
    assert waiting[0]["route"] == [{"group": "Legal", "approvals": 1}]
    assert mcp.get_dossier(waiting[0]["run_id"])["subject"]["id"] == "cfo@megacorp.example"
    # The change went through the API, so it is in the log like any other.
    assert "routing_changed" in [e["type"] for e in api.get("/audit").json()]


def test_a_change_the_api_refuses_is_reported_not_swallowed(api):
    with pytest.raises(ToolError, match="does not exist"):
        mcp.save_rule(name="x", then="review", route=[{"group": "Nobody", "approvals": 1}])
    with pytest.raises(ToolError, match="422"):
        mcp.remove_group("Finance")  # a demo rule still routes to it


def test_a_rule_about_purchases_can_be_saved_and_an_unbounded_exception_cannot(api):
    assert "payment" in get_args(mcp.Action)  # what an assistant is told it may pass
    rules = mcp.save_rule(name="Payments over 100 wait", then="review", actions=["payment"])
    assert rules["rules"][0]["when"]["actions"] == ["payment"]
    with pytest.raises(ToolError, match="name its actions and a maximum amount"):
        mcp.save_rule(name="Anything goes", then="allow", tiers=["enterprise"])
    mcp.save_rule(name="Small refunds", then="allow", actions=["money_out"], amount_max=30)


def test_rules_can_be_tested_and_purchases_previewed(api):
    report = mcp.test_rules()
    assert report["attacks"]["got_through"] == 0
    assert mcp.preview_purchase("api-credits-10k")["verdict"] == "ALLOW"
    assert mcp.verify_audit_log()["valid"] is True


def test_with_sign_in_on_the_tools_work_only_with_a_code(tmp_path, monkeypatch):
    settings = Settings(
        _env_file=None, data_dir=tmp_path, payment_gateway="mock", approvers="ana:secret"
    )
    with TestClient(create_app(settings)) as client:
        monkeypatch.setattr(mcp, "http", client)
        with pytest.raises(ToolError, match="401"):
            mcp.status()
        with pytest.raises(ToolError, match="401"):
            mcp.preview_purchase("api-credits-10k")
        # What TOLLSIGN_CODE does: the code goes with every request, reads included.
        client.headers["Authorization"] = "Bearer secret"
        assert mcp.status()["waiting_for_a_person"] == 0
        assert mcp.get_rules()["rules"]
        assert mcp.list_offers()
        assert mcp.preview_purchase("api-credits-10k")["verdict"] == "ALLOW"
        assert mcp.verify_audit_log()["valid"] is True


def test_with_sign_in_on_the_tools_work_with_a_key_inside_its_scopes(tmp_path, monkeypatch):
    settings = Settings(
        _env_file=None, data_dir=tmp_path, payment_gateway="mock", approvers="ana:secret"
    )
    with TestClient(create_app(settings)) as client:
        monkeypatch.setattr(mcp, "http", client)
        person = {"Authorization": "Bearer secret"}
        body = {"name": "assistant", "scopes": ["rules:read", "requests:read"]}
        key = client.post("/keys", json=body, headers=person).json()
        # What TOLLSIGN_CODE does with a key in it: the same header, held to the key's scopes.
        client.headers["Authorization"] = f"Bearer {key['secret']}"
        assert mcp.status()["waiting_for_a_person"] == 0
        assert mcp.get_rules()["rules"]
        assert mcp.verify_audit_log()["valid"] is True
        with pytest.raises(ToolError, match="403.*rules:write"):
            mcp.set_observe_only(True)
        with pytest.raises(ToolError, match="403.*requests:write"):
            mcp.preview_purchase("api-credits-10k")


def test_observing_and_importing_through_the_tools(api):
    rows = ["email,name,tier", "vip@acme.example,Acme,enterprise"]
    result = mcp.import_customers(chr(10).join(rows))
    assert result == {"imported": 1, "errors": []}
    assert mcp.set_observe_only(True) == {"observe_only": True}
    mcp.run_dispute_case("Please refund my order.", 1500, "vip@acme.example")
    for _ in range(100):
        if mcp.observed_report()["total"]:
            break
        asyncio.run(asyncio.sleep(0.05))
    assert mcp.observed_report()["by_rule"][0]["count"] == 1


def test_a_waiting_purchase_reports_its_route_and_only_the_rules_it_failed(api):
    doc = api.get("/routing").json()
    doc["rules"].insert(
        0,
        {
            "name": "Every payment goes to Finance",
            "when": {"actions": ["payment"]},
            "then": "review",
            "route": [{"group": "Finance", "approvals": 1}],
        },
    )
    assert api.put("/routing", json=doc).status_code == 200
    mandate_id = api.get("/mandates").json()[0]["id"]
    body = {"task": "t", "mandate_id": mandate_id, "scenario": "needs_approval"}
    run_id = api.post("/agent/runs", json=body).json()["id"]
    for _ in range(100):
        waiting = [w for w in mcp.list_waiting() if w["run_id"] == run_id]
        if waiting:
            break
        asyncio.run(asyncio.sleep(0.05))
    assert waiting[0]["route"] == [{"group": "Finance", "approvals": 1}]
    assert waiting[0]["reasons"] and all(isinstance(r, str) for r in waiting[0]["reasons"])


def test_open_conditions_can_be_written_tried_and_explained_through_the_tools(api):
    names = {tool.name for tool in asyncio.run(mcp.server.list_tools())}
    assert "list_fields" in names
    catalog = mcp.list_fields()["fields"]
    assert catalog[0]["name"] == "agent" and "fields.channel" not in [f["name"] for f in catalog]

    night = {
        "all": [
            {"field": "action", "op": "is", "value": "money_out"},
            {"field": "fields.channel", "op": "in", "value": ["partner", "marketplace"]},
        ]
    }
    rules = mcp.save_rule(
        name="Partner refunds would go to Finance",
        then="review",
        route=[{"group": "Finance", "approvals": 1}],
        match=night,
        observe=True,
    )
    assert rules["rules"][0]["match"] == night and rules["rules"][0]["observe"] is True
    with pytest.raises(ToolError, match="tests a field that does not exist: channel"):
        mcp.save_rule(name="x", then="deny", match={"field": "channel", "op": "is", "value": "a"})
    # An exception may take its bounds from the top of the tree.
    bounded = {
        "all": [
            {"field": "action", "op": "is", "value": "money_out"},
            {"field": "amount", "op": "lte", "value": 30},
        ]
    }
    mcp.save_rule(name="Small refunds", then="allow", match=bounded, position=1)

    sent = {"channel": "partner"}
    preview = mcp.preview_dispute_case("Please refund my order.", 60, fields=sent)
    assert preview["verdict"] == "REVIEW" and preview["rule"] is None
    assert [t["state"] for t in preview["trace"]][:2] == ["observing", "no_match"]
    assert preview["trace"][0]["tests"][1]["actual"] == "partner"
    bought = mcp.preview_purchase("api-credits-10k", fields={"cost_centre": "ops"})
    assert bought["verdict"] == "ALLOW" and bought["trace"][0]["state"] == "no_match"

    assert mcp.run_dispute_case("Please refund my order.", 60, fields=sent)["fields"] == sent
    assert mcp.run_purchase("api-credits-10k", fields={"cost_centre": "ops"})["fields"] == {
        "cost_centre": "ops"
    }
    for _ in range(100):
        if mcp.observed_report()["total"]:
            break
        asyncio.run(asyncio.sleep(0.05))
    assert mcp.observed_report()["by_rule"][0]["rule"] == "Partner refunds would go to Finance"
    seen = {f["name"]: f for f in mcp.list_fields()["fields"] if f["custom"]}
    assert seen["fields.channel"]["seen"] == 1 and seen["fields.channel"]["samples"] == ["partner"]
    assert seen["fields.cost_centre"]["seen"] == 1


def test_an_agent_is_registered_and_asks_through_the_tools(api):
    names = {tool.name for tool in asyncio.run(mcp.server.list_tools())}
    assert {"list_agents", "save_agent", "remove_agent", "preview_request", "send_request"} <= names
    assert mcp.list_agents() == {"agents": []}
    saved = mcp.save_agent("payables", "Accounts payable", alone_below=500)
    assert saved["id"] == "payables" and float(saved["alone_below"]) == 500
    assert [a["id"] for a in mcp.list_agents()["agents"]] == ["payables"]

    preview = mcp.preview_request("payables", "Pay INV-1", amount=1840, recipient="a@acme.example")
    assert preview["verdict"] == "REVIEW" and preview["trace"]
    assert api.get("/runs").json() == []
    small = mcp.send_request("payables", "Pay INV-1", amount=40, recipient="a@acme.example")
    assert small["status"] == "completed" and small["kind"] == "request"
    big = mcp.send_request(
        "payables", "Pay INV-2", amount=1840, recipient="a@acme.example", fields={"po": "PO-7"}
    )
    assert big["status"] == "awaiting_approval" and big["fields"] == {"po": "PO-7"}
    [waiting] = mcp.list_waiting()
    assert waiting["run_id"] == big["id"] and waiting["task"] == "Pay INV-2"
    assert waiting["action"] == "money_out" and float(waiting["amount"]) == 1840
    assert waiting["route"] == [{"group": "Finance", "approvals": 2}] and waiting["reasons"]
    assert mcp.get_dossier(big["id"])["subject"]["id"] == "a@acme.example"

    with pytest.raises(ToolError, match="404"):
        mcp.send_request("nobody", "x")
    with pytest.raises(ToolError, match="422"):
        mcp.save_agent("support", "x")
    assert mcp.remove_agent("payables")["id"] == "payables"
    assert mcp.list_agents() == {"agents": []}


def test_an_outcome_is_reported_through_the_tools_and_nothing_is_sent_again(api):
    names = {tool.name for tool in asyncio.run(mcp.server.list_tools())}
    assert "report_outcome" in names
    # Sending a waiting request again closes it, which is deciding it: no tool does that.
    assert not [n for n in names if "forward" in n or "return" in n or "again" in n]
    assert not hasattr(mcp, "run_again")
    mcp.save_agent("payables", "Accounts payable", alone_below=500)
    order = mcp.send_request("payables", "Order chairs", amount=40, recipient="a@acme.example")
    paid = mcp.send_request(
        "payables",
        "Pay INV-1",
        amount=40,
        recipient="a@acme.example",
        follows=order["id"],
        model="tiny",
        input_tokens=120,
        cost=0.0021,
    )
    assert paid["status"] == "completed" and paid["follows"] == order["id"]
    assert paid["usage"]["model"] == "tiny" and paid["usage"]["input_tokens"] == 120
    assert paid["usage"]["cost"] == "0.0021" and "usage" not in order

    done = mcp.report_outcome(paid["id"], executed=False, error="bank declined", duration_ms=900)
    assert done["status"] == "completed" and done["outcome"]["executed"] is False
    assert done["outcome"]["error"] == "bank declined"
    assert done["outcome"]["usage"]["duration_ms"] == 900
    assert mcp.get_run(paid["id"])["outcome"] == done["outcome"]
    with pytest.raises(ToolError, match="409"):
        mcp.report_outcome(paid["id"], executed=True)

    # A copy a person made through the API shows up as one in what is waiting.
    copy = api.post(f"/runs/{paid['id']}/again", json={"approver": "gui"}).json()
    [waiting] = mcp.list_waiting()
    assert waiting["run_id"] == copy["id"] and waiting["rerun_of"] == paid["id"]
    assert waiting["rerun_by"] == "gui" and waiting["forwards"] == []


def test_over_http_each_caller_is_held_to_the_credential_it_sent(tmp_path, monkeypatch):
    settings = Settings(
        _env_file=None, data_dir=tmp_path, payment_gateway="mock", approvers="ana:secret"
    )
    with TestClient(create_app(settings)) as client:
        monkeypatch.setattr(mcp, "http", client)
        # What the server was started with: an approver code, good for everything.
        client.headers["Authorization"] = "Bearer secret"
        body = {"name": "assistant", "scopes": ["rules:read", "requests:read"]}
        key = client.post("/keys", json=body).json()

        token = mcp._sent.set(f"Bearer {key['secret']}")
        try:
            assert mcp.get_rules()["rules"]
            with pytest.raises(ToolError, match="403.*rules:write"):
                mcp.set_observe_only(True)
        finally:
            mcp._sent.reset(token)
        # Over stdio the server's own code goes with the call. Over HTTP it never does.
        assert mcp.set_observe_only(False) == {"observe_only": False}
        monkeypatch.setattr(mcp, "_lend_code", False)
        with pytest.raises(ToolError, match="401"):
            mcp.get_rules()


def test_the_guide_for_an_agent_names_the_agent_and_code_that_runs(api):
    assert mcp.agent_guide("billing_bot")["registered"] is False
    mcp.save_agent("billing_bot", "Billing bot", alone_below=50)
    guide = mcp.agent_guide("billing_bot")
    assert guide["registered"] is True and guide["register_with"] is None
    assert guide["ask"]["body"]["agent"] == "billing_bot"
    compile(guide["python"], "guide", "exec")
    # What the guide says to send is what the server takes.
    assert mcp.send_request(**guide["ask"]["body"])["status"] == "awaiting_approval"


def test_the_audit_is_read_through_a_tool_and_its_rule_saved_only_observing(api):
    api.put("/agents/billing_bot", json={"name": "Billing", "alone_below": "50"})
    for _ in range(2):
        mcp.send_request("billing_bot", "Refund order 1182", amount=30, recipient="a@client.com")
    report = mcp.audit_findings()
    finding = next(f for f in report["findings"] if f["id"] == "repeats")
    assert finding["count"] == 1 and finding["backtest"]["alone"] == 1
    assert [t["id"] for t in report["tests"]][0] == "repeats"
    rule = finding["rule"]
    saved = mcp.save_rule(rule["name"], rule["then"], match=rule["match"], observe=True)
    assert saved["rules"][0]["observe"] is True
    assert next(f for f in mcp.audit_findings()["findings"] if f["id"] == "repeats")["already"]


def test_why_the_api_refused_reaches_the_assistant(api):
    # Only a ToolError's words are passed on; any other failure reads "Error executing tool".
    with pytest.raises(ToolError, match="Tollsign answered 422: .*does not exist$"):
        asyncio.run(mcp.server.call_tool("remove_group", {"name": "Finance"}))
