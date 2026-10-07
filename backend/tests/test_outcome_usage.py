"""What the agent says happened after the yes, what it cost, and what a request comes after."""

import csv
import io
import json
import threading
from types import SimpleNamespace

import httpx
import pytest
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver

from app import routing
from app.config import Settings
from app.planner import (
    FallbackPlanner,
    GeminiPlanner,
    OllamaPlanner,
    OpenAICompatPlanner,
    PlannedPurchase,
)
from app.schemas import RunCreate
from app.service import Runtime
from app.toolkit.planner import ToolkitPlanner
from tests.conftest import MANDATE
from tests.test_answers import (
    GUI,
    locked,  # noqa: F401 - a fixture
    packet_verifies,
    payloads,
    purchase,
    refund,
    run_of,
    say,
    wait_for,
)
from tests.test_requests import ask as send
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

USAGE = {
    "model": "claude-sonnet",
    "input_tokens": 1840,
    "output_tokens": 212,
    "cost": "0.012345",
    "cost_currency": "USD",
    "duration_ms": 5300,
}
PURCHASE = {
    "offer_id": "api-credits-10k",
    "amount": 12,
    "payee": "billing@datafeed.example",
    "justification": "Credits are low.",
}
DONE = ("completed", "denied", "failed", "paid")


def report(api, run_id, headers=None, **body):
    return api.post(f"/requests/{run_id}/outcome", json=body, headers=headers)


# -- what it cost the agent -------------------------------------------------------------------


def test_a_request_carries_what_the_agent_says_it_cost(client):  # noqa: F811
    rules(client)
    register(client)
    run = sent(client, usage=USAGE)
    assert run["usage"] == USAGE and run["status"] == "completed"
    assert payloads(client, run["id"], "run_started")[0]["usage"] == USAGE
    # Whatever is left out stays empty, and the currency of the cost has a default.
    partial = sent(client, usage={"duration_ms": 40})
    assert partial["usage"] == {
        "model": None,
        "input_tokens": None,
        "output_tokens": None,
        "cost": None,
        "cost_currency": "USD",
        "duration_ms": 40,
    }
    assert "usage" not in sent(client) and "usage" not in sent(client, usage=None)
    packet_verifies(client, run["id"])


@pytest.mark.parametrize(
    "usage",
    [
        {"model": "x" * 81},
        {"input_tokens": -1},
        {"output_tokens": -1},
        {"input_tokens": "many"},
        {"input_tokens": 10**13},
        {"cost": "-0.01"},
        {"cost": "1000000.01"},
        {"cost": "0.0000001"},
        {"cost_currency": "usd"},
        {"cost_currency": "DOLLARS"},
        {"duration_ms": -1},
        {"tokens": 5},
        "a lot",
    ],
)
def test_a_cost_that_does_not_fit_is_refused(client, usage):  # noqa: F811
    register(client)
    assert send(client, usage=usage).status_code == 422
    assert client.get("/runs").json() == []
    done = sent(client)
    assert report(client, done["id"], executed=True, usage=usage).status_code == 422
    assert "outcome" not in run_of(client, done["id"])


def test_no_rule_reads_what_an_agent_says_about_its_cost_or_its_outcome(client):  # noqa: F811
    register(client)
    names = [spec.name for spec in routing.FIELDS]
    assert not [n for n in names if n.startswith(("usage", "outcome", "follows"))]
    rules(client)
    run = sent(client, usage=USAGE)
    report(client, run["id"], executed=False, error="declined")
    listed = [f["name"] for f in client.get("/routing/fields").json()["fields"]]
    assert not [n for n in listed if "usage" in n or "outcome" in n or "follows" in n]
    doc = client.get("/routing").json()
    for field in ("usage.cost", "outcome.executed", "follows"):
        doc["rules"] = [rule("Cheap ones", "deny", cond(field, "is", "x"))]
        assert client.put("/routing", json=doc).status_code == 422
    # A cost of any size changes no verdict.
    dear = sent(client, usage=USAGE | {"cost": "999999"})
    assert dear["status"] == run["status"] == "completed" and dear["reason"] == run["reason"]


# -- what the agent did after the yes -----------------------------------------------------------


def test_the_agent_reports_once_what_it_did_after_the_yes(client):  # noqa: F811
    rules(client)
    register(client)
    run = sent(client)
    resp = report(client, run["id"], executed=True, reference="PAYOUT-77", usage=USAGE)
    assert resp.status_code == 200, resp.text
    done = resp.json()
    outcome = done["outcome"]
    assert outcome == {
        "executed": True,
        "reference": "PAYOUT-77",
        "error": None,
        "at": outcome["at"],
        "reported_by": None,
        "usage": USAGE,
    }
    # The decision was yes and stays yes: what happened next is a thing of its own.
    assert done["status"] == "completed" and done["reason"] == run["reason"]
    assert {k: v for k, v in done.items() if k != "outcome"} == run
    assert run_of(client, run["id"]) == done
    log = events(client, run["id"])
    assert log[-1]["type"] == "request_outcome" and log[-1]["payload"] == outcome
    second = report(client, run["id"], executed=False, error="changed my mind")
    assert second.status_code == 409 and "already reported" in second.json()["detail"]
    assert run_of(client, run["id"])["outcome"] == outcome
    assert packet_verifies(client, run["id"])["run"]["outcome"] == outcome


def test_a_failure_after_the_yes_is_on_the_run_for_a_person_to_see(client):  # noqa: F811
    rules(client)
    register(client)
    run = sent(client, amount="900.00")
    say(client, run["id"], action="approve", approver="gui")
    resp = report(client, run["id"], executed=False, error="=HYPERLINK(1) bank declined")
    assert resp.status_code == 200
    done = resp.json()
    assert done["status"] == "completed" and done["decided_by"] == "gui"
    assert done["outcome"]["executed"] is False and "usage" not in done["outcome"]
    assert done["outcome"]["error"] == "=HYPERLINK(1) bank declined"
    assert done["outcome"]["reference"] is None
    ok = sent(client)
    report(client, ok["id"], executed=True, reference="-1+cmd")
    rows = {r["id"]: r for r in csv.DictReader(io.StringIO(client.get("/export/runs.csv").text))}
    # Only whether it was carried out goes into the sheet, never the agent's text.
    assert rows[run["id"]]["outcome"] == "failed" and rows[ok["id"]]["outcome"] == "executed"
    assert "HYPERLINK" not in client.get("/export/runs.csv").text
    assert "cmd" not in client.get("/export/runs.csv").text


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"executed": "perhaps"},
        {"executed": True, "reference": "x" * 121},
        {"executed": False, "error": "x" * 501},
        {"executed": True, "status": "paid"},
        {"executed": True, "approved": True},
    ],
)
def test_an_outcome_that_does_not_fit_is_refused(client, body):  # noqa: F811
    rules(client)
    register(client)
    run = sent(client)
    assert report(client, run["id"], **body).status_code == 422
    assert "outcome" not in run_of(client, run["id"])


def test_only_a_request_that_got_a_yes_has_an_outcome(client):  # noqa: F811
    register(client)
    rules(client)
    assert report(client, "run_nope", executed=True).status_code == 404
    waiting = sent(client, amount="900.00")
    refused = sent(client, amount="900.00")
    say(client, refused["id"], action="reject", approver="gui")
    back = sent(client, amount="900.00")
    say(client, back["id"], action="return", approver="gui", note="fix it")
    others = (refund(client), purchase(client))
    for run in (waiting, refused, back, *others):
        resp = report(client, run["id"], executed=True)
        assert resp.status_code == 409 and "got a yes" in resp.json()["detail"]
        assert "outcome" not in run_of(client, run["id"])
    # A support run that completed is this server's own doing: there is nothing to report.
    routine = client.post("/toolkit/runs", json={"task": "t", "scenario": "routine"}).json()
    wait_for(client, routine["id"], *DONE)
    assert report(client, routine["id"], executed=True).status_code == 409


def test_an_agents_key_reports_only_on_its_own_requests(locked):  # noqa: F811
    register(locked, headers=GUI)
    register(locked, "treasury", headers=GUI)
    rules(locked, headers=GUI)
    scopes = ["requests:write", "requests:read"]
    payables = key(locked, "payables-bot", scopes, GUI, agent="payables")
    treasury = key(locked, "treasury-bot", scopes, GUI, agent="treasury")
    buyer = key(locked, "buyer-bot", scopes, GUI, agent="buyer")
    free = key(locked, "any-agent", ["requests:write"], GUI)
    reader = key(locked, "reader", ["requests:read", "rules:read"], GUI)
    decider = key(locked, "decider", ["decisions:write"], GUI)
    mine, theirs, third, fourth = (sent(locked, payables)["id"] for _ in range(4))

    assert report(locked, mine, executed=True).status_code == 401
    wrong = report(locked, mine, treasury, executed=True)
    assert wrong.status_code == 403 and "treasury" in wrong.json()["detail"]
    for other in (buyer, reader, decider):
        assert report(locked, mine, other, executed=True).status_code == 403
    assert "outcome" not in run_of(locked, mine, GUI)

    assert report(locked, mine, payables, executed=True).status_code == 200
    assert run_of(locked, mine, GUI)["outcome"]["reported_by"] == "key:payables-bot"
    assert report(locked, mine, payables, executed=False).status_code == 409
    # A key tied to no agent sends as any of them, and so reports for any; so does a person.
    assert report(locked, theirs, free, executed=True).json()["outcome"]["reported_by"] == (
        "key:any-agent"
    )
    assert report(locked, third, GUI, executed=True).json()["outcome"]["reported_by"] == "gui"
    assert payloads(locked, third, "request_outcome", GUI)[0]["reported_by"] == "gui"
    assert "outcome" not in run_of(locked, fourth, GUI)


# -- one request following another --------------------------------------------------------------


def test_a_request_names_the_run_it_comes_after(client):  # noqa: F811
    rules(client)
    register(client)
    order = sent(client, summary="Order 40 chairs", amount="90.00")
    payment = sent(client, follows=order["id"])
    assert payment["follows"] == order["id"]
    assert payloads(client, payment["id"], "run_started")[0]["follows"] == order["id"]
    # It names it and changes nothing: the verdict is what it would have been.
    alone = sent(client)
    assert (
        "follows" not in alone and "follows" not in payloads(client, alone["id"], "run_started")[0]
    )
    assert (payment["status"], payment["reason"]) == (alone["status"], alone["reason"])
    assert payment["routing"] == alone["routing"]
    # A run of any kind can be followed.
    bought = purchase(client)
    assert sent(client, follows=bought["id"])["follows"] == bought["id"]
    before = len(client.get("/runs").json())
    for missing in ("run_nope", "x" * 41, "", "'; DROP TABLE runs; --"):
        assert send(client, follows=missing).status_code == 422
    assert len(client.get("/runs").json()) == before
    packet_verifies(client, payment["id"])


def test_an_agents_key_may_name_any_run_it_follows(locked):  # noqa: F811
    register(locked, headers=GUI)
    register(locked, "purchasing", headers=GUI)
    rules(locked, headers=GUI)
    buys = key(locked, "purchasing-bot", ["requests:write"], GUI, agent="purchasing")
    pays = key(locked, "payables-bot", ["requests:write"], GUI, agent="payables")
    order = sent(locked, buys, agent="purchasing", summary="Order 40 chairs")
    assert sent(locked, pays, follows=order["id"])["follows"] == order["id"]


# -- two at once --------------------------------------------------------------------------------


@pytest.mark.parametrize(("then", "second"), [("deny", "denied"), ("review", "awaiting_approval")])
def test_two_copies_sent_at_the_same_moment_cannot_both_go_through_alone(client, then, second):  # noqa: F811
    register(client)
    rules(client, rule("Seen before", then, cond("fields.invoice_number", "seen_before", True)))
    for round_ in range(8):
        gate = threading.Barrier(2)
        got = []

        def post(number=f"INV-{round_}", gate=gate, got=got):
            gate.wait()
            got.append(send(client, fields={"invoice_number": number}))

        threads = [threading.Thread(target=post) for _ in range(2)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=20)
        assert [r.status_code for r in got] == [201, 201]
        assert sorted(r.json()["status"] for r in got) == sorted(["completed", second])
    assert client.get("/audit/verify").json()["valid"] is True


# -- what a model that planned reports ----------------------------------------------------------


def chat(content, **more):
    return httpx.Response(200, json={"choices": [{"message": {"content": content}}]} | more)


def compat(handler):
    transport = httpx.MockTransport(handler)
    http = httpx.AsyncClient(base_url="https://llm.test/v1/", transport=transport)
    return OpenAICompatPlanner("Groq", "", "key-abc", "tiny-model", client=http)


def talkative(request):
    usage = {"prompt_tokens": 812, "completion_tokens": 41, "total_tokens": 853}
    return chat(json.dumps(PURCHASE), model="tiny-model-0613", usage=usage)


def silent(request):
    return chat(json.dumps(PURCHASE))


@pytest.fixture
async def runtime(deps, tmp_path):
    async with AsyncSqliteSaver.from_conn_string(str(tmp_path / "ckpt.db")) as saver:
        yield Runtime(deps, saver)


async def planned(runtime, scenario=None):
    mandate_id = runtime.create_mandate(MANDATE).id
    created = runtime.start_run(RunCreate(task="t", mandate_id=mandate_id, scenario=scenario))
    await runtime.wait_idle()
    run = runtime.store.get_run(created["id"])
    return run, {e.type: e.payload for e in runtime.store.events(run_id=run["id"])}


async def test_a_purchase_a_model_planned_records_what_the_model_reported(runtime, deps):
    deps.llm_planner = FallbackPlanner([compat(talkative)])
    run, log = await planned(runtime)
    assert run["status"] == "paid"
    usage = run["usage"]
    assert usage == {
        "model": "tiny-model-0613",
        "input_tokens": 812,
        "output_tokens": 41,
        "cost": None,
        "cost_currency": "USD",
        "duration_ms": usage["duration_ms"],
    }
    assert isinstance(usage["duration_ms"], int) and 0 <= usage["duration_ms"] < 60_000
    # In the entry the plan already had, next to the intent as it always was.
    assert log["spend_intent"] == run["intent"] | {"usage": usage}
    assert log["agent_planning"] == {"task": "t"}


async def test_a_model_that_reports_nothing_leaves_the_counts_empty(runtime, deps):
    deps.llm_planner = FallbackPlanner([compat(silent)])
    run, log = await planned(runtime)
    usage = run["usage"]
    assert usage["model"] == "tiny-model" and usage["duration_ms"] >= 0
    assert usage["input_tokens"] is None and usage["output_tokens"] is None
    assert usage["cost"] is None and log["spend_intent"]["usage"] == usage


async def test_a_scripted_purchase_has_no_model_and_no_usage(runtime, deps):
    deps.llm_planner = FallbackPlanner([compat(talkative)])
    run, log = await planned(runtime, "auto_approve")
    assert run["status"] == "paid" and "usage" not in run
    assert log["spend_intent"] == run["intent"]


async def test_a_planner_that_fails_ends_the_run_with_the_error_in_the_log(runtime, deps):
    deps.llm_planner = FallbackPlanner([compat(lambda r: httpx.Response(429, text="slow down"))])
    run, log = await planned(runtime)
    assert run["status"] == "failed" and "Groq returned 429: slow down" in run["reason"]
    assert log["run_finished"] == {"status": "failed", "reason": run["reason"]}
    assert "usage" not in run and "spend_intent" not in log


async def test_what_a_model_says_about_itself_is_read_as_untrusted():
    def odd(request):
        usage = {"prompt_tokens": "lots", "completion_tokens": -5}
        return chat(json.dumps(PURCHASE), model="m" * 200, usage=usage)

    mandate = Runtime.create_mandate.__annotations__ and SimpleNamespace(id="mdt_x")
    _, reported = await compat(odd).plan_measured("t", mandate, None)
    assert reported == {"model": "m" * 80, "input_tokens": None, "output_tokens": None}
    for body in (
        {"usage": "none"},
        {"usage": None, "model": None},
        {"usage": {"prompt_tokens": True}},
    ):
        _, reported = await compat(
            lambda r, body=body: chat(json.dumps(PURCHASE), **body)
        ).plan_measured("t", mandate, None)
        assert reported == {"model": "tiny-model", "input_tokens": None, "output_tokens": None}


async def test_gemini_reports_its_token_counts():
    def handler(request):
        body = {"candidates": [{"content": {"parts": [{"text": json.dumps(PURCHASE)}]}}]}
        body |= {"usageMetadata": {"promptTokenCount": 900, "candidatesTokenCount": 33}}
        return httpx.Response(200, json=body | {"modelVersion": "gemini-2.5-flash-001"})

    http = httpx.AsyncClient(base_url="https://g.test", transport=httpx.MockTransport(handler))
    planner = GeminiPlanner("key", "gemini-2.5-flash", client=http)
    intent, reported = await planner.plan_measured("t", SimpleNamespace(id="mdt_x"), None)
    assert intent.offer_id == "api-credits-10k"
    assert reported == {
        "model": "gemini-2.5-flash-001",
        "input_tokens": 900,
        "output_tokens": 33,
    }


class StubChat:
    """Stands for a LangChain model asked for a structured answer with the raw message kept."""

    def __init__(self, message):
        self.message = message

    async def ainvoke(self, messages):
        return {
            "raw": self.message,
            "parsed": PlannedPurchase.model_validate(PURCHASE),
            "parsing_error": None,
        }


@pytest.mark.parametrize(
    ("message", "reported"),
    [
        (
            SimpleNamespace(
                usage_metadata={"input_tokens": 700, "output_tokens": 25, "total_tokens": 725},
                response_metadata={"model": "llama3.2:3b", "done": True},
            ),
            {"model": "llama3.2:3b", "input_tokens": 700, "output_tokens": 25},
        ),
        # A message with no counts at all, and no message.
        (
            SimpleNamespace(usage_metadata=None, response_metadata={}),
            {"model": "llama3.2", "input_tokens": None, "output_tokens": None},
        ),
        (SimpleNamespace(), {"model": "llama3.2", "input_tokens": None, "output_tokens": None}),
        (None, {"model": "llama3.2", "input_tokens": None, "output_tokens": None}),
    ],
)
async def test_a_langchain_model_reports_tokens_when_it_has_them(runtime, deps, message, reported):
    planner = OllamaPlanner("llama3.2", "http://127.0.0.1:1")
    planner._llm = StubChat(message)
    deps.llm_planner = FallbackPlanner([planner])
    run, log = await planned(runtime)
    assert run["status"] == "paid"
    assert {k: run["usage"][k] for k in reported} == reported
    assert run["usage"]["cost"] is None and run["usage"]["duration_ms"] >= 0
    assert log["spend_intent"]["usage"] == run["usage"]


def support_planner(handler):
    settings = Settings(_env_file=None, llm_provider="groq", groq_api_key="k", groq_model="tiny")
    return ToolkitPlanner(
        settings, client=httpx.AsyncClient(transport=httpx.MockTransport(handler))
    )


PLAN = json.dumps({"calls": [{"tool": "list_disputes", "params": {}, "why": "Look first."}]})


def free_form(api, handler):
    api.app.state.runtime.toolkit.planner = support_planner(handler)
    run_id = api.post("/toolkit/runs", json={"task": "Where is my order?"}).json()["id"]
    return wait_for(api, run_id, *DONE)


def test_a_support_task_a_model_planned_records_what_the_model_reported(client):  # noqa: F811
    usage = {"prompt_tokens": 420, "completion_tokens": 18}
    run = free_form(client, lambda r: chat(PLAN, model="tiny-0613", usage=usage))
    assert run["status"] == "completed", run.get("reason")
    told = run["usage"]
    assert (told["model"], told["input_tokens"], told["output_tokens"]) == ("tiny-0613", 420, 18)
    assert told["cost"] is None and told["cost_currency"] == "USD" and told["duration_ms"] >= 0
    [plan] = payloads(client, run["id"], "agent_plan")
    assert plan == {"calls": run["calls"], "usage": told}

    quiet = free_form(client, lambda r: chat(PLAN))
    assert quiet["usage"]["model"] == "tiny" and quiet["usage"]["input_tokens"] is None
    assert quiet["usage"]["output_tokens"] is None and quiet["usage"]["duration_ms"] >= 0

    # A scripted task has no model, and its entry is as it always was.
    routine = client.post("/toolkit/runs", json={"task": "t", "scenario": "routine"}).json()
    routine = wait_for(client, routine["id"], *DONE)
    assert "usage" not in routine
    assert set(payloads(client, routine["id"], "agent_plan")[0]) == {"calls"}


def test_a_support_planner_that_fails_ends_the_run_with_the_error_in_the_log(client):  # noqa: F811
    run = free_form(client, lambda r: httpx.Response(503, text="overloaded"))
    assert run["status"] == "failed" and run["reason"] == "The agent could not plan: groq: 503"
    assert "usage" not in run
    log = events(client, run["id"])
    assert log[-1]["type"] == "run_finished"
    assert log[-1]["payload"] == {"status": "failed", "reason": run["reason"]}
