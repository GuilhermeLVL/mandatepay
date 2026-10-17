# Configuration

The backend reads its settings once, at startup, from `backend/app/config.py`. Restart it after
a change.

## Where settings come from

1. `backend/.env`, when the backend is started from the `backend` directory.
2. Environment variables of the process.
3. The defaults below.

**A value in `backend/.env` wins over an environment variable of the same name.** This is the
reverse of the usual order. It is deliberate: names such as `GEMINI_API_KEY` are often set
machine-wide, and a stale global value would otherwise replace the project's one. If a variable
you set in the shell seems to be ignored, look for it in `backend/.env`.

Variable names are not case-sensitive. Unknown variables are ignored.

To start, copy `.env.example` from the repository root to `backend/.env`. Everything is
optional: with no file the server runs in simulated mode. Never commit `backend/.env`.

## Backend settings

### Storage and server

| Variable | Default | Meaning |
| :-- | :-- | :-- |
| `DATA_DIR` | `data` | Directory for the databases, the signing key and the saved policy. Relative paths are resolved from the directory the backend is started in. The Docker image sets it to `/data`. |
| `CORS_ORIGINS` | `["http://localhost:5500", "http://127.0.0.1:5500"]` | Browser origins allowed to call the API, as a JSON list. Also the origins from which `POST /demo/reset` is accepted. |
| `SEED_DEMO` | `true` | On startup, create the demo customers, groups and rules if none are saved, and the demo budget if there is no mandate. |
| `CONSOLE_URL` | `http://127.0.0.1:5500/#console` | Address of the console, used as the link in a notice. |

### People and approvals

| Variable | Default | Meaning |
| :-- | :-- | :-- |
| `APPROVERS` | empty | People allowed to approve, sign and revoke mandates, and change rules, as `name:code` pairs separated by commas. Empty means demo mode: no sign-in, and anyone who can reach the API can approve. Set, every request except `GET /health` and `GET /me` needs a code, reads included. See [API: authentication](api.md#authentication). |
| `APPROVAL_TTL_HOURS` | `24` | A request nobody answers in this many hours is refused. `0` keeps it waiting forever. The server checks once a minute. |
| `DEMO_RESET` | `true` | Offer "Start over" (`POST /demo/reset`). It is only ever available while `APPROVERS` is empty. Set it to `false` for anything that is not a demonstration. |
| `NOTIFY_WEBHOOK_URL` | empty | When a request stops for a person, the server sends a `POST` with a short JSON notice to this URL. Empty means no notices. |

An approver name is what appears in the log, on receipts and in group membership. Choose codes
that are long and random: the code is the only thing that identifies a person.

The notice carries `event`, `run_id`, `action`, `amount`, `route`, `link` and a one-line `text`.
It carries no text written by a customer or a model. It is sent once per request, not once per
step of a route.

### Payments

| Variable | Default | Meaning |
| :-- | :-- | :-- |
| `PAYMENT_GATEWAY` | `mock` | `mock` for simulated payments, `paypal` for the PayPal Payouts API. |
| `PAYPAL_CLIENT_ID` | empty | Client id of a PayPal REST app. Required when `PAYMENT_GATEWAY=paypal`. |
| `PAYPAL_CLIENT_SECRET` | empty | Secret of the same app. Required when `PAYMENT_GATEWAY=paypal`. |
| `PAYPAL_BASE_URL` | `https://api-m.sandbox.paypal.com` | PayPal API address used for payouts and for the connection test. |
| `PAYPAL_SANDBOX_RECEIVER` | empty | Sandbox only. When set, every payout goes to this account instead of the payee of the demo catalog, whose addresses are fictional. The receipt records both. |

With `PAYMENT_GATEWAY=paypal` and no client id or secret, the server refuses to start.

With `PAYMENT_GATEWAY=paypal` and credentials, the support agent's order tools use the PayPal
Agent Toolkit. That client is always created in sandbox mode, whatever `PAYPAL_BASE_URL` says.

The project README recommends a US Sandbox business account for the app and a US personal
account as receiver, because the demo pays in USD. This is operating advice from the README; no
code enforces it.

### Models

A model is used only for free-text tasks. Scripted scenarios and hand-built cases never call
one.

| Variable | Default | Meaning |
| :-- | :-- | :-- |
| `LLM_PROVIDER` | `ollama` | One or more of `ollama`, `groq`, `openrouter`, `gemini`, `custom`, comma-separated and tried in order. An unknown name stops the server at startup. |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Address of a local Ollama server. |
| `OLLAMA_MODEL` | `qwen2.5:7b` | Model to ask Ollama for. |
| `GROQ_API_KEY` | empty | Key for Groq. |
| `GROQ_MODEL` | `openai/gpt-oss-20b` | Model to ask Groq for. |
| `OPENROUTER_API_KEY` | empty | Key for OpenRouter. |
| `OPENROUTER_MODEL` | `apodex/apodex-1.1-mini:free` | Model to ask OpenRouter for. |
| `ASSISTANT_MODEL` | `tencent/hy3` | The model the console's assistant asks first, through OpenRouter, when `OPENROUTER_API_KEY` is set: for drafting rules, for its commands and for auditing documents. A small, cheap model its prompts were measured on ([eval-models.md](eval-models.md)); the providers of `LLM_PROVIDER` follow if it fails. Empty: the assistant asks only those providers. It is asked with thinking switched off and at most 2,000 tokens of answer. |
| `GEMINI_API_KEY` | empty | Key for Google Gemini. |
| `GEMINI_MODEL` | `gemini-flash-lite-latest` | Model to ask Gemini for. |
| `CUSTOM_BASE_URL` | empty | Address of any server that speaks the OpenAI chat completions API (LM Studio, vLLM, llama.cpp, LiteLLM, OpenAI). It ends in `/v1`. |
| `CUSTOM_MODEL` | empty | Model to ask that server for. |
| `CUSTOM_API_KEY` | empty | Key for that server, if it asks for one. |

Notes:

- `gemini` plans purchases for the buying agent only. The support agent and the rules test in
  `model` mode skip it and try the next provider.
- `GET /setup` reports a provider as `configured` when its variables are set. Ollama has
  defaults for both, so it shows as configured even when no Ollama server is running. Use
  `POST /setup/check` to test the connection.
- A free-text run with no working provider ends with status `failed` and the reason. Nothing is
  paid or sent.

## Files in the data directory

| File | Content |
| :-- | :-- |
| `tollsign.db` | SQLite: mandates, runs, payments, configuration (customers, groups, rules) and the audit log. |
| `checkpoints.db` | SQLite: LangGraph checkpoints. This is what lets a paused run survive a restart. |
| `guard.db` | SQLite: calls the guard already claimed or finished, for idempotency. |
| `signing_key.pem` | The server's Ed25519 private key, PKCS#8 PEM, not encrypted. Created on first start. |
| `guard_policy.json` | The support agent policy last saved from the console or the API. Absent until saved. |
| `archive/` | Audit logs replaced by "Start over", one JSON file each. |

Never commit this directory. Whoever holds `signing_key.pem` can sign mandates, receipts and
evidence packets as this server. If you delete it, a new key is created and every mandate signed
with the old one fails verification.

## MCP server

`backend/tollsign_mcp.py` reads these from its own environment, and takes `--http`, `--host`
and `--port` on the command line. See [MCP server](mcp.md).

| Variable | Default | Meaning |
| :-- | :-- | :-- |
| `TOLLSIGN_URL` | `http://127.0.0.1:8000` | Base URL of the backend. |
| `TOLLSIGN_CODE` | empty | An approver code, sent as a bearer token. |

## Console dev server

`frontend/vite.config.ts` reads these when you run `npm run dev`.

| Variable | Default | Meaning |
| :-- | :-- | :-- |
| `PORT` | `5500` | Port of the dev server. The port is strict: the server does not pick another one if it is taken. |
| `API_TARGET` | `http://127.0.0.1:8000` | Backend the dev server forwards `/api` to. |

If you change `PORT`, add the new origin to `CORS_ORIGINS` so "Start over" keeps working, and
update `CONSOLE_URL`.

## Docker Compose

`docker-compose.yml` starts two containers: the backend, and nginx serving the built console
and forwarding `/api` to the backend. It reads `backend/.env` if the file exists and sets:

| Variable | Value |
| :-- | :-- |
| `CORS_ORIGINS` | `["http://localhost:8080", "http://127.0.0.1:8080"]` |
| `CONSOLE_URL` | `http://localhost:8080/#console` |
| `DATA_DIR` | `/data`, on the volume `tollsign-data` (set in the image) |

```bash
docker compose up --build
```

The console is then at <http://localhost:8080>, published on `127.0.0.1` only. Set `APPROVERS`
and `DEMO_RESET=false` in `backend/.env` before you change that address to open it to a network.
The repository's own notes say this setup was written but not run; treat it as a starting point.

## Variables in `.env.example`

`.env.example` lists `APPROVERS`, `PAYMENT_GATEWAY`, the three `PAYPAL_*` credentials and
receiver, `LLM_PROVIDER` and every model variable, `APPROVAL_TTL_HOURS` and `DEMO_RESET`.

It does not list `DATA_DIR`, `CORS_ORIGINS`, `SEED_DEMO`, `CONSOLE_URL`, `NOTIFY_WEBHOOK_URL` or
`PAYPAL_BASE_URL`. They work the same way; add them to `backend/.env` when you need them.
