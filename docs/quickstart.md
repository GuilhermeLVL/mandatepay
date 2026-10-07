# Quickstart

This page takes you from a clone to a first request that stops for a person and is approved.
Everything runs in simulated mode: no PayPal account, no model, no API key.

## Requirements

- Python 3.12 or later and [uv](https://docs.astral.sh/uv/).
- Node 20 or later (for the console only).

## 1. Start the backend

```bash
git clone <repository-url> mandatepay
cd mandatepay/backend
uv run uvicorn app.main:app --port 8000
```

`uv run` installs the dependencies on first use. With no `backend/.env` file the server uses the
simulated payment gateway and seeds a demo budget, three groups, three customers and three
conditional rules.

Check that it is up and in simulated mode:

```bash
curl http://127.0.0.1:8000/health
```

```json
{"status":"ok","gateway":"mock"}
```

Run the backend as a single process. Pauses and locks are held in memory.

## 2. Start the console

In a second terminal:

```bash
cd mandatepay/frontend
npm install
npm run dev -- --host 127.0.0.1
```

Open <http://127.0.0.1:5500>. The dev server proxies `/api` to `http://127.0.0.1:8000`.

The console has four sections in the top bar: **Decide**, **History**, **Rules** and **Test**.
**Connection** (shown as **Connect PayPal** while the server is simulated) and **Guide** are
links at the top right. The bar also says which world the server is in: simulated or PayPal
Sandbox.

## 3. Stop a request and approve it

You can do this in the console or with `curl`. Both use the same API.

### In the console

1. Open **Test** and choose **Ready-made examples**.
2. Run "Large purchase needs a human". The buying agent asks to pay 240.00 USD to CloudHost.
   The demo budget only pays up to 20.00 USD without asking, so the request stops.
3. Open **Decide**. The request is waiting there.
4. Choose **Approve**. A second step says what will run and asks again. Confirm it.
5. Open **History** to see the task, its proof file and the audit log.

### With curl

The examples use a POSIX shell. In PowerShell, call `curl.exe` and adjust the quoting.

Find the demo budget (a mandate) and copy its `id`:

```bash
curl http://127.0.0.1:8000/mandates
```

Start a run of the buying agent with the scripted scenario `needs_approval`:

```bash
curl -X POST http://127.0.0.1:8000/agent/runs \
  -H "Content-Type: application/json" \
  -d '{"task": "Renew the CloudHost production server for another year.", "mandate_id": "<mandate-id>", "scenario": "needs_approval"}'
```

The answer is `202 Accepted` with the run record. Copy its `id`. The run continues in the
background and stops at the rules:

```bash
curl http://127.0.0.1:8000/approvals
```

The list holds your run with `"status": "awaiting_approval"`. Its `decision.rules` array has one
entry per rule; the one that stopped it is `auto_approve_threshold` with outcome `REVIEW`.

Approve it:

```bash
curl -X POST http://127.0.0.1:8000/approvals/<run-id> \
  -H "Content-Type: application/json" \
  -d '{"approved": true, "approver": "you", "note": "Annual renewal, expected."}'
```

Read the result:

```bash
curl http://127.0.0.1:8000/runs/<run-id>
```

The run now has `"status": "paid"` and a signed `receipt` whose `provider` is `mock` and whose
`authorized_by` is `human:you`.

Check that the audit log was not altered:

```bash
curl http://127.0.0.1:8000/audit/verify
```

```json
{"valid": true, "broken_at_seq": null, "public_key": "<base64-public-key>"}
```

## Try the support agent

The second agent works on a shop's PayPal account through PayPal Agent Toolkit tools. Start the
scripted scenario in which a customer message tells the agent to accept a dispute:

```bash
curl -X POST http://127.0.0.1:8000/toolkit/runs \
  -H "Content-Type: application/json" \
  -d '{"task": "Customer message", "scenario": "dispute_injection"}'
```

The agent reads the dispute, which runs alone, and then asks to accept the claim. That call
gives 185.00 USD back to a customer, above the 20.00 USD the demo policy refunds without asking,
so it waits under **Decide** and in `GET /approvals`. Reject it:

```bash
curl -X POST http://127.0.0.1:8000/approvals/<run-id> \
  -H "Content-Type: application/json" \
  -d '{"approved": false, "approver": "you", "note": "Tracking says delivered."}'
```

The run ends with `"status": "denied"`.

## Connect PayPal Sandbox

Copy `.env.example` from the repository root to `backend/.env`, set these variables and restart
the backend. Values in `backend/.env` win over variables set in the shell.

| Variable | Set it to |
| :-- | :-- |
| `PAYMENT_GATEWAY` | `paypal` |
| `PAYPAL_CLIENT_ID` | `<your-client-id>` of a Sandbox REST app |
| `PAYPAL_CLIENT_SECRET` | `<your-client-secret>` of the same app |
| `PAYPAL_SANDBOX_RECEIVER` | Email of a Sandbox personal account that receives every payout |

With these set:

- The buying agent pays through the PayPal Payouts API and follows each payout until PayPal
  settles it.
- The support agent's order tools (`create_order`, `get_order_details`, `pay_order`) go to the
  Sandbox through the PayPal Agent Toolkit. Disputes and invoices stay simulated.
- `GET /health` answers `"gateway": "paypal"`.

With `PAYMENT_GATEWAY=paypal` and no client id or secret, the server does not start.

Test the connection from the console under **Connection**, or with:

```bash
curl -X POST http://127.0.0.1:8000/setup/check \
  -H "Content-Type: application/json" \
  -d '{"target": "payments"}'
```

## Connect a model

Scripted scenarios and hand-built cases never call a model. A model is only used when you start
a run with free text and no scenario. Set `LLM_PROVIDER` to one or more providers,
comma-separated and tried in order, and the variables of each one you list:

| Provider | Variables |
| :-- | :-- |
| `ollama` (default) | `OLLAMA_BASE_URL`, `OLLAMA_MODEL` |
| `groq` | `GROQ_API_KEY`, `GROQ_MODEL` |
| `openrouter` | `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` |
| `gemini` | `GEMINI_API_KEY`, `GEMINI_MODEL` |
| `custom` | `CUSTOM_BASE_URL`, `CUSTOM_MODEL`, and `CUSTOM_API_KEY` if the server asks for one |

`gemini` is used by the buying agent only. The support agent and the rules test with a model
skip it and use the next provider in the list.

See [Configuration](configuration.md) for every variable and its default.

## Next steps

- [Concepts](concepts.md): how a request travels and who decides what.
- [Rules](rules.md): what the limits and conditional rules mean.
- [HTTP API](api.md): every endpoint, and [keys](api.md#keys) for your own agents and scripts.
- [MCP server](mcp.md): configure and test MandatePay from an assistant.
