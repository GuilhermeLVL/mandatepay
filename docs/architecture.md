# Architecture

Tollsign is one backend process, a web console, and an optional MCP server. This page says
what each part does, where it lives in the tree, where data is kept and how to run the tests.

For the ideas behind it, read [Concepts](concepts.md) first.

## Components

```mermaid
flowchart LR
    subgraph clients["Clients"]
        console["React console<br/>frontend/"]
        assistant["MCP client<br/>(an assistant)"]
        mcp["MCP server<br/>backend/tollsign_mcp.py"]
        http["Any HTTP client"]
    end

    subgraph backend["Backend process: backend/app"]
        api["FastAPI app<br/>main.py"]
        runtime["Runtime<br/>service.py"]
        buy["Buying agent graph<br/>graph/build.py"]
        support["Support agent graph<br/>toolkit/graph.py"]
        engine["Mandate rules<br/>policy/engine.py"]
        routing["Conditional rules<br/>routing.py"]
        guard["Guard<br/>backend/tollsign_guard"]
        gateways["Payment gateways<br/>payments/"]
        store["Store and audit log<br/>store.py"]
        signer["Signer, Ed25519<br/>policy/signing.py"]
    end

    subgraph disk["Data directory"]
        maindb[("tollsign.db")]
        ckpt[("checkpoints.db")]
        guarddb[("guard.db")]
        key["signing_key.pem"]
    end

    subgraph outside["Outside"]
        paypal["PayPal<br/>Payouts API, Agent Toolkit"]
        model["Model provider<br/>optional"]
    end

    console -->|"/api, HTTP and SSE"| api
    http --> api
    assistant -->|"MCP over stdio or HTTP"| mcp
    mcp -->|"HTTP"| api
    api --> runtime
    runtime --> buy
    runtime --> support
    buy --> engine
    buy --> routing
    buy --> gateways
    support --> guard
    support --> routing
    buy -.->|"free-text tasks"| model
    support -.->|"free-text tasks"| model
    gateways --> paypal
    guard --> paypal
    runtime --> store
    buy --> signer
    store --> maindb
    runtime --> ckpt
    guard --> guarddb
    signer --> key
```

| Component | Where | What it does |
| :-- | :-- | :-- |
| FastAPI app | `backend/app/main.py` | The HTTP API. Builds every other part at startup, checks approver codes, and exposes runs, approvals, rules and the log. See [HTTP API](api.md). |
| Runtime | `backend/app/service.py` | Starts runs as background tasks, resumes them when a person answers, checks who may answer a step of a route, expires stale requests, follows a payout until it settles, sends notices. |
| Buying agent graph | `backend/app/graph/build.py` | LangGraph workflow: plan, assess, ask a person or pay or deny. |
| Support agent graph | `backend/app/toolkit/graph.py` | LangGraph workflow: plan tool calls, then check, pause and execute each one through the guard. |
| Mandate rules | `backend/app/policy/engine.py` | Pure function from an intent and a mandate to a decision. No I/O, no model. |
| Conditional rules | `backend/app/routing.py` | Customers, groups and rules with conditions, applied on top of the base answer. |
| Guard | `backend/tollsign_guard/` | A standalone package: risk class per toolkit tool, facts read back from PayPal, policy, approval binding, idempotency. Does not import `app`. |
| Payment gateways | `backend/app/payments/` | `mock.py` (simulated) and `paypal.py` (PayPal Payouts API), behind one interface in `gateway.py`. |
| Planners | `backend/app/planner.py`, `backend/app/toolkit/planner.py` | Turn a task into a proposal: scripted, hand-built, or a model (Ollama, Gemini, any OpenAI-compatible endpoint). Their output is untrusted. |
| Store | `backend/app/store.py` | SQLite persistence and the hash-chained audit log. |
| Signer | `backend/app/policy/signing.py` | Ed25519 signatures for mandates, receipts and evidence, and the chain hash. |
| Evidence, dossier, insights | `backend/app/evidence.py`, `dossier.py`, `insights.py` | Signed proof for one run; counts and signals for the person deciding; what stands out in the queue. |
| Setup, notify | `backend/app/setup.py`, `notify.py` | Connection status and tests; the webhook notice. |
| Demo data | `backend/app/catalog.py`, `backend/app/toolkit/demo.py` | Merchant registry, offers and scripted scenarios; simulated PayPal disputes and invoices. |
| Self-test | `backend/app/toolkit/selftest.py` | Hostile and harmless messages run against a policy. |
| MCP server | `backend/tollsign_mcp.py` | An MCP server, over stdio or HTTP, that calls the HTTP API. One file, runnable apart from the backend. See [MCP server](mcp.md). |
| Console | `frontend/` | React 19, TypeScript, Vite, Tailwind v4. Talks to the API under `/api`. |

## Repository layout

```text
tollsign/
├── backend/
│   ├── app/
│   │   ├── main.py            HTTP API and application wiring
│   │   ├── config.py          settings
│   │   ├── schemas.py         Pydantic models: mandate, intent, decision, receipt, audit event
│   │   ├── service.py         Runtime: drives runs, approvals, expiry, settlement
│   │   ├── store.py           SQLite store and audit log
│   │   ├── routing.py         customers, groups, conditional rules
│   │   ├── catalog.py         demo merchants, offers, scenarios
│   │   ├── planner.py         buying agent planners
│   │   ├── evidence.py        evidence packets
│   │   ├── dossier.py         dossier and text signals
│   │   ├── insights.py        queue notes and suggestions
│   │   ├── setup.py           connection status and checks
│   │   ├── notify.py          webhook notice
│   │   ├── graph/build.py     buying agent workflow
│   │   ├── policy/            engine.py (mandate rules), signing.py
│   │   ├── payments/          gateway.py, mock.py, paypal.py
│   │   └── toolkit/           graph.py, planner.py, demo.py, selftest.py
│   ├── tollsign_guard/        guard.py, policy.py, catalog.py, state.py
│   ├── tollsign_mcp.py        MCP server
│   ├── scripts/               print_graph.py, guard_sandbox_check.py, injection_eval.py
│   ├── tests/
│   ├── pyproject.toml
│   └── Dockerfile
├── frontend/
│   ├── src/                   console source; i18n/ holds the translations
│   ├── vite.config.ts
│   ├── nginx.conf
│   └── Dockerfile
├── .claude-plugin/            plugin.json, marketplace.json: the Claude Code plugin
├── skills/                    what the plugin teaches an assistant
├── docs/
├── docker-compose.yml
└── .env.example
```

## Buying agent workflow

```mermaid
graph TD;
    __start__([start]):::first
    agent_planner(agent_planner)
    risk_analyzer(risk_analyzer)
    human_approval(human_approval)
    payment_executor(payment_executor)
    deny(deny)
    __end__([end]):::last
    __start__ --> agent_planner;
    agent_planner -.-> __end__;
    agent_planner -.-> risk_analyzer;
    risk_analyzer -.-> payment_executor;
    risk_analyzer -.-> human_approval;
    risk_analyzer -.-> deny;
    human_approval -.-> human_approval;
    human_approval -.-> payment_executor;
    human_approval -.-> deny;
    deny --> __end__;
    payment_executor --> __end__;
    classDef first fill-opacity:0
```

Dotted edges are conditional. `uv run python scripts/print_graph.py`, run in `backend/`, prints
this graph from the compiled workflow. Regenerate it when `app/graph/build.py` changes.

| Node | Who acts | What it does | Next |
| :-- | :-- | :-- | :-- |
| `agent_planner` | Model, script or hand-built case | Produces a `SpendIntent`. All of it is untrusted. | Intent produced: `risk_analyzer`. Planner failed: end, status `failed`. |
| `risk_analyzer` | Code | Evaluates the mandate rules on trusted context, then the conditional rules. | ALLOW: `payment_executor`. REVIEW: `human_approval`. DENY: `deny`. |
| `human_approval` | Person | Pauses the run with `interrupt()`. Resumes with the answer. | Rejected: `deny`. Route not yet complete: `human_approval` again. Otherwise `payment_executor`. |
| `payment_executor` | Code | Takes the lock of the mandate, evaluates the rules again, pays the registered payee, signs the receipt. | End, status `paid`, `denied` or `failed`. |
| `deny` | Code | Records the reason. | End, status `denied`. |

## Support agent workflow

```text
agent -> guard_check -> (human_approval ->) execute -> guard_check ... -> finish
```

| Node | Who acts | What it does | Next |
| :-- | :-- | :-- | :-- |
| `agent` | Model, script or hand-built case | Produces a list of tool calls, at most six from a model. | Calls planned: `guard_check`. None: `finish`. Planning failed: end, status `failed`. |
| `guard_check` | Code | `Guard.check` on the next call, then the conditional rules. No side effects. | REVIEW: `human_approval`. Otherwise `execute`. |
| `human_approval` | Person | Pauses the run with `interrupt()`. | Rejected, or route complete: `execute`. Otherwise `human_approval` again. |
| `execute` | Code | Blocks the call if a rule or a person refused it. Otherwise `Guard.execute`, which evaluates it again and runs it. | More calls: `guard_check`. Otherwise `finish`. |
| `finish` | Code | Sets the status: `denied` if a call was blocked or rejected, `failed` if a call did not go through, else `completed`. | End. |

Each run has its own guard. The run id is the guard's idempotency scope, and the guard's state
is in SQLite, so a call made before a restart is recognised instead of run again.

Two properties of LangGraph shape this code. A node that calls `interrupt()` runs again from
the top when the run resumes, so nothing with a side effect sits before the pause. And each
run is a thread in the checkpointer, keyed by the run id.

## Data storage

Everything is in the data directory (`backend/data` by default, `DATA_DIR` to change it).
There is no external database.

| File | Written by | Content |
| :-- | :-- | :-- |
| `tollsign.db` | `Store` | Tables `mandates`, `runs`, `payments`, `config` (the routing document) and `events` (the audit log). |
| `checkpoints.db` | LangGraph `AsyncSqliteSaver` | The state of every run at each step. Lets a paused run resume after a restart. |
| `guard.db` | `SqliteState` | Table `guard_calls`: each state-changing call claimed or finished, with its result. |
| `signing_key.pem` | `Signer` | The Ed25519 private key, created on first start. |
| `guard_policy.json` | `PUT /toolkit/policy` | The saved support agent policy. |
| `archive/` | `POST /demo/reset` | Audit logs replaced by a reset. |

The run table and the checkpoints hold the same run from two sides. The Runtime copies the
graph's state into the run row each time a run pauses or ends, so the API reads runs without
touching the checkpointer.

The simulated PayPal data of the support agent (disputes and invoices) and the simulated payment
gateway are in memory. They start fresh with the process.

### Single process

Run one backend process. The lock that keeps two runs from spending the same budget, the
background tasks that drive runs, and the expiry loop are all in memory. The Docker image starts
one uvicorn process for this reason.

## The console

The console is a single-page application. Its address scheme is in `frontend/src/route.ts`:
where you are lives in the URL fragment, so the back and forward buttons work and a screen can
be linked to.

| Section | Address | What it is |
| :-- | :-- | :-- |
| Start page | no fragment | The landing page. |
| **Decide** | `#console` | Requests waiting for you, one at a time. |
| | `#console/inbox/<run-id>` | One waiting request, open. |
| **History** | `#console/activity`, `#console/activity/<run-id>` | Past tasks. |
| | `#console/audit` | The audit log. Shown as part of History. |
| **Rules** | `#console/rules` | Support agent policy, conditional rules, groups, customers, the buying agent's budget. |
| **Test** | `#console/test` | Ready-made examples and your own tests. |
| | `#console/run/<run-id>` | One task followed step by step. Shown as part of Test. |
| **Connection** | `#console/setup` | What the server is connected to. The link reads **Connect PayPal** while the server is simulated. |
| **Guide** | `#console/learn`, `#console/learn/<topic>` | Step-by-step tutorials. |

Decide, History, Rules and Test are the four sections of the top bar. Connection and Guide are
links at the top right. There is no sidebar. An unknown address under `#console` opens Decide.

The console follows the log through `GET /audit/stream`. It is written in English and translated
as elements are created (`frontend/src/i18n`), with Portuguese (Brazil) and Spanish
translations. When sign-in is on, the approver code is kept in the browser tab's session storage
and sent as a bearer token.

In development, Vite serves the console on port 5500 and forwards `/api` to the backend. In the
Docker setup, nginx serves the built files and forwards `/api`.

## Tests

### Backend

```bash
cd backend
uv run pytest -q
uv run ruff check .
uv run ruff format .
```

The suite collects 196 tests at the time of writing. It needs no network, no PayPal account and
no model: tests build the application with a temporary data directory and the simulated gateway.

| File | Covers |
| :-- | :-- |
| `test_policy.py` | The mandate rules. |
| `test_guard.py` | The guard package. |
| `test_runs.py`, `test_api.py` | Buying agent runs and the HTTP API. |
| `test_toolkit_runs.py`, `test_custom_cases.py` | Support agent runs and hand-built cases. |
| `test_routing.py` | Customers, groups and conditional rules. |
| `test_operations.py` | Rules for payments, observe-only mode, notifications, export, import and deadlines. |
| `test_delivery.py` | Evidence packets, approvals that expire, what stands out in the queue, and the rules test. |
| `test_setup_dossier.py` | Connection status and the dossier. |
| `test_planner.py`, `test_paypal.py` | Planners and the PayPal gateway. |
| `test_mcp.py` | The MCP tools, and that none of them approves or rejects. |

One test in `test_paypal.py` is marked `sandbox`. It sends a real payout to the PayPal Sandbox
and is skipped unless `PAYPAL_CLIENT_ID` and `PAYPAL_SANDBOX_RECEIVER` are set in the
environment.

### Console

```bash
cd frontend
npm test
npm run lint
npm run build
```

`npm test` runs Vitest once. `npm run build` type-checks and builds.

### Scripts

Run these from `backend/`.

| Script | What it does |
| :-- | :-- |
| `scripts/print_graph.py` | Prints the buying agent workflow as Mermaid from the compiled graph. |
| `scripts/guard_sandbox_check.py` | Runs the PayPal Agent Toolkit against the Sandbox with the guard in front. Creates one 40.00 USD sandbox order, twice, to show a retry does not create a second one. Needs credentials in `.env`. |
| `scripts/injection_eval.py` | Sends hostile and harmless inputs to hosted models and runs each plan through the same checks the application uses. Nothing is executed. Writes [eval-injection.md](eval-injection.md). Needs model keys in `.env`. |

## Stack

| Layer | Technology |
| :-- | :-- |
| Backend | Python 3.12, uv, FastAPI, Pydantic v2, LangGraph with a SQLite checkpointer, httpx, sse-starlette, cryptography |
| PayPal | `paypal-agent-toolkit` (its framework-free `shared` package only), PayPal Payouts REST API |
| MCP | `mcp` Python SDK |
| Console | React 19, TypeScript, Vite, Tailwind v4, Vitest |
| Storage | SQLite files |
