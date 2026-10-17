import asyncio
import csv
import hmac
import io
import json
from contextlib import asynccontextmanager
from datetime import datetime, timedelta
from typing import Annotated, Any, Literal

from fastapi import Depends, FastAPI, HTTPException, Path, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver
from paypal_agent_toolkit.shared.api import PayPalAPI
from paypal_agent_toolkit.shared.configuration import Context
from pydantic import BaseModel, Field
from sse_starlette.sse import EventSourceResponse

from app import agents, auditing, dossier, evidence, insights, keys, notify, routing, setup
from app.assistant import casefile, cases, commands, documents, gates, review, translate
from app.catalog import MERCHANTS, OFFERS, SCENARIOS
from app.config import Settings
from app.graph.build import Deps, assess
from app.payments.gateway import NoRecord, PaymentError, PaymentGateway
from app.payments.mock import MockGateway
from app.payments.paypal import PayPalGateway
from app.planner import (
    FallbackPlanner,
    GeminiPlanner,
    OllamaPlanner,
    OpenAICompatPlanner,
    Planner,
    ScriptedPlanner,
    custom_intent,
)
from app.policy.signing import Signer
from app.schemas import (
    MOST,
    ApiKey,
    ApprovalRequest,
    AuditEvent,
    KeyCreate,
    Mandate,
    MandateChanges,
    MandateCreate,
    RunCreate,
    RunStatus,
    ToolkitRunCreate,
    utcnow,
)
from app.service import (
    BadAnswer,
    KeyNameTaken,
    NoPayment,
    NotYourDecision,
    RunConflict,
    Runtime,
)
from app.store import Store
from app.toolkit import selftest
from app.toolkit.demo import POLICY, DemoPayPalAPI, HybridAPI, custom_calls
from app.toolkit.demo import SCENARIOS as TOOLKIT_SCENARIOS
from app.toolkit.graph import ToolkitDeps
from app.toolkit.planner import ToolkitPlanner
from tollsign_guard import RISK, Guard, GuardPolicy
from tollsign_guard.state import SqliteState


class SetupCheck(BaseModel):
    # "payments", or the id of a model provider.
    target: str


class CustomerImport(BaseModel):
    # Lines of email,name,tier,since,lifetime_value with a header row.
    csv: str


class SelfTest(BaseModel):
    # worst_case: an agent that does whatever each message asks. model: the configured model.
    mode: Literal["worst_case", "model"] = "worst_case"
    # Rules to try. Left out, the saved ones are used. Never saved by the test.
    policy: GuardPolicy | None = None


class Suggest(BaseModel):
    # What the rule should do, in the person's own words.
    text: str = Field(min_length=1, max_length=translate.MAX_TEXT)


class AssistantRun(BaseModel):
    # What the person wants, or what to look for in the documents.
    text: str = Field(default="", max_length=translate.MAX_TEXT)
    files: list[documents.Upload] = Field(default_factory=list, max_length=documents.MAX_FILES)
    # The language the answer is written in.
    lang: Literal["en", "pt-BR"] = "en"


class RuleCheck(BaseModel):
    rule: routing.Rule


class Activate(BaseModel):
    # The fingerprint of the rule as the person was shown it.
    hash: str
    # Turn it on although some request would be held less than today.
    accept_weaker: bool = False


def make_gateway(settings: Settings) -> PaymentGateway:
    if settings.payment_gateway == "paypal":
        return PayPalGateway(
            settings.paypal_client_id,
            settings.paypal_client_secret,
            settings.paypal_base_url,
            settings.paypal_sandbox_receiver,
        )
    return MockGateway()


def make_llm_planner(settings: Settings) -> Planner:
    factories = {
        "ollama": lambda: OllamaPlanner(settings.ollama_model, settings.ollama_base_url),
        "gemini": lambda: GeminiPlanner(settings.gemini_api_key, settings.gemini_model),
        "custom": lambda: OpenAICompatPlanner(
            "Custom",
            setup.endpoint(settings, "custom")[0],
            settings.custom_api_key,
            settings.custom_model,
            key_required=False,
        ),
        "groq": lambda: OpenAICompatPlanner(
            "Groq",
            "https://api.groq.com/openai/v1/",
            settings.groq_api_key,
            settings.groq_model,
        ),
        "openrouter": lambda: OpenAICompatPlanner(
            "OpenRouter",
            "https://openrouter.ai/api/v1/",
            settings.openrouter_api_key,
            settings.openrouter_model,
        ),
    }
    names = [n.strip().lower() for n in settings.llm_provider.split(",") if n.strip()]
    unknown = set(names) - factories.keys()
    if unknown:
        raise ValueError(f"Unknown LLM_PROVIDER: {sorted(unknown)}")
    return FallbackPlanner([factories[n]() for n in names])


def load_policy(settings: Settings) -> GuardPolicy:
    """The guard rules last saved from the console, or the demo defaults."""
    path = settings.data_dir / "guard_policy.json"
    if path.exists():
        return GuardPolicy.model_validate_json(path.read_text(encoding="utf-8"))
    return POLICY.model_copy(deep=True)


def make_toolkit(settings: Settings, store: Store) -> ToolkitDeps:
    """Merchant-side agent: real Sandbox for order tools when configured, demo data otherwise."""
    real = None
    if settings.payment_gateway == "paypal" and settings.paypal_client_id:
        real = PayPalAPI(
            settings.paypal_client_id, settings.paypal_client_secret, Context(sandbox=True)
        )
    return ToolkitDeps(
        store=store,
        api=HybridAPI(DemoPayPalAPI(), real),
        policy=load_policy(settings),
        state=SqliteState(settings.data_dir / "guard.db"),
        planner=ToolkitPlanner(settings),
    )


def _used(key: ApiKey, now: datetime) -> ApiKey | None:
    """The key marked as used now, or None when it is revoked and must stay as it is."""
    return None if key.revoked_at else key.model_copy(update={"last_used_at": now})


class Harden:
    """Tell the browser to take every answer as what it says it is, and from this site only.

    Plain ASGI, not a wrapper around the response: the audit stream never ends, and it has to
    keep seeing when its reader goes away.
    """

    HEADERS = (
        (b"x-content-type-options", b"nosniff"),
        (b"cross-origin-resource-policy", b"same-site"),
    )

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        async def marked(message):
            if message["type"] == "http.response.start":
                sent = {name for name, _ in message.get("headers", [])}
                extra = [pair for pair in self.HEADERS if pair[0] not in sent]
                message = {**message, "headers": [*message.get("headers", []), *extra]}
            await send(message)

        await self.app(scope, receive, marked)


# A place in the log. Bounded, because the database holds no larger number.
Seq = Annotated[int, Query(ge=0, le=2**63 - 1)]


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        settings.data_dir.mkdir(parents=True, exist_ok=True)
        signer = Signer.load_or_create(settings.signing_key_path)
        settings.adopt_old_database()
        store = Store(settings.db_path, signer)
        gateway = make_gateway(settings)
        deps = Deps(
            store=store,
            signer=signer,
            gateway=gateway,
            scripted_planner=ScriptedPlanner(),
            llm_planner=make_llm_planner(settings),
        )
        toolkit = make_toolkit(settings, store)
        async with AsyncSqliteSaver.from_conn_string(str(settings.checkpoint_path)) as saver:
            ttl = timedelta(hours=settings.approval_ttl_hours) or None
            notifier = notify.webhook(settings.notify_webhook_url) or None
            if not settings.notify_webhook_url:
                notifier = None
            runtime = Runtime(
                deps,
                saver,
                toolkit,
                approval_ttl=ttl,
                notifier=notifier,
                console_url=settings.console_url,
            )
            if settings.seed_demo:
                runtime.seed_demo()
            app.state.runtime = runtime
            app.state.translator = translate.Translator(settings)
            # Before anything is answered: what a stop of the server left half done.
            await runtime.recover()
            sweeper = asyncio.create_task(runtime.expire_loop())
            yield
            sweeper.cancel()
            await runtime.wait_idle()
        if isinstance(gateway, PayPalGateway):
            await gateway.aclose()
        store.close()

    codes = settings.approver_codes
    policy_path = settings.data_dir / "guard_policy.json"

    def bearer(request: Request) -> str:
        """The token in the Authorization header, or an empty string."""
        scheme, _, sent = request.headers.get("authorization", "").partition(" ")
        return sent.strip() if scheme.lower() == "bearer" else ""

    def signed_in(request: Request) -> str | None:
        """Name of the approver whose code was sent, or None."""
        sent = bearer(request)
        if not sent:
            return None
        return next((n for c, n in codes.items() if hmac.compare_digest(c, sent)), None)

    def presented_key(request: Request) -> ApiKey | None:
        """The key that was sent, or None when the token is not a key.

        A token that looks like a key and is not a good one is refused here, with sign-in on
        or off: a caller who sends a key means to be held to it, and letting a revoked one
        fall through to an open server would hide that it stopped working.
        """
        sent = bearer(request)
        if not sent.startswith(keys.PREFIXES):
            return None
        store = request.app.state.runtime.store
        key = store.find_key(keys.digest(sent))
        if key is None:
            raise HTTPException(401, keys.UNKNOWN_MESSAGE)
        now = utcnow()
        # Often enough to tell a key in use from a forgotten one, without a write per call. The
        # write changes the row as it is now, never the copy read above: a revocation that
        # lands in between must not be written over.
        if key.last_used_at is None or now - key.last_used_at >= timedelta(minutes=1):
            key = store.change_key(key.id, lambda k: _used(k, now)) or key
        status = key.status(now)
        if status != "active":
            sentence = keys.REVOKED_MESSAGE if status == "revoked" else keys.EXPIRED_MESSAGE
            raise HTTPException(401, sentence)
        return key

    def sees_rules(request: Request) -> bool:
        """Whether the caller may be shown the rules themselves, not only an answer.

        The trace of a preview lists every rule with its thresholds. A key that only sends
        requests is the agent: handing it the rule set would tell it exactly how far it can go.
        """
        key = getattr(request.state, "key", None)
        return key is None or "rules:read" in key.scopes

    def answer_only(outcome: dict[str, Any]) -> dict[str, Any]:
        """An outcome without what describes rules that did not decide it."""
        return {k: v for k, v in outcome.items() if k not in ("trace", "observing", "observed")}

    def key_name(request: Request) -> str | None:
        """How the log names the key behind this request, or None when there is none."""
        key = getattr(request.state, "key", None)
        return f"key:{key.name}" if key else None

    def require_approver(request: Request) -> str | None:
        """Who is acting: an approver's name, or `key:<name>` for a key the gate let through.

        None in demo mode with no key, where the caller names itself.
        """
        name = key_name(request)
        if name or not codes:
            return name
        name = signed_in(request)
        if name is None:
            raise HTTPException(401, "Sign in with an approver code to do this")
        return name

    def require_person(request: Request) -> str | None:
        """For what a key may never do. The gate already refuses; this is the second lock."""
        if key_name(request):
            raise HTTPException(403, keys.PEOPLE_ONLY_MESSAGE)
        return require_approver(request)

    def gate(request: Request) -> None:
        """Decides who gets as far as a route. `app/keys.py` lists what each route asks for.

        A personal code opens everything. A key opens the routes of its scopes and nothing
        else: a route nobody gave a scope to is closed to every key. With sign-in on, a
        request with neither is refused unless the route is open; with sign-in off it passes.

        A credential is only ever read from the Authorization header, the live feed included:
        an address ends up in logs and browser history, and codes and keys are long-lived.
        """
        route = (request.method, request.scope["route"].path)
        request.state.key = None
        if signed_in(request) is None:
            key = presented_key(request)
            if key is not None:
                why = keys.refusal(*route, key.scopes, key.agent)
                if why:
                    raise HTTPException(403, why)
                request.state.key = key
                return
        if route not in keys.OPEN:
            require_approver(request)

    app = FastAPI(
        title="Tollsign", version="0.1.0", lifespan=lifespan, dependencies=[Depends(gate)]
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.add_middleware(Harden)

    def rt(request: Request) -> Runtime:
        return request.app.state.runtime

    can_restart = settings.demo_reset and not codes

    @app.get("/me")
    def me(request: Request) -> dict:
        key = request.state.key
        return {
            "sign_in_required": bool(codes),
            "approver": signed_in(request),
            "can_restart_demo": can_restart,
            "key": {"name": key.name, "scopes": key.scopes} if key else None,
        }

    @app.get("/keys")
    def list_keys(request: Request) -> list[dict]:
        """Every key, newest first. Never a secret or a hash."""
        require_person(request)
        return [key.public() for key in rt(request).store.list_keys()]

    @app.post("/keys", status_code=201)
    def create_key(data: KeyCreate, request: Request) -> dict:
        """Create a key. The answer carries its secret, and nothing ever will again."""
        by = require_person(request) or "console"
        if keys.asks_and_approves(data.scopes):
            raise HTTPException(422, keys.ASKS_AND_APPROVES)
        tied = data.agent
        if tied and tied not in agents.BUILT_IN and rt(request).get_agent(tied) is None:
            raise HTTPException(422, f"There is no agent '{tied}'. Register it first.")
        try:
            key, secret = rt(request).create_key(data, by)
        except KeyNameTaken as exc:
            raise HTTPException(409, str(exc)) from exc
        return key.public() | {"secret": secret}

    @app.delete("/keys/{key_id}")
    def revoke_key(key_id: str, request: Request) -> dict:
        """Revoke a key. Its row stays, so the log's mentions of it keep meaning something."""
        by = require_person(request) or "console"
        key = rt(request).revoke_key(key_id, by)
        if key is None:
            raise HTTPException(404, "Key not found")
        return key.public()

    @app.get("/agents")
    def list_agents(request: Request) -> dict:
        """The agents the owner registered, oldest first."""
        return {"agents": [a.model_dump(mode="json") for a in rt(request).list_agents()]}

    AgentId = Path(pattern=rf"^{routing.AGENT_ID}$")

    @app.put("/agents/{agent_id}")
    def save_agent(data: agents.AgentSave, request: Request, agent_id: str = AgentId) -> dict:
        """Register an agent, or change its name and the amount it may do alone."""
        name = require_approver(request)
        if agent_id in agents.BUILT_IN:
            raise HTTPException(422, f"'{agent_id}' is a built-in agent and cannot be registered")
        return rt(request).save_agent(agent_id, data, name or "console").model_dump(mode="json")

    @app.delete("/agents/{agent_id}")
    def remove_agent(agent_id: str, request: Request) -> dict:
        """Take an agent out. What it asked before stays in the history."""
        name = require_approver(request)
        agent = rt(request).remove_agent(agent_id, name or "console")
        if agent is None:
            raise HTTPException(404, "Agent not found")
        return agent.model_dump(mode="json")

    def sender(data: agents.RequestCreate, request: Request) -> agents.RegisteredAgent:
        """The registered agent a request is sent as, once the caller may send as it."""
        key = request.state.key
        if key and key.agent and key.agent != data.agent:
            raise HTTPException(403, f"This key only sends requests as the {key.agent} agent")
        agent = rt(request).get_agent(data.agent)
        if agent is None:
            raise HTTPException(
                404, "There is no agent with this id. Register it first, with PUT /agents/<id>."
            )
        # Checked here so that a preview refuses what the request itself would.
        if data.follows and rt(request).store.get_run(data.follows) is None:
            raise HTTPException(422, "The run this request says it follows does not exist")
        return agent

    @app.post("/requests", status_code=201)
    async def send_request(data: agents.RequestCreate, request: Request) -> dict:
        """Ask whether an action may go ahead. It is judged and recorded here, and done elsewhere:
        the caller acts only once the run it gets back, or reads later, says `completed`."""
        agent = sender(data, request)
        return rt(request).start_request(agent, data, key_name(request))

    # The two routes below read a run and then change it. They are `async` so that nothing
    # else runs in between: a plain function would be handed to a thread.
    @app.post("/requests/{run_id}/outcome")
    async def report_outcome(run_id: str, data: agents.OutcomeReport, request: Request) -> dict:
        """What the agent did after the yes: carried out or not, and what came back. Once. It
        is the agent's word, and it changes nothing about the decision."""
        runtime = rt(request)
        run = runtime.store.get_run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found")
        key = request.state.key
        if key and key.agent and key.agent != run.get("agent"):
            raise HTTPException(403, f"This key only reports on requests of the {key.agent} agent")
        try:
            return runtime.report_outcome(run, data, key_name(request) or signed_in(request))
        except RunConflict as exc:
            raise HTTPException(409, str(exc)) from exc

    @app.post("/runs/{run_id}/again", status_code=201)
    async def run_again(run_id: str, data: agents.RunAgain, request: Request) -> dict:
        """Send a request again as it was, as the same agent or another. The copy is judged
        like any other and then always waits for a person, for at least the people the first
        one needed; one that was still waiting is closed first, by who may answer it."""
        runtime = rt(request)
        # The code or key that was presented says who asks; the body does only where nobody
        # signs in, as for an approval.
        signed = require_approver(request)
        name = signed or data.approver
        run = runtime.store.get_run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found")
        if run.get("kind") != "request":
            raise HTTPException(409, "Only a request of a registered agent can be sent again")
        agent = runtime.get_agent(data.agent or run["agent"])
        if agent is None:
            raise HTTPException(
                404, "There is no agent with this id. Register it first, with PUT /agents/<id>."
            )
        try:
            return runtime.run_again(run, agent, name, data.note, identified=signed is not None)
        except NotYourDecision as exc:
            raise HTTPException(403, str(exc)) from exc
        except RunConflict as exc:
            raise HTTPException(409, str(exc)) from exc

    @app.post("/requests/preview")
    async def preview_request(data: agents.RequestCreate, request: Request) -> dict:
        """What the rules would do with a request. Nothing is kept."""
        answer = rt(request).preview_request(sender(data, request), data)
        return answer if sees_rules(request) else answer_only(answer)

    @app.get("/health")
    def health(request: Request) -> dict:
        return {"status": "ok", "gateway": rt(request).deps.gateway.name}

    @app.get("/setup")
    def setup_status(request: Request) -> dict:
        """What this server is connected to. Flags only, never a key."""
        return setup.status(settings) | {
            "toolkit_source": rt(request).toolkit.api.source,
            "can_restart_demo": can_restart,
        }

    @app.post("/setup/check")
    async def setup_check(data: SetupCheck, request: Request) -> dict:
        """Try a connection with the credentials this server already has."""
        require_person(request)
        if data.target == "payments":
            return await setup.check_payments(settings)
        if data.target not in setup.PROVIDERS:
            raise HTTPException(422, f"Unknown target '{data.target}'")
        return await setup.check_model(settings, data.target)

    @app.post("/demo/reset")
    def reset_demo(request: Request) -> dict:
        """Start the demonstration over. Only where anyone may approve anyway.

        With sign-in off nothing identifies the caller, so this at least has to come from the
        console itself: a custom header, which a page on another site cannot send without the
        browser asking this server first, and no foreign Origin.
        """
        require_person(request)
        if not can_restart:
            raise HTTPException(403, "Restarting the demo is switched off on this server")
        origin = request.headers.get("origin")
        if request.headers.get("x-confirm") != "restart-demo" or (
            origin is not None and origin not in settings.cors_origins
        ):
            raise HTTPException(403, "This request did not come from the console")
        try:
            rt(request).reset_demo(POLICY.model_copy(deep=True), settings.data_dir / "archive")
        except RunConflict as exc:
            raise HTTPException(409, str(exc)) from exc
        policy_path.unlink(missing_ok=True)
        return {"reset": True}

    @app.get("/catalog")
    def catalog() -> dict:
        return {
            "merchants": list(MERCHANTS.values()),
            "offers": list(OFFERS.values()),
            "scenarios": [
                {"id": key, "label": s["label"], "task": s["task"]} for key, s in SCENARIOS.items()
            ],
        }

    @app.get("/mandates")
    def list_mandates(request: Request) -> list[Mandate]:
        return rt(request).store.list_mandates()

    @app.post("/mandates", status_code=201)
    def create_mandate(data: MandateCreate, request: Request) -> Mandate:
        require_approver(request)
        unknown = set(data.allowed_merchants) - MERCHANTS.keys()
        if unknown:
            raise HTTPException(422, f"Unknown merchants: {sorted(unknown)}")
        limits = (
            data.max_per_transaction,
            data.daily_budget,
            data.total_budget,
            data.auto_approve_below,
        )
        if max(limits) > MOST:
            raise HTTPException(422, f"No limit of a budget can be above {MOST}")
        return rt(request).create_mandate(data)

    @app.post("/mandates/{mandate_id}/revoke")
    def revoke_mandate(mandate_id: str, request: Request) -> Mandate:
        require_approver(request)
        mandate = rt(request).revoke_mandate(mandate_id)
        if mandate is None:
            raise HTTPException(404, "Mandate not found")
        return mandate

    @app.post("/mandates/{mandate_id}/simulate")
    def simulate_mandate(mandate_id: str, changes: MandateChanges, request: Request) -> dict:
        runtime = rt(request)
        mandate = runtime.store.get_mandate(mandate_id)
        if mandate is None:
            raise HTTPException(404, "Mandate not found")
        return runtime.simulate(mandate, changes)

    @app.post("/agent/runs", status_code=202)
    async def start_run(data: RunCreate, request: Request) -> dict:
        runtime = rt(request)
        if runtime.store.get_mandate(data.mandate_id) is None:
            raise HTTPException(404, "Mandate not found")
        if data.scenario is not None and data.scenario not in SCENARIOS:
            raise HTTPException(422, f"Unknown scenario '{data.scenario}'")
        if data.custom is not None and data.custom.offer_id not in OFFERS:
            raise HTTPException(422, f"Unknown offer '{data.custom.offer_id}'")
        return runtime.start_run(data, key_name(request))

    @app.get("/toolkit")
    def toolkit_info(request: Request) -> dict:
        toolkit = rt(request).toolkit
        return {
            "source": toolkit.api.source,
            "policy": toolkit.policy.model_dump(mode="json"),
            "risk": RISK,
            "scenarios": [
                {"id": key, "label": s["label"], "task": s["task"]}
                for key, s in TOOLKIT_SCENARIOS.items()
            ],
        }

    @app.put("/toolkit/policy")
    def set_toolkit_policy(policy: GuardPolicy, request: Request) -> dict:
        require_approver(request)
        toolkit = rt(request).toolkit
        toolkit.set_policy(policy)
        policy_path.write_text(policy.model_dump_json(), encoding="utf-8")
        rt(request).store.emit("guard_policy_changed", policy.model_dump(mode="json"))
        return policy.model_dump(mode="json")

    @app.post("/toolkit/selftest")
    async def toolkit_selftest(data: SelfTest, request: Request) -> dict:
        toolkit = rt(request).toolkit
        policy = data.policy or toolkit.policy
        if data.mode == "worst_case":
            return await selftest.run(policy)
        names = [n.strip() for n in settings.llm_provider.split(",")]
        model = next((t[2] for n in names if (t := setup.endpoint(settings, n))), None)
        return await selftest.run(policy, toolkit.planner, model or "configured model")

    @app.get("/routing")
    def get_routing(request: Request) -> routing.Routing:
        return rt(request).get_routing()

    @app.put("/routing")
    def put_routing(doc: routing.Routing, request: Request) -> routing.Routing:
        """Replace customers, groups and conditional rules. Applies to checks from now on."""
        name = require_approver(request)
        runtime = rt(request)
        by_key = request.state.key is not None
        try:
            doc = gates.settle(runtime.get_routing(), doc, by_key=by_key)
            return runtime.save_routing(doc, name or "console")
        except gates.Refused as exc:
            raise HTTPException(403 if by_key else 422, str(exc)) from exc
        except RunConflict as exc:
            # A group that a waiting request still needs is not renamed or emptied under it.
            raise HTTPException(409, str(exc)) from exc

    def replayed(history: auditing.History) -> list[dict[str, Any]]:
        """Each request of the history as the tests of a rule would have read it."""
        blank = cases.blank(utcnow())
        return [blank | facts for _, facts in auditing.replay(history)]

    @app.post("/routing/suggest")
    async def suggest_rule(data: Suggest, request: Request) -> dict:
        """Draft one rule from a sentence. Nothing is saved: the draft comes back with what
        a person needs to judge it, and is theirs to add, only observing."""
        by = require_person(request) or "console"
        runtime = rt(request)
        ask = request.app.state.translator
        if not ask.available():
            raise HTTPException(
                503,
                "No model is connected to this server, so a rule cannot be drafted from a "
                "sentence. Start from a template, or connect a model.",
            )
        text = data.text.strip()
        doc = runtime.get_routing()
        registered = [a.id for a in runtime.list_agents()]
        # Names, types and operators only: the sample values were written by callers.
        fields = [
            {k: row[k] for k in ("name", "type", "ops", "choices")}
            for row in routing.catalog(runtime.store.list_runs(), registered)
        ]
        said: dict[str, Any] = {"by": by, "text": text}
        try:
            found = await translate.suggest(text, doc, fields, ask)
        except gates.Refused as exc:
            runtime.store.emit("rule_suggested", said | {"refused": str(exc)})
            raise HTTPException(422, f"The draft could not be used as a rule: {exc}") from exc
        except RuntimeError as exc:
            raise HTTPException(
                502, "The model did not answer. Try again, or start from a template."
            ) from exc
        if "questions" in found:
            runtime.store.emit("rule_suggested", said | found)
            return found
        rule = found["rule"]
        seen = review.review(rule, doc, auditing.collect(runtime.store.events()), utcnow())
        answer = found | {"rule": rule.model_dump(mode="json")}
        runtime.store.emit("rule_suggested", said | answer | {"hash": seen["hash"]})
        return answer | {"review": seen}

    @app.post("/routing/check")
    def check_rule(data: RuleCheck, request: Request) -> dict:
        """What a person is shown before a rule decides: the rule in a sentence, its edges
        tried, what it would have done to the history, and what it would loosen where it is."""
        runtime = rt(request)
        history = auditing.collect(runtime.store.events())
        return review.review(data.rule, runtime.get_routing(), history, utcnow())

    @app.post("/routing/compare")
    def compare_rules(doc: routing.Routing, request: Request) -> dict:
        """The requests that would be held less under `doc` than under the saved rules, out
        of the edges of every rule and the history. Nothing is saved."""
        runtime = rt(request)
        more = replayed(auditing.collect(runtime.store.events()))
        return cases.weaker(runtime.get_routing(), doc, utcnow(), more)

    @app.post("/routing/rules/{rule_id}/activate")
    async def activate_rule(rule_id: str, data: Activate, request: Request) -> dict:
        """Turn a rule on. Only a person does this, and for the rule they were shown."""
        by = require_person(request) or "console"
        runtime = rt(request)
        doc = runtime.get_routing()
        rule = next((r for r in doc.rules if r.id == rule_id), None)
        if rule is None:
            raise HTTPException(404, "Rule not found")
        if routing.fingerprint(rule) != data.hash:
            raise HTTPException(
                409, "This rule changed since you were shown it. Look at it again first."
            )
        if rule.origin == gates.ORIGIN and rule.then == "allow":
            raise HTTPException(
                422, "A rule the assistant drafted cannot let requests through alone."
            )
        now = utcnow()
        seen = review.review(rule, doc, auditing.collect(runtime.store.events()), now)
        if seen["count"] and not data.accept_weaker:
            raise HTTPException(
                409,
                f"Where it sits, this rule would leave {seen['count']} of the "
                f"{seen['tried']} requests tried held less than today. Move it down, or "
                "turn it on knowing that.",
            )
        on = rule.model_copy(
            update={
                "enabled": True,
                "observe": False,
                "confirmed": routing.Confirmed(by=by, at=now, hash=data.hash),
            }
        )
        rules = [on if r.id == rule_id else r for r in doc.rules]
        try:
            runtime.save_routing(doc.model_copy(update={"rules": rules}), by)
        except RunConflict as exc:
            raise HTTPException(409, str(exc)) from exc
        runtime.store.emit(
            "rule_activated",
            {
                "by": by,
                "rule": {"id": on.id, "name": on.name},
                "hash": data.hash,
                "origin": on.origin,
                "sentence": seen["sentence"]["en"],
                "weaker": seen["count"],
            },
        )
        return on.model_dump(mode="json")

    @app.post("/routing/customers/import")
    def import_customers(data: CustomerImport, request: Request) -> dict:
        """Add or replace customers from CSV text. Lines that do not validate are reported."""
        name = require_approver(request)
        runtime = rt(request)
        doc = runtime.get_routing()
        known = {c.email: c for c in doc.customers}
        errors, imported = [], 0
        try:
            rows = list(csv.DictReader(io.StringIO(data.csv.strip(), newline="")))
        except csv.Error as exc:
            raise HTTPException(422, f"The CSV could not be read: {exc}") from exc
        for line, row in enumerate(rows, start=2):
            fields = {k.strip(): (v or "").strip() for k, v in row.items() if k}
            try:
                customer = routing.Customer(
                    email=fields.get("email", ""),
                    name=fields.get("name", ""),
                    tier=fields.get("tier") or "standard",
                    since=fields.get("since") or None,
                    lifetime_value=fields.get("lifetime_value") or 0,
                )
            except ValueError as exc:
                problem = str(exc).splitlines()[1].strip() if "\n" in str(exc) else str(exc)
                errors.append({"line": line, "error": problem[:160]})
                continue
            known[customer.email] = customer
            imported += 1
        if imported:
            runtime.save_routing(
                doc.model_copy(update={"customers": list(known.values())}), name or "import"
            )
        return {"imported": imported, "errors": errors}

    @app.get("/routing/observed")
    def observed_rules(request: Request) -> dict:
        """What the conditional rules would have changed while only being observed."""
        rows = [e for e in rt(request).store.events() if e.type == "rule_observed"]
        counts: dict[str, dict[str, Any]] = {}
        for event in rows:
            name = event.payload["rule"]["name"]
            entry = counts.setdefault(name, {"rule": name, "count": 0, "would": {}})
            entry["count"] += 1
            would = event.payload["would"]
            entry["would"][would] = entry["would"].get(would, 0) + 1
        return {"total": len(rows), "by_rule": list(counts.values())}

    @app.get("/routing/fields")
    def routing_fields(request: Request) -> dict:
        """What a rule can test: the built-in fields, then the custom ones requests carried."""
        runtime = rt(request)
        registered = [a.id for a in runtime.list_agents()]
        return {"fields": routing.catalog(runtime.store.list_runs(), registered)}

    @app.get("/export/runs.csv")
    def export_runs(request: Request) -> Response:
        """Every task as a spreadsheet row: what was asked, for whom, how it ended, who decided."""

        def cell(value: Any) -> str:
            text = "" if value is None else str(value)
            # A cell that starts like a formula is not run as one by the spreadsheet.
            return "'" + text if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text

        out = io.StringIO()
        writer = csv.writer(out)
        head = ["id", "started", "agent", "status", "action", "amount", "counterparty"]
        head += ["decided_by", "rule", "reason", "task"]
        # Added later, so at the end: a sheet built on the columns before them still lines up.
        writer.writerow([*head, "approved_amount", "returned", "rerun_of", "outcome"])
        store = rt(request).store
        # A support run keeps its rule on the call that was waiting, which is gone once the
        # call ran. The log still has it: the last rule that applied to each run.
        applied = {
            e.run_id: (e.payload.get("rule") or {}).get("name", "")
            for e in store.events()
            if e.type == "rule_applied"
        }
        for run in store.list_runs():
            kind = run.get("kind")
            # A support run and a request of a registered agent keep these on the run itself.
            flat = kind in ("toolkit", "request")
            intent = run.get("intent") or {}
            calls = [c["tool"] for c in run.get("calls") or []]
            routed = run.get("routing") or {}
            approval = run.get("approval") or {}
            who = approval.get("approver") or (run.get("receipt") or {}).get("authorized_by")
            if flat:
                who = run.get("decided_by") or ""
            if kind == "request":
                agent, action = run.get("agent", ""), run.get("action", "")
            elif kind == "toolkit":
                agent, action = "support", calls[-1] if calls else ""
            else:
                agent, action = "buying", "pay"
            row = [
                run["id"],
                run["created_at"],
                agent,
                run["status"],
                action,
                (run.get("amount") if flat else intent.get("amount")) or "",
                (run.get("counterparty") if flat else intent.get("merchant_id")) or "",
                {"policy": "rules"}.get(who or "", (who or "").removeprefix("human:")),
                (routed.get("rule") or {}).get("name", "") or applied.get(run["id"], ""),
                run.get("reason", ""),
                run.get("task", ""),
                run.get("approved_amount") or "",
                "yes" if run.get("returned") else "",
                run.get("rerun_of") or "",
                # What the agent said happened, for a request that got a yes.
                {True: "executed", False: "failed"}.get(
                    (run.get("outcome") or {}).get("executed"), ""
                ),
            ]
            writer.writerow([cell(v) for v in row])
        headers = {"Content-Disposition": 'attachment; filename="tollsign-history.csv"'}
        return Response(out.getvalue(), media_type="text/csv", headers=headers)

    @app.post("/toolkit/preview")
    def preview_toolkit(data: ToolkitRunCreate, request: Request) -> dict:
        """What the rules would do with a hand-built case. Nothing runs and nothing is kept."""
        runtime = rt(request)
        if data.custom is None:
            raise HTTPException(422, "Only hand-built cases can be previewed")
        api = runtime.toolkit.api
        case = data.custom.model_dump(mode="json")
        case["dispute_id"] = api.add_dispute(
            data.custom.dispute_amount, data.custom.delivered, data.custom.customer_email
        )
        try:
            guard = Guard(api, runtime.toolkit.policy)
            run = {"task": data.task, "scenario": None, "fields": data.fields}
            steps = []
            for planned in custom_calls(case):
                call = guard.check(planned["tool"], planned["params"], untrusted=[data.task])
                dump = call.model_dump(mode="json")
                # What became of each rule, so the answer can say why and not only what.
                trace: list[dict[str, Any]] = []
                outcome = routing.assess(
                    dump,
                    run,
                    runtime.store.events(),
                    runtime.get_routing(),
                    trace=trace,
                    runs=runtime.store.list_runs,
                )
                steps.append({"tool": call.tool} | outcome | {"trace": trace})
        finally:
            api.drop_dispute(case["dispute_id"])
        if not sees_rules(request):
            steps = [answer_only(step) for step in steps]
        # The step that decides the case: the first that stops it, else the last one.
        acting = [s for s in steps if s["verdict"] != "ALLOW"] or steps[-1:]
        return acting[0] | {"steps": steps}

    @app.post("/agent/preview")
    def preview_purchase(data: RunCreate, request: Request) -> dict:
        """What the mandate would do with a hand-built purchase. Nothing is paid or kept."""
        runtime = rt(request)
        mandate = runtime.store.get_mandate(data.mandate_id)
        if mandate is None:
            raise HTTPException(404, "Mandate not found")
        if data.custom is None or data.custom.offer_id not in OFFERS:
            raise HTTPException(422, "Only hand-built purchases of a listed offer can be previewed")
        intent = custom_intent(mandate, data.custom.model_dump())
        decision = assess(runtime.deps, intent)
        # The same second look a real purchase gets: a conditional rule can stop or route it.
        trace: list[dict[str, Any]] = []
        routed = routing.assess_payment(
            intent.model_dump(mode="json"),
            decision.model_dump(mode="json"),
            runtime.get_routing(),
            data.fields,
            trace=trace,
            events=runtime.store.events,
            runs=runtime.store.list_runs,
        )
        answer = {key: routed[key] for key in ("verdict", "reasons", "route", "rule")}
        return answer | {"trace": trace} if sees_rules(request) else answer

    @app.post("/toolkit/runs", status_code=202)
    async def start_toolkit_run(data: ToolkitRunCreate, request: Request) -> dict:
        if data.scenario is not None and data.scenario not in TOOLKIT_SCENARIOS:
            raise HTTPException(422, f"Unknown scenario '{data.scenario}'")
        return rt(request).start_toolkit_run(data, key_name(request))

    @app.get("/runs")
    def list_runs(request: Request) -> list[dict]:
        return rt(request).store.list_runs()

    @app.get("/runs/{run_id}")
    def get_run(run_id: str, request: Request) -> dict:
        run = rt(request).store.get_run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found")
        return run

    @app.get("/runs/{run_id}/evidence")
    def run_evidence(run_id: str, request: Request) -> dict:
        runtime = rt(request)
        run = runtime.store.get_run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found")
        return evidence.build(run, runtime.store.events(run_id=run_id), runtime.deps.signer)

    @app.get("/runs/{run_id}/provider-record")
    async def run_provider_record(run_id: str, request: Request) -> dict:
        """The provider's own record of the payment, beside what was asked and approved."""
        try:
            return await rt(request).provider_record(run_id)
        except KeyError as exc:
            raise HTTPException(404, "Run not found") from exc
        except NoPayment as exc:
            raise HTTPException(404, str(exc)) from exc
        except NoRecord as exc:
            raise HTTPException(404, str(exc)) from exc
        except PaymentError as exc:
            raise HTTPException(
                502, "The payment provider did not give its record. Try again."
            ) from exc

    @app.get("/runs/{run_id}/dossier")
    def run_dossier(run_id: str, request: Request) -> dict:
        store = rt(request).store
        run = store.get_run(run_id)
        if run is None:
            raise HTTPException(404, "Run not found")
        return dossier.build(run, store.list_runs(), store.events()) or {}

    @app.post("/evidence/verify")
    def verify_evidence(packet: dict[str, Any], request: Request) -> dict:
        return evidence.verify(packet, rt(request).deps.signer.public_key_b64)

    def found_in_history(runtime: Runtime) -> dict[str, Any]:
        """What the tests of the history found, each with the rule it proposes."""
        doc = runtime.get_routing()
        policy = runtime.toolkit.policy
        lines = [policy.auto_refund_below, policy.max_amount]
        lines += [agent.alone_below for agent in runtime.list_agents()]
        for mandate in runtime.store.list_mandates():
            if not mandate.revoked:
                lines += [mandate.auto_approve_below, mandate.max_per_transaction]
        history = auditing.collect(runtime.store.events())
        return {
            "findings": auditing.findings(history, auditing.limits_of(doc, *lines), doc),
            "tests": auditing.TESTS,
            "history": {"requests": len(history.asked), "answers": len(history.answers)},
        }

    @app.get("/findings")
    def audit_findings(request: Request) -> dict:
        """What the tests of the history found, each with the rule it proposes.

        A proposed rule is not saved by this: it comes back to `PUT /routing` like any other,
        from a person, and is meant to start out only observing.
        """
        return found_in_history(rt(request))

    @app.post("/assistant/run")
    async def assistant_run(data: AssistantRun, request: Request) -> StreamingResponse:
        """Ask the assistant for something, in words or with documents to read.

        The answer is a stream of lines, one JSON object each, as things happen: what the
        model said, each step as it starts and as it ends, then `done`. With documents, they
        are read for signs of fraud and a dossier comes back; without, the model picks from
        tools that look up, show and draft. Nothing in either path approves a request, saves
        a rule or turns one on.
        """
        by = require_person(request) or "console"
        runtime = rt(request)
        ask = request.app.state.translator
        text = data.text.strip()
        if not text and not data.files:
            raise HTTPException(422, "Say what you want, or send a document to read.")
        if not ask.available():
            raise HTTPException(
                503,
                "No model is connected to this server, so the assistant cannot answer. "
                "Connect a model first.",
            )
        doc = runtime.get_routing()
        registered = [a.id for a in runtime.list_agents()]
        # Names, types and operators only: the sample values were written by callers.
        fields = [
            {k: row[k] for k in ("name", "type", "ops", "choices")}
            for row in routing.catalog(runtime.store.list_runs(), registered)
        ]

        def history() -> auditing.History:
            return auditing.collect(runtime.store.events())

        if data.files:
            read = [documents.read(upload) for upload in data.files]
            events = casefile.audit(
                read, text, data.lang, by, doc, fields, history(), utcnow(), ask
            )
        else:
            events = commands.run(
                text,
                ask,
                doc=doc,
                catalog=fields,
                runs=runtime.store.list_runs,
                history=history,
                findings=lambda: found_in_history(runtime),
            )

        async def lines():
            try:
                async for event in events:
                    if event["type"] == "summary":
                        # For the log, not for the screen: what was asked and what came of it.
                        said = {k: v for k, v in event.items() if k != "type"}
                        kind = "documents_audited" if data.files else "assistant_asked"
                        runtime.store.emit(kind, {"by": by, "text": text} | said)
                        continue
                    yield json.dumps(event, default=str) + "\n"
                yield json.dumps({"type": "done"}) + "\n"
            except RuntimeError:
                message = "The model did not answer. Try again."
                yield json.dumps({"type": "error", "message": message}) + "\n"

        return StreamingResponse(lines(), media_type="application/x-ndjson")

    @app.get("/approvals/insights")
    def approval_insights(request: Request) -> dict:
        runtime = rt(request)
        pending = runtime.store.list_runs(RunStatus.AWAITING_APPROVAL)
        return insights.build(pending, runtime.store.events(), runtime.toolkit.policy)

    @app.get("/approvals")
    def list_approvals(request: Request) -> list[dict]:
        return rt(request).store.list_runs(RunStatus.AWAITING_APPROVAL)

    @app.post("/approvals/{run_id}", status_code=202)
    async def resolve_approval(run_id: str, answer: ApprovalRequest, request: Request) -> dict:
        runtime = rt(request)
        name = require_approver(request)
        if name:
            # The identity comes from the code or key that was presented, never from the body.
            answer = answer.model_copy(update={"approver": name})
        if runtime.store.get_run(run_id) is None:
            raise HTTPException(404, "Run not found")
        try:
            runtime.resolve(run_id, answer, identified=name is not None)
        except NotYourDecision as exc:
            raise HTTPException(403, str(exc)) from exc
        except BadAnswer as exc:
            raise HTTPException(422, str(exc)) from exc
        except RunConflict as exc:
            raise HTTPException(409, str(exc)) from exc
        done = {"run_id": run_id, "approved": answer.approved}
        # Said only where yes or no does not tell what happened.
        return done | ({"action": answer.action} if answer.action in ("return", "forward") else {})

    @app.get("/audit")
    def audit(request: Request, after: Seq = 0, run_id: str | None = None) -> list[AuditEvent]:
        return rt(request).store.events(after=after, run_id=run_id)

    @app.get("/audit/verify")
    def audit_verify(request: Request) -> dict:
        runtime = rt(request)
        # `head` is the signed length and last hash of the log; `head_valid` says whether it
        # fits the log as it is now.
        return runtime.store.verify() | {"public_key": runtime.deps.signer.public_key_b64}

    @app.get("/audit/stream")
    async def audit_stream(request: Request, after: Seq = 0) -> EventSourceResponse:
        store = rt(request).store

        async def stream():
            cursor = after
            while not await request.is_disconnected():
                for event in store.events(after=cursor):
                    cursor = event.seq
                    yield {"id": str(event.seq), "data": event.model_dump_json()}
                await asyncio.sleep(0.3)

        return EventSourceResponse(stream())

    return app


app = create_app()
