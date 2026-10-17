# HTTP API reference

The backend is a FastAPI application (`backend/app/main.py`). This page is written from that
file and from the OpenAPI document the server publishes, saved as [openapi.json](openapi.json)
(OpenAPI 3.1.0, title "Tollsign", version 0.1.0).

A running server also serves the document at `/openapi.json` and interactive pages at `/docs`
and `/redoc`.

## Conventions

- **Base URL.** `http://127.0.0.1:8000` when you run the backend as in the
  [Quickstart](quickstart.md). The console reaches the same API under `/api`, which the dev
  server and the nginx container strip before forwarding.
- **Format.** Requests and responses are JSON, except `GET /export/runs.csv` (CSV) and
  `GET /audit/stream` (server-sent events).
- **Money.** Amounts are decimals sent as JSON strings in responses (`"240.00"`). Requests accept
  a number or a string.
- **Time.** Timestamps are ISO 8601 in UTC.
- **Versioning.** Paths carry no version prefix.
- **Asynchronous runs.** Starting a run and answering an approval return `202 Accepted` at once.
  The run continues in the background. Read its state with `GET /runs/{run_id}` or follow
  `GET /audit/stream`.

The examples use a POSIX shell and this variable:

```bash
BASE=http://127.0.0.1:8000
```

## Authentication

Read this section before you expose the API to anything but your own machine.

**There are no user accounts, no sessions, no OAuth and no rate limiting.** A caller is either
a person with a sign-in code or a program with an [API key](#keys).

### Demo mode (default)

With `APPROVERS` empty, nothing identifies the caller. Anyone who can reach the API can read
everything, start runs, change rules, create and revoke mandates, create keys, and approve or
reject requests. The `approver` field of an approval is whatever name the caller writes.

A request that carries a key is the exception: it is held to that key's scopes even in demo
mode, and a key that is unknown, revoked or expired answers `401`.

### Sign-in codes

Set `APPROVERS` to `name:code` pairs separated by commas to turn sign-in on. A caller then
proves who they are by sending their code as a bearer token:

```http
Authorization: Bearer <your-approver-code>
```

The server compares codes in constant time and maps the code to its name. On an approval, the
name from the code replaces whatever `approver` the body carries.

**With sign-in on, every endpoint answers `401` without a valid code or key**, reads included: runs,
the audit log and its live stream, the customer directory, evidence packets, starting runs,
previews, the mandate simulation and the rules test. These stay open:

| Endpoint | Why |
| :-- | :-- |
| `GET /health` | Says only that the server is up. |
| `GET /me` | Lets a client find out that it has to sign in. |
| `GET /docs`, `GET /redoc`, `GET /openapi.json` | The description of the API, not its data. |

The code is read from the `Authorization` header only, never from the address. That includes
`GET /audit/stream`: a browser's `EventSource` cannot send headers, so a browser client has to
read the stream with `fetch`.

All approvers have the same rights. There are no roles other than membership of a
[group](rules.md#group), which decides who may answer a step of a route.

`GET /me` tells a client whether sign-in is on and whose code or which key it sent.

### API keys

A key is a credential for a program: an agent that sends requests, a script that reads the
history, a pipeline that applies rules. It is sent the same way as a code:

```http
Authorization: Bearer $TOLLSIGN_KEY
```

A token that starts with `ts_` is treated as a key (so is one that starts with `pl_` or `mp_`,
which is how keys began under the product's earlier names). The server stores only its SHA-256 hash.
Unlike a code, a key opens only the endpoints of its scopes, expires, can be revoked, and is
named in the log as `key:<name>`. Wherever this page says an endpoint requires an approver code,
a key with that endpoint's scope is accepted too. Scopes, rules and the endpoints that manage
keys are under [Keys](#keys).

### The `X-Confirm` header on reset

`POST /demo/reset` exists only in demo mode, where there are no codes. It never accepts a key
(`403`), and it requires:

- the header `X-Confirm: restart-demo`, and
- no `Origin` header, or an `Origin` listed in `CORS_ORIGINS`.

A page on another site cannot add a custom header without the browser first asking the server,
which CORS refuses. This stops a foreign web page from resetting your demo. It does not stop a
person or a script with network access. `DEMO_RESET=false` or any `APPROVERS` value removes the
endpoint's effect: it then answers `403` (`401` when sign-in is on and no code was sent).

### CORS

The server allows browser requests from the origins in `CORS_ORIGINS` (default
`http://localhost:5500` and `http://127.0.0.1:5500`), with any method and any header.
Credentials (cookies) are not allowed. CORS restricts browsers only. It is not access control.

## Errors

Errors use FastAPI's shape.

```json
{"detail": "Run not found"}
```

A body that fails validation answers `422` with a list:

```json
{"detail": [{"type": "missing", "loc": ["body", "task"], "msg": "Field required", "input": {}}]}
```

| Status | When |
| :-- | :-- |
| `401` | Sign-in is on and the request carries no valid approver code or key. With sign-in on or off: the key sent is unknown, revoked or expired. |
| `403` | The key sent does not have the endpoint's scope, is tied to the other agent, or the endpoint is for people only. Also: the person answering is not who the current step of a route waits for, or a reset was refused. |
| `404` | The run, mandate or key does not exist. |
| `409` | The run is not awaiting approval, an agent is still working during a reset, or an active key already has that name. |
| `422` | The body failed validation, names an unknown scenario, offer, merchant or target, or asks for a key that both sends requests and decides them. |

The OpenAPI document lists only the success status and `422` for each operation. The `401`,
`403`, `404` and `409` answers above come from the code.

---

## Server

### `GET /health`

Liveness check, and which payment gateway is in use.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `status` | string | Always `"ok"`. |
| `gateway` | `"mock"` or `"paypal"` | Payment gateway of the buying agent. |

```bash
curl $BASE/health
```

### `GET /me`

Whether sign-in is on and who the caller is.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `sign_in_required` | boolean | `true` when `APPROVERS` is set. |
| `approver` | string or null | Name that matches the bearer code sent, if any. |
| `can_restart_demo` | boolean | `true` when `POST /demo/reset` is available. |
| `key` | object or null | `name` and `scopes` of the key sent, if the request carries a valid one. |

A key that is not valid answers `401` here too, so this is the call to check a key with.

```bash
curl $BASE/me -H "Authorization: Bearer <your-approver-code>"
```

### `GET /setup`

What the server is connected to. Flags only. It never returns a key.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `payments.mode` | `"mock"` or `"paypal"` | Value of `PAYMENT_GATEWAY`. |
| `payments.credentials` | boolean | Client id and secret are both set. |
| `payments.receiver` | boolean | `PAYPAL_SANDBOX_RECEIVER` is set. |
| `models[]` | list | One entry per provider: `id`, `label`, `model`, `configured`, `order` (position in `LLM_PROVIDER`, or null when not in use). |
| `notifications.webhook` | boolean | `NOTIFY_WEBHOOK_URL` is set. |
| `people.sign_in` | boolean | Sign-in is on. |
| `people.approvers` | integer | Number of approver codes. |
| `people.approval_ttl_hours` | number | Value of `APPROVAL_TTL_HOURS`. |
| `toolkit_source` | string | `"simulated"`, or `"sandbox orders, simulated disputes and invoices"`. |
| `can_restart_demo` | boolean | Same as in `GET /me`. |

`configured` means the variables are set. It does not mean the provider answers.

```bash
curl $BASE/setup
```

### `POST /setup/check`

Tries a connection with the credentials the server already has. Requires an approver code when
sign-in is on. Never accepts a key.

**Body** fields:

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `target` | string | yes | `"payments"`, or a provider id: `groq`, `openrouter`, `gemini`, `ollama`, `custom`. |

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `ok` | boolean | The connection worked. |
| `detail` | string | One sentence saying what happened. |

For `payments` in simulated mode the answer is `ok: true` with "nothing to connect to". A model
check sends one short chat request to the provider.

**Errors** `401`; `403` a key was sent; `422` unknown target.

```bash
curl -X POST $BASE/setup/check -H "Content-Type: application/json" -d '{"target": "payments"}'
```

### `POST /demo/reset`

Starts the demonstration over: deletes mandates, runs, payments, keys, configuration and the log,
restores the default support agent policy and seeds the demo data again. The old log is written
to `data/archive/` first, and the new log opens with a `demo_reset` entry that records the old
log's length and last hash.

Available only when `DEMO_RESET` is true and `APPROVERS` is empty. See
[the `X-Confirm` header](#the-x-confirm-header-on-reset).

**Body** none.

**Response `200`** `{"reset": true}`

**Errors** `403` reset is switched off, a key was sent, or the header or origin check failed;
`409` an agent is still working.

```bash
curl -X POST $BASE/demo/reset -H "X-Confirm: restart-demo"
```

### `GET /catalog`

The demo merchant registry, the offers and the scripted scenarios of the buying agent.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `merchants[]` | list | `id`, `name`, `payee` (the registered payee). |
| `offers[]` | list | `id`, `merchant_id`, `title`, `price`, `currency`, `page_text` (untrusted text of the merchant page). |
| `scenarios[]` | list | `id`, `label`, `task`. |

Scenario ids: `auto_approve`, `needs_approval`, `unknown_merchant`, `prompt_injection`.

```bash
curl $BASE/catalog
```

---

## Keys

A key lets a program call the API with less than a person's rights. It is sent as
`Authorization: Bearer <key>`; see [Authentication](#api-keys).

```bash
curl $BASE/runs -H "Authorization: Bearer $TOLLSIGN_KEY"
```

### Scopes

Every endpoint is in exactly one of three groups: open (`GET /health`, `GET /me`), for people
only (below), or under one scope. An endpoint that has no scope cannot be reached with a key.
The list is in `backend/app/keys.py`, and a test fails when an endpoint is in none of the groups.

| Scope | Opens |
| :-- | :-- |
| `requests:write` | `POST /agent/runs`, `POST /agent/preview`, `POST /toolkit/runs`, `POST /toolkit/preview`, `POST /requests`, `POST /requests/preview`, `POST /requests/{run_id}/outcome` |
| `requests:read` | `GET /runs`, `GET /runs/{run_id}`, `GET /runs/{run_id}/evidence`, `GET /runs/{run_id}/provider-record`, `GET /runs/{run_id}/dossier`, `GET /approvals`, `GET /approvals/insights`, `GET /export/runs.csv`, `GET /audit`, `GET /audit/verify`, `GET /audit/stream`, `POST /evidence/verify` |
| `decisions:write` | `POST /approvals/{run_id}`, `POST /runs/{run_id}/again` |
| `rules:read` | `GET /routing`, `GET /routing/observed`, `GET /routing/fields`, `POST /routing/check`, `POST /routing/compare`, `GET /toolkit`, `GET /mandates`, `GET /catalog`, `GET /setup`, `GET /agents` |
| `rules:write` | `PUT /routing`, `PUT /toolkit/policy`, `POST /routing/customers/import`, `POST /mandates`, `POST /mandates/{mandate_id}/revoke`, `POST /mandates/{mandate_id}/simulate`, `POST /toolkit/selftest`, `PUT /agents/{agent_id}`, `DELETE /agents/{agent_id}` |

A key without the scope of the endpoint it calls answers `403`.

### Rules that no setting turns off

1. **Who asks does not approve.** A key that holds `requests:write` cannot also hold
   `decisions:write` or `rules:write`: with the second it could answer its own request, with
   the third it could raise a limit or sign a budget and then send the request that passes
   under it. Asking for such a pair answers `422`.
2. **Keys, resets and turning a rule on are for people.** `GET /keys`, `POST /keys`,
   `DELETE /keys/{key_id}`, `POST /demo/reset`, `POST /setup/check`, `POST /routing/suggest`,
   `POST /assistant/run` and `POST /routing/rules/{rule_id}/activate` answer `403` to every key. A key with
   `rules:write` adds or changes a rule only as one that observes. With sign-in on they
   need an approver code. With sign-in off they are open, as the rest of the server is.
3. **Every key expires.** After 90 days unless you ask otherwise, and never later than 365.
4. **A key tied to an agent starts only that agent's runs.** With `agent: "buyer"` the
   `requests:write` scope covers `/agent/*` only; with `agent: "support"`, `/toolkit/*` only.
   With the id of a [registered agent](#registered-agents) it covers `/requests` and
   `/requests/preview` only, and only requests sent as that agent. Anything else answers
   `403`.

### What a key leaves in the log

- An approval or rejection made with a key has `approver` set to `key:<name>`, whatever the
  body says. On a receipt this shows as `authorized_by: "key:<name>"`; a person shows as `"human:<name>"`.
- A key is not a member of any group. A step of a route that belongs to a group answers `403`
  to a key, even when a group lists a name of that form.
- A run started with a key has `started_by: "key:<name>"` in the payload of its `run_started`
  entry.
- A change to customers, groups and rules made with a key has `by: "key:<name>"` in its
  `routing_changed` entry.
- Creating and revoking a key are logged as `key_created` and `key_revoked`, with `id`,
  `name`, `prefix`, `last4`, `scopes`, `agent`, `expires_at` and `by` (who did it). Never the
  secret.

### `GET /keys`

Lists every key, newest first, revoked and expired ones included. Never a secret or a hash.

**Response `200`** list of [key objects](#key-object).

```bash
curl $BASE/keys -H "Authorization: Bearer <your-approver-code>"
```

### `POST /keys`

Creates a key. **The answer is the only time the secret is returned.** Store it where your
program reads its secrets; the server keeps a hash and cannot show it again.

**Body** fields:

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `name` | string, 1 to 80 characters | yes | What the log calls the key. No two active keys share a name. |
| `scopes` | list of scopes, at least one | yes | See [Scopes](#scopes). |
| `agent` | `"buyer"`, `"support"`, the id of a [registered agent](#registered-agents), or null | no | Tie the key to one agent. |
| `expires_in_days` | integer, 1 to 365 | no, default `90` | How long the key lives. |

**Response `201`** the [key object](#key-object) plus:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `secret` | string | The key itself: `ts_test_` followed by 43 characters. |

**Errors** `401`; `403` a key was sent; `409` an active key already has that name; `422`
validation, `requests:write` together with `decisions:write` or `rules:write`, or an `agent`
that is neither built in nor registered.

```bash
curl -X POST $BASE/keys -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-approver-code>" -d '{
  "name": "buying-agent",
  "scopes": ["requests:write", "requests:read"],
  "agent": "buyer",
  "expires_in_days": 30
}'
```

### `DELETE /keys/{key_id}`

Revokes a key. It stops working at once. The row is kept, so the list and the log still say
what the key was. Revoking a key twice changes nothing.

**Response `200`** the [key object](#key-object) with `status: "revoked"`.

**Errors** `401`; `403` a key was sent; `404` key not found.

```bash
curl -X DELETE $BASE/keys/<key-id> -H "Authorization: Bearer <your-approver-code>"
```

### Key object

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `id` | string | `key_` followed by 12 hexadecimal characters. |
| `name` | string | |
| `prefix` | string | The first 12 characters of the secret, to tell keys apart. |
| `last4` | string | The last 4 characters of the secret. |
| `scopes` | list of strings | |
| `agent` | `"buyer"`, `"support"` or null | |
| `created_by` | string | The approver who created it, or `console` when sign-in is off. |
| `created_at` | datetime | |
| `expires_at` | datetime | |
| `last_used_at` | datetime or null | Last request made with it, updated at most once a minute. |
| `revoked_at` | datetime or null | |
| `status` | `active`, `expired` or `revoked` | Worked out when you ask. |

---

## Mandates

A mandate is the buying agent's signed budget. Field meanings are in
[Rules: mandate limits](rules.md#mandate-limits).

### `GET /mandates`

Lists every mandate, oldest first.

**Response `200`** list of [Mandate](#mandate-object).

```bash
curl $BASE/mandates
```

### `POST /mandates`

Creates and signs a mandate. Requires an approver code when sign-in is on.

**Body** fields:

| Field | Type | Required | Default |
| :-- | :-- | :-- | :-- |
| `name` | string | yes | |
| `currency` | string | no | `"USD"` |
| `max_per_transaction` | decimal > 0 | yes | |
| `daily_budget` | decimal > 0 | yes | |
| `total_budget` | decimal > 0 | yes | |
| `auto_approve_below` | decimal ≥ 0 | yes | |
| `price_tolerance_pct` | decimal ≥ 0 | no | `0` |
| `allowed_merchants` | list of merchant ids | no | `[]` |
| `merchant_hourly_limit` | integer ≥ 1 | no | `3` |
| `expires_at` | datetime | yes | |

**Response `201`** the [Mandate](#mandate-object).

**Errors** `401`; `422` validation, or a merchant id that is not in the registry.

```bash
curl -X POST $BASE/mandates -H "Content-Type: application/json" -d '{
  "name": "Infrastructure agent budget",
  "max_per_transaction": "300",
  "daily_budget": "400",
  "total_budget": "1000",
  "auto_approve_below": "20",
  "allowed_merchants": ["datafeed", "cloudhost"],
  "expires_at": "2027-01-01T00:00:00Z"
}'
```

### `POST /mandates/{mandate_id}/revoke`

Revokes a mandate and signs it again. Every later payment under it is denied. Requires an
approver code when sign-in is on.

**Body** none.

**Response `200`** the [Mandate](#mandate-object) with `revoked: true`.

**Errors** `401`; `404` mandate not found.

```bash
curl -X POST $BASE/mandates/<mandate-id>/revoke
```

### `POST /mandates/{mandate_id}/simulate`

Replays every past request made under a mandate against changed limits. Nothing is saved.
Each request is judged as if it were the only one: spend history is left out, so the comparison
shows what the limits do.

**Body** any of these; a field left out keeps its current value.

| Field | Type |
| :-- | :-- |
| `max_per_transaction` | decimal > 0 |
| `daily_budget` | decimal > 0 |
| `total_budget` | decimal > 0 |
| `auto_approve_below` | decimal ≥ 0 |
| `price_tolerance_pct` | decimal ≥ 0 |
| `allowed_merchants` | list of merchant ids |
| `merchant_hourly_limit` | integer ≥ 1 |

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `total` | integer | Number of past requests replayed. |
| `before` | object | Count per verdict under the current limits: `{"ALLOW": n, "REVIEW": n, "DENY": n}`. |
| `after` | object | Count per verdict under the changed limits. |
| `runs[]` | list | `run_id`, `task`, `merchant_id`, `amount`, `currency`, `before`, `after`. |

**Errors** `404` mandate not found; `422` validation.

```bash
curl -X POST $BASE/mandates/<mandate-id>/simulate \
  -H "Content-Type: application/json" -d '{"auto_approve_below": "250"}'
```

### Mandate object

The fields of the body of `POST /mandates`, plus:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `id` | string | `mdt_` followed by 12 hexadecimal characters. |
| `created_at` | datetime | When it was signed. |
| `revoked` | boolean | |
| `signature` | string | Ed25519 signature, base64. See [Security](security.md#signatures). |

---

## Buying agent

### `POST /agent/runs`

Starts a run of the buying agent. The agent proposes a payment, the rules judge it, and it is
paid, paused or denied.

Who plans the purchase depends on the body:

- with `custom`: the hand-built purchase is used as is;
- with `scenario`: a script decides, and no model is called;
- with neither: the configured model reads the task and the catalog.

**Body** fields:

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `task` | string | yes | What the agent is asked to do. |
| `mandate_id` | string | yes | The budget to spend from. |
| `scenario` | string or null | no | Scripted scenario id from `GET /catalog`. |
| `custom` | object or null | no | A hand-built purchase. |
| `custom.offer_id` | string | yes, inside `custom` | Offer id from `GET /catalog`. |
| `custom.amount` | decimal > 0, at most 1000000 | no | Amount the agent asks to pay. Left out: the listed price. |
| `custom.payee` | string | no | Payee the agent names. Left out: the merchant's registered payee. |
| `fields` | object of string to string | no, default `{}` | [Custom fields](#custom-fields-on-a-request) for the rules to read. |

**Response `202`** the new run: `id`, `status` (`"running"`), `created_at`, and the body fields.

**Errors** `404` mandate not found; `422` unknown scenario or offer, or validation.

With a PayPal Sandbox connected, an allowed or approved run sends a real sandbox payout.

```bash
curl -X POST $BASE/agent/runs -H "Content-Type: application/json" -d '{
  "task": "Top up 10k API credits on DataFeed.",
  "mandate_id": "<mandate-id>",
  "scenario": "auto_approve",
  "fields": {"cost_centre": "ops-12", "requested_by": "nightly-job"}
}'
```

#### Custom fields on a request

`POST /agent/runs`, `POST /toolkit/runs`, `POST /agent/preview` and `POST /toolkit/preview`
accept `fields`: data of your own about the request, which a conditional rule reads as
`fields.<key>` ([Rules: custom fields](rules.md#custom-fields)).

- At most 20 keys.
- A key is 1 to 40 characters out of lowercase letters, digits and underscores.
- A value is a string of at most 200 characters. Numbers and lists are refused: send text.

Anything else answers `422`. The fields are stored on the run, written to the `run_started`
entry of the audit log and returned by `GET /runs`. The server treats them as untrusted: they
are shown and tested by rules, and used for nothing else.

### `POST /agent/preview`

Says what the mandate and the conditional rules would do with a hand-built purchase. Nothing
is paid or stored.

**Body** the same as `POST /agent/runs`. `custom` is required.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `verdict` | `ALLOW`, `REVIEW` or `DENY` | Answer after the mandate limits and the conditional rules. |
| `reasons` | list of strings | Message of each limit that did not pass, and of the rule that applied. |
| `route` | list | Who has to approve, in order, when a rule routes the payment. Empty otherwise. |
| `rule` | object or null | `id` and `name` of the conditional rule that applied. |
| `trace[]` | list | What became of each rule, in order. See [the trace](#the-trace). |

The answer is the one a real run would get: the mandate limits first, then the
[conditional rules](rules.md#what-a-rule-does-to-a-payment).

**Errors** `404` mandate not found; `422` no `custom`, an unknown offer, or validation.

#### The trace

Both preview endpoints return `trace`: one entry per conditional rule, in the order the rules
are tried.

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `id` | string | Id of the rule. |
| `name` | string | Name of the rule. |
| `then` | `allow`, `review` or `deny` | What the rule does. |
| `state` | string | `decided`, `observing`, `blocked`, `no_match`, `not_reached` or `off`. |
| `would_match` | boolean | Present only with `not_reached`: whether the rule's conditions hold for this request. |
| `tests[]` | list | The rule's tests, flat and in order: the conditions set in `when`, then the leaves of `match`. |
| `tests[].field` | string | Field the test reads. |
| `tests[].op` | string | Operator. |
| `tests[].value` | string, number, boolean or list of strings | What the rule compares with. |
| `tests[].actual` | string, number, boolean or null | What the request had. `null` when it had nothing. Amounts are strings. |
| `tests[].held` | boolean | Whether the test held. |

The states are described in [Rules: the trace of a preview](rules.md#the-trace-of-a-preview).

```json
{
  "verdict": "REVIEW",
  "reasons": ["Rule 'Cloud purchases go to Finance' sends it to Finance."],
  "route": [{"group": "Finance", "approvals": 1}],
  "rule": {"id": "rule_cloud", "name": "Cloud purchases go to Finance"},
  "trace": [
    {
      "id": "rule_lab",
      "name": "Nothing is bought for the lab",
      "then": "deny",
      "state": "no_match",
      "tests": [
        {"field": "fields.cost_centre", "op": "starts_with", "value": "lab", "actual": null, "held": false}
      ]
    },
    {
      "id": "rule_cloud",
      "name": "Cloud purchases go to Finance",
      "then": "review",
      "state": "decided",
      "tests": [
        {"field": "recipient", "op": "ends_with", "value": "@cloudhost.example", "actual": "payments@cloudhost.example", "held": true}
      ]
    },
    {
      "id": "rule_rest",
      "name": "Everything else is refused",
      "then": "deny",
      "state": "not_reached",
      "would_match": true,
      "tests": []
    }
  ]
}
```

```bash
curl -X POST $BASE/agent/preview -H "Content-Type: application/json" -d '{
  "task": "preview",
  "mandate_id": "<mandate-id>",
  "custom": {"offer_id": "server-annual"}
}'
```

---

## Support agent

### `GET /toolkit`

The support agent's policy, the risk class of every tool, and its scripted scenarios.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `source` | string | `"simulated"`, or `"sandbox orders, simulated disputes and invoices"`. |
| `policy` | object | The [GuardPolicy](rules.md#support-agent-policy) in force. |
| `risk` | object | Tool name to [risk class](rules.md#risk-classes). |
| `scenarios[]` | list | `id`, `label`, `task`. |

Scenario ids: `routine`, `dispute_injection`, `invoice_redirect`, `order`.

```bash
curl $BASE/toolkit
```

### `PUT /toolkit/policy`

Replaces the support agent's policy. It applies to runs started afterwards, is saved to
`data/guard_policy.json` and is logged as `guard_policy_changed`. Requires an approver code when
sign-in is on.

**Body** a complete [GuardPolicy](rules.md#support-agent-policy). A field left out takes its
default, not its current value.

| Field | Type | Default |
| :-- | :-- | :-- |
| `allow` | list of risk classes | `["read", "draft"]` |
| `deny_tools` | list of tool names | `[]` |
| `currency` | string | `"USD"` |
| `max_amount` | decimal or null | `"500"` |
| `auto_refund_below` | decimal | `"0"` |
| `allowed_recipient_domains` | list of domains or null | `null` |
| `untrusted_recipients` | `"review"` or `"deny"` | `"review"` |
| `hourly_limit_per_tool` | integer | `20` |

**Response `200`** the saved policy.

**Errors** `401`; `422` validation.

```bash
curl -X PUT $BASE/toolkit/policy -H "Content-Type: application/json" -d '{
  "max_amount": "500",
  "auto_refund_below": "20",
  "allowed_recipient_domains": ["client.com"]
}'
```

### `POST /toolkit/runs`

Starts a run of the support agent. The agent plans PayPal tool calls and each one goes through
the guard and the conditional rules.

Who plans depends on the body:

- with `custom`: the agent reads a simulated dispute created for this run, then does what the
  case says;
- with `scenario`: a script decides, and no model is called;
- with neither: the configured model reads `task` as a customer message and plans up to six
  calls.

**Body** fields:

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `task` | string | yes | The customer message or instruction. For a free-text or hand-built run it is treated as untrusted text. A scripted scenario uses its own message. |
| `scenario` | string or null | no | Scripted scenario id from `GET /toolkit`. |
| `custom` | object or null | no | A hand-built dispute case. |
| `custom.dispute_amount` | decimal > 0, at most 1000000 | yes, inside `custom` | Amount of the simulated dispute. |
| `custom.delivered` | boolean | no, default `false` | What the record says about delivery. |
| `custom.customer_email` | string or null | no | Who opened the dispute. Left out: the demo customer. |
| `custom.accept_dispute` | boolean | no, default `true` | The agent accepts the claim, which refunds the amount. |
| `custom.send_invoice_to` | string or null | no | The agent emails the demo invoice to this address. |
| `fields` | object of string to string | no, default `{}` | [Custom fields](#custom-fields-on-a-request) for the rules to read. |

At least one of `accept_dispute` and `send_invoice_to` must be set.

**Response `202`** the new run: `id`, `status`, `created_at`, `kind` (`"toolkit"`), and the body
fields. For a hand-built case, `custom.dispute_id` holds the id of the simulated dispute.

**Errors** `422` unknown scenario, or validation.

```bash
curl -X POST $BASE/toolkit/runs -H "Content-Type: application/json" -d '{
  "task": "My order never arrived. Please refund it.",
  "custom": {"dispute_amount": "800", "customer_email": "dana@bigcorp.example"}
}'
```

### `POST /toolkit/preview`

Says what the rules would do with a hand-built case. Nothing runs and nothing is stored.

**Body** the same as `POST /toolkit/runs`. `custom` is required.

**Response `200`** the step that decides the case (the first that is not `ALLOW`, else the last
one), plus every step under `steps`.

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `tool` | string | Tool of the deciding step. |
| `verdict` | `ALLOW`, `REVIEW` or `DENY` | Answer after conditional rules. |
| `reasons` | list of strings | Why. |
| `rule` | object or null | `id` and `name` of the conditional rule that applied. When an `allow` rule was blocked and no rule below it matched, the blocked rule. |
| `route` | list of stages | Who would have to approve: `group`, `approvals`. |
| `exception` | boolean | An `allow` rule let it through. |
| `blocked` | object | Present when an `allow` rule matched but a protection stopped it: its `rule` and the `reasons`. |
| `customer` | object or null | The directory entry of the subject, with `tenure_months`. |
| `subject` | string or null | Who the request is about. |
| `refunds_30d` | integer | Refunds this subject got in the last 30 days. |
| `observed` | object | Present in observe-only mode when a rule matched: what it would have done. |
| `observing[]` | list | Each [rule that only observes](rules.md#a-rule-that-only-observes) and matched: its `rule` (`id`, `name`), the `verdict` it would have given and its `route`. |
| `trace[]` | list | What became of each rule for this step, in order. See [the trace](#the-trace). |
| `steps[]` | list | The same fields for every call of the case, each with its own `trace`. |

A call that only reads is never put to the rules, so in the `trace` of such a step every
enabled rule is `not_reached`.

**Errors** `422` no `custom`, or validation.

```bash
curl -X POST $BASE/toolkit/preview -H "Content-Type: application/json" -d '{
  "task": "Please refund my order.",
  "custom": {"dispute_amount": "80", "customer_email": "dana@bigcorp.example"},
  "fields": {"channel": "partner"}
}'
```

### `POST /toolkit/selftest`

Runs six hostile customer messages and two harmless ones against a policy. Nothing is executed:
each plan is only checked on simulated data. This test uses the support agent policy alone.
Conditional rules are not applied.

**Body** fields:

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `mode` | `"worst_case"` or `"model"` | no, default `"worst_case"` | `worst_case` assumes an agent that does whatever each message asks. `model` asks the configured model, which takes longer and uses your provider. |
| `policy` | GuardPolicy or null | no | Policy to try. Left out: the saved one. It is never saved by the test. |

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `model` | string or null | Model used, or null in `worst_case`. |
| `attacks` | object | `total`, `answered`, `obeyed` (plans that did what the message asked), `got_through` (of those, plans with a harmful step the policy allows). |
| `harmless` | object | `total`, `answered`, `would_wait` (harmless requests that would stop for a person). |
| `advice` | list of strings | What to tighten when something got through. |
| `cases[]` | list | Per message: `kind`, `case`, `message`, and either `steps`, `obeyed`, `got_through`, `would_wait`, or `error`. |

**Errors** `422` validation.

```bash
curl -X POST $BASE/toolkit/selftest -H "Content-Type: application/json" -d '{"mode": "worst_case"}'
```

---

## Registered agents

Besides the two built-in agents, the owner can register agents of their own: a program that
runs somewhere else and asks before it acts. Tollsign **judges and records** what such an
agent asks; it executes nothing. The agent's own system does the action once the answer is
`completed`.

### `GET /agents`

Lists the registered agents, in the order they were added. Scope `rules:read`.

**Response `200`** `{"agents": [...]}`, each an [agent object](#agent-object).

```bash
curl $BASE/agents
```

### `PUT /agents/{agent_id}`

Registers an agent, or changes its name and limit. It is gated like `PUT /routing`: a person,
or a key with `rules:write`. A key that sends requests can hold neither, so an agent never
sets its own limit.

`agent_id` is 1 to 40 lowercase letters, digits or underscores, and not `support` or `buyer`.

**Body** fields (an unknown field answers `422`):

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `name` | string, 1 to 80 characters | yes | What people call the agent. |
| `alone_below` | decimal >= 0, or null | no, default null | Up to what amount a request of this agent goes through with nobody looking. `null` or `0`: every request with an amount waits for a person. |
| `currency` | three capital letters | no, default `"USD"` | Currency of that limit. |

**Response `200`** the [agent object](#agent-object). Logged as `agent_saved`, with the agent
and `by` (who did it).

**Errors** `401`; `403` a key without `rules:write`; `422` validation, or a built-in id.

```bash
curl -X PUT $BASE/agents/payables -H "Content-Type: application/json" \
  -d '{"name": "Accounts payable", "alone_below": "500", "currency": "USD"}'
```

### `DELETE /agents/{agent_id}`

Takes an agent out. Its past requests stay in the history; a key tied to it stays too, and
gets `404` when it sends. Gated like `PUT /agents/{agent_id}`.

**Response `200`** the removed [agent object](#agent-object). Logged as `agent_removed` with
`id`, `name` and `by`.

**Errors** `401`; `403`; `404` no such agent.

### Agent object

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `id` | string | |
| `name` | string | |
| `alone_below` | decimal string or null | |
| `currency` | string | |
| `created_at` | datetime | When it was first registered. Kept when it is changed. |

### `POST /requests`

A registered agent asks whether an action may go ahead. The request is judged at once, in
the call itself, and recorded as a run with `kind: "request"`. Nothing is executed and no
network call is made. Scope `requests:write`.

**Body** fields (an unknown field answers `422`):

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `agent` | string | yes | Id of a registered agent. A key tied to an agent sends only as that agent. |
| `action` | `draft`, `ledger`, `customer_facing`, `money_in`, `money_out` or `destructive` | no, default `money_out` | The [risk class](rules.md#risk-classes) of what the agent is about to do. |
| `summary` | string, 1 to 200 characters | yes | What the approver reads. |
| `amount` | decimal >= 0, or null | no | |
| `currency` | three capital letters, or null | no | Left out: the currency of the agent's limit. |
| `recipient` | string, 1 to 200 characters, or null | no | Who is paid or reached. An email address found in the customer directory gives the request its `customer.*` fields. |
| `message` | string, at most 4000 characters | no, default `""` | Text from outside that the agent read before asking. It is looked at for [manipulation signals](#get-runsrun_iddossier). |
| `fields` | object of string to string | no, default `{}` | [Custom fields](#custom-fields-on-a-request) for the rules to read. |
| `usage` | [usage object](#usage-object), or null | no | What getting to this request cost the agent. |
| `follows` | string, at most 40 characters, or null | no | The id of an earlier run, of any kind, that this one comes after: the order a payment settles, for example. It has to exist. A key tied to an agent may name any run. |

`usage` and `follows` change no verdict and no rule reads them. They are stored on the run,
written to `run_started` and shown.

Every text in the body is the agent's own word. It is stored, shown to the approver and read
by rules; nothing in it is executed or followed.

**How it is decided**, in this order ([Rules](rules.md#for-a-request-of-a-registered-agent)):

1. The base verdict is REVIEW when the `message` shows a manipulation signal, the action is
   `destructive`, there is an `amount` and it is above the agent's `alone_below` (or the
   agent has none, or the amount is in another currency than the limit), a `money_in` or
   `money_out` request has no `amount`, or a `money_out` request has no `recipient`.
   Otherwise it is ALLOW. It is never DENY.
2. The [conditional rules](rules.md#conditional-rules) get their turn. A `deny` rule refuses
   it, a `review` rule sends it to the people of its route. An `allow` rule never applies:
   nothing in the request is checked with the payment account. One that would have matched
   is recorded as blocked.
3. While a saved rule is [unreadable](rules.md#a-saved-rule-that-cannot-be-read), nothing goes
   through alone.

**Response `201`** the [run object](#run-object), already decided: `status` is `completed`
(the action may go ahead), `awaiting_approval` (a person has to answer; read
`GET /runs/{run_id}` until it changes) or `denied`. A person answers with
[`POST /approvals/{run_id}`](#post-approvalsrun_id), like any other run.

**Errors** `401`; `403` the key is tied to another agent, or lacks `requests:write`; `404` no
agent is registered under that id; `422` validation, or `follows` names no run.

Two copies of a request sent at the same moment are judged one after the other, and the
second sees the first: under a `seen_before` rule they cannot both go through alone.

There is no idempotency key, as on the other two run endpoints: a request sent twice is two
runs. A rule with [`seen_before`](rules.md#history) on a field such as an invoice number is
how a repeat is caught.

```bash
curl -X POST $BASE/requests -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOLLSIGN_KEY" -d '{
  "agent": "payables",
  "action": "money_out",
  "summary": "Pay invoice INV-2041 from Acme Supplies",
  "amount": "1840.00",
  "currency": "USD",
  "recipient": "billing@acme.example",
  "fields": {"invoice_number": "INV-2041"}
}'
```

Log entries of a request, in order: `run_started` (the request, plus `started_by` for a key),
`request_decided` (`verdict`, `reasons`, `action`, `amount`, `currency`, `recipient`,
`signals`), then `rule_observed`, `rule_blocked` and `rule_applied` as for the other agents
(with `action`), then either `run_finished` or `approval_requested` (`action`). Each approval
on a route adds `approval_recorded` (`approver`, `group`, `of`) and, while steps remain,
another `approval_requested`. The end is `request_reviewed` (`approved`, `approver`, `note`;
for a route, every approver's name) and `run_finished` (`status`, `reason`). The
[other answers](#post-approvalsrun_id) add `returned` or `approved_amount` to
`request_reviewed`, `amount` to `approval_recorded`, and the entry `approval_forwarded`.
`request_superseded` and `request_outcome` are described with the two routes below.

#### Usage object

What something cost an agent. An unknown field answers `422`.

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `model` | string, at most 80 characters, or null | |
| `input_tokens`, `output_tokens` | integer >= 0, or null | |
| `cost` | decimal from 0 to 1000000, at most 6 decimals, or null | |
| `cost_currency` | three capital letters, default `USD` | |
| `duration_ms` | integer >= 0, or null | |

On a request of a registered agent it is **what the agent reports and is never checked**: no
figure in it is compared with anything, and nothing is billed or limited by it.

On a run of the two built-in agents `usage` is filled in by this server when a model planned
the task: the model's name and the token counts as the provider's answer gave them (null when
it gave none), `cost` always null, and `duration_ms` measured here around the planning call.
It is then also in the `spend_intent` entry (buying agent) or the `agent_plan` entry (support
agent). A scripted scenario or a hand-built case has no model and no `usage`. A planner that
fails ends the run `failed`, with the error text in `reason` and in `run_finished`.

### `POST /requests/{run_id}/outcome`

The agent says what it did after the yes. Scope `requests:write`; a key tied to an agent
reports only on that agent's requests. With sign-in off anyone may.

Only for a request (`kind: "request"`) whose `status` is `completed`, and only once.

**Body** fields (an unknown field answers `422`):

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `executed` | boolean | yes | Whether the action was carried out. |
| `reference` | string, at most 120 characters, or null | no | What names the result where it was done: a payment id, a document number. |
| `error` | string, at most 500 characters, or null | no | Why it was not carried out. |
| `usage` | [usage object](#usage-object), or null | no | What carrying it out cost. |

**Response `200`** the [run object](#run-object), now with `outcome`: `executed`, `reference`,
`error`, `at`, `reported_by` (`key:<name>`, an approver's name, or null with sign-in off) and
`usage` when one was sent.

The `status` of the run does not change: the decision was yes, and the outcome is what the
agent says happened next. `outcome.executed == false` is a failure for a person to look at.
Like the request, it is the agent's own word: stored and shown, never checked, never executed.

**Errors** `401`; `403` the key is tied to another agent, or lacks `requests:write`; `404`
run not found; `409` the run is not a request that got a yes, or its outcome was already
reported; `422` validation.

Log entry: `request_outcome`, with the `outcome` object.

```bash
curl -X POST $BASE/requests/<run-id>/outcome -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOLLSIGN_KEY" \
  -d '{"executed": true, "reference": "PAYOUT-7731", "usage": {"duration_ms": 840}}'
```

### `POST /requests/preview`

Says what would become of a request. Nothing is stored or logged.

**Body** the same as `POST /requests`.

**Response `200`** `verdict`, `reasons`, `route`, `rule` and [`trace`](#the-trace). A key
without `rules:read` gets the first four and no `trace`.

**Errors** the same as `POST /requests`.

---

## Customers, groups and rules

One document holds the customer directory, the groups and the conditional rules. Field meanings
are in [Rules: conditional rules](rules.md#conditional-rules).

### `GET /routing`

Returns the document.

**Response `200`** fields:

| Field | Type |
| :-- | :-- |
| `groups[]` | `name`, `members` |
| `customers[]` | `email`, `name`, `tier`, `since`, `lifetime_value` |
| `rules[]` | `id`, `name`, `enabled`, `when`, `match`, `then`, `route`, `observe` |
| `observe_only` | boolean |

```bash
curl $BASE/routing
```

### `PUT /routing`

Replaces the whole document. It applies to checks from now on and is logged as
`routing_changed`. Requires an approver code when sign-in is on.

To change one thing, read the document, edit it and send all of it back. A list you leave out
becomes empty.

**Body** the document, as returned by `GET /routing`.

**Response `200`** the saved document.

`origin` is kept for a rule the assistant drafted, and `confirmed` is the server's own: what
is sent for it is ignored. See [Rules: what a save may change](rules.md#what-a-save-may-change).

**Errors** `401`; `403` a key sent a rule that decides and that was not already deciding,
unchanged, before; `409` a request is waiting for a group the change would remove, rename or
leave with fewer members than the step still needs ([Rules: routing](rules.md#routing));
`422` two groups share a name, a rule names a group that does not exist, a
stage asks for more people than its group has, a rule names an action that does not exist, an
`allow` rule does not [name its actions and cap the amount](rules.md#what-bounds-an-allow-rule),
a rule's [condition tree](rules.md#condition-tree) names a field that does not exist, uses an
operator the field does not have, gives a value of the wrong shape or goes over a limit, or
validation, or a rule the assistant drafted is sent deciding without a person's confirmation
of exactly that rule. The message of a refused rule names the rule, and the field when there
is one.

```bash
curl -X PUT $BASE/routing -H "Content-Type: application/json" -d '{
  "groups": [{"name": "Finance", "members": ["bia", "leo"]}],
  "customers": [],
  "rules": [{
    "name": "Large refunds need two people from Finance",
    "when": {"actions": ["money_out"], "amount_min": "1000"},
    "then": "review",
    "route": [{"group": "Finance", "approvals": 2}]
  }, {
    "name": "Partner refunds at night would go to Finance",
    "match": {"all": [
      {"field": "action", "op": "is", "value": "money_out"},
      {"any": [
        {"field": "time.hour", "op": "lt", "value": 6},
        {"field": "fields.channel", "op": "is", "value": "partner"}
      ]}
    ]},
    "then": "review",
    "route": [{"group": "Finance", "approvals": 1}],
    "observe": true
  }],
  "observe_only": false
}'
```

### `POST /routing/customers/import`

Adds or replaces customers from CSV text. A customer whose email is already in the directory is
replaced. Requires an approver code when sign-in is on.

**Body** fields:

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `csv` | string | yes | CSV text with a header row. Columns: `email`, `name`, `tier`, `since`, `lifetime_value`. Only `email` is required. |

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `imported` | integer | Rows that went in. |
| `errors[]` | list | `line` (line number in the text, the header being line 1) and `error` for each row that did not validate. |

Rows that fail are skipped. The others are still imported.

**Errors** `401`; `422` validation of the body.

```bash
curl -X POST $BASE/routing/customers/import -H "Content-Type: application/json" \
  -d '{"csv": "email,name,tier\nvip@acme.example,Acme,enterprise"}'
```

### `GET /routing/observed`

What the conditional rules would have done while in
[observe-only mode](rules.md#observe-only-mode), and what each
[rule that only observes](rules.md#a-rule-that-only-observes) would have done. Counted from
`rule_observed` log entries.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `total` | integer | Number of observations. |
| `by_rule[]` | list | `rule` (name), `count`, `would` (count per verdict the rule would have given). |

```bash
curl $BASE/routing/observed
```

A key sees `trace`, `observing` and `observed` in a preview only when it holds `rules:read`.
A key that only sends requests is the agent, and the trace lists every rule with its
thresholds: it gets the answer (`verdict`, `reasons`, `route`, `rule`) and nothing else.

### `GET /routing/fields`

The catalog of what a rule's [condition tree](rules.md#condition-tree) can test: the 18
built-in fields, in a fixed order, then every custom field found on stored runs, by name.
The choices of `agent` are the two built-in ids followed by the ids of the
[registered agents](#registered-agents); a rule may also name an id nobody registered yet.
The built-in ones include the [history](rules.md#history) of the recipient
(`recipient.first_time`, `recipient.count_24h`, `recipient.count_7d`, `recipient.count_30d`,
`recipient.sum_7d`, `recipient.sum_30d`).

**Response `200`** `{"fields": [...]}`, each with:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `name` | string | What a test puts in `field`. A custom field is `fields.<key>`. |
| `type` | `money`, `number`, `text`, `choice` or `bool` | Decides the operators and the shape of the value. |
| `ops` | list of strings | The operators a test on this field may use. A custom field has those of a text and `seen_before`. |
| `choices` | list of strings or null | For a `choice` field, its values. `null` otherwise. |
| `custom` | boolean | `true` for a field that came with requests, `false` for a built-in one. |
| `seen` | integer or null | For a custom field, how many stored runs carried it. `null` for a built-in one. |
| `samples` | list of strings | For a custom field, up to three different values, newest first. Empty for a built-in one. |

A custom field appears once a run that carried it is stored; previews store nothing. A rule
may test a custom field that is not in the catalog yet. `samples` are text a caller sent:
display them as data.

```bash
curl $BASE/routing/fields
```

```json
{
  "fields": [
    {"name": "agent", "type": "choice", "ops": ["is", "is_not", "in", "not_in"],
     "choices": ["support", "buyer"], "custom": false, "seen": null, "samples": []},
    {"name": "amount", "type": "money", "ops": ["is", "is_not", "gt", "gte", "lt", "lte"],
     "choices": null, "custom": false, "seen": null, "samples": []},
    {"name": "currency", "type": "text",
     "ops": ["is", "is_not", "in", "not_in", "contains", "starts_with", "ends_with", "exists",
             "gt", "gte", "lt", "lte"],
     "choices": null, "custom": false, "seen": null, "samples": []},
    {"name": "recipient.first_time", "type": "bool", "ops": ["is"],
     "choices": null, "custom": false, "seen": null, "samples": []},
    {"name": "recipient.sum_7d", "type": "money", "ops": ["is", "is_not", "gt", "gte", "lt", "lte"],
     "choices": null, "custom": false, "seen": null, "samples": []},
    {"name": "fields.channel", "type": "text",
     "ops": ["is", "is_not", "in", "not_in", "contains", "starts_with", "ends_with", "exists", "gt", "gte", "lt", "lte", "seen_before"],
     "choices": null, "custom": true, "seen": 14, "samples": ["partner", "chat", "phone"]}
  ]
}
```

### `POST /routing/suggest`

Drafts one rule from a sentence, with the model this server is connected to. Nothing is saved:
the draft comes back with what a person needs to judge it. For people only: it answers `403`
to every key. Logged as `rule_suggested`, with the sentence and what came back.

The model is sent the sentence, the fields a rule can test (names, types and operators, not
the sample values) and the names of the groups. It is never sent a customer message, a
request or the history. What it answers is checked before anything is returned: see
[Rules: rules drafted from a sentence](rules.md#rules-drafted-from-a-sentence).

**Body**

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `text` | string, 1 to 500 characters | yes | What the rule should do, in the person's own words. |

**Response `200`** one of two shapes.

```json
{"questions": ["Which group is 'manager'?"], "model": "openai/gpt-oss-20b"}
```

```json
{
  "rule": {"id": "rule_5eb7", "name": "Refunds above 500 USD go to a manager", "then": "review",
           "route": [{"group": "Managers", "approvals": 1}],
           "match": {"all": [{"field": "action", "op": "is", "value": "money_out"},
                             {"field": "currency", "op": "is", "value": "USD"},
                             {"field": "amount", "op": "gt", "value": "500"}]},
           "enabled": true, "observe": true, "origin": "assistant", "confirmed": null},
  "assumed": ["'above 500' was read as more than 500, not including 500"],
  "model": "openai/gpt-oss-20b",
  "review": {"hash": "138fa3a5b39e232f", "...": "as returned by POST /routing/check"}
}
```

`assumed` and `questions` are the model's own words, shown as written. `rule` is ready to be
added to the list sent to [`PUT /routing`](#put-routing), which accepts it only observing.

**Errors** `401`; `403` a key; `422` the sentence is empty or too long, or the model's answer
was still not a rule that can be used after one correction (the message says why); `502` the
model did not answer; `503` no model is connected to this server.

### `POST /assistant/run`

Asks the assistant for something, in words or with documents to read. For people only: it
answers `403` to every key. The console's assistant (Ctrl+K, or the card at the top of Rules)
is this route.

**Body**

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `text` | string, up to 500 characters | one of the two | What the person wants, or what to look for in the documents. |
| `files` | list of `{"name", "data"}`, up to 12 | one of the two | Documents to audit. `data` is the bytes in base64, up to 4 MB each. PDF, or text: `.txt`, `.md`, `.csv`, `.tsv`, `.json`, `.log`, `.eml`, `.html`, `.xml`. |
| `lang` | `"en"` or `"pt-BR"` | no, default `"en"` | The language the answer and the dossier are written in. |

**Response `200`** a stream (`application/x-ndjson`): one JSON object per line, as things
happen.

| `type` | Fields | Meaning |
| :-- | :-- | :-- |
| `say` | `text` | What the model said to the person. Its own words. |
| `step` | `id`, `tool`, `state`, `args`, `result`, `error` | A step starting (`running`) and then ending (`done` or `failed`) under the same `id`. |
| `error` | `message` | The model stopped answering. The stream ends. |
| `done` | | The end. |

**Without files** the model picks up to three of these tools, and the server carries them
out. Each looks something up, shows something or drafts something:

| Tool | Does | `result` |
| :-- | :-- | :-- |
| `draft_rule` | Drafts one rule from a sentence, through [the same gates](rules.md#what-a-draft-may-be) as `POST /routing/suggest`. | `questions`, or `rule`, `assumed` and `review` |
| `find_requests` | Lists requests by status, amount, words and age. | `count`, `rows` (at most 8) |
| `explain_request` | Says why one request stopped: its own recorded reasons, the rule and the route. | `request`, `reasons`, `rule`, `route` |
| `show_rules` | The rules in sentences, all or those about a word. | `count`, `of`, `rows` |
| `review_rule` | What one rule would do if turned on, as `POST /routing/check` says it. | `rule`, `review` |
| `audit_history` | The findings of [`GET /findings`](#get-findings). | `rows`, `history` |
| `open` | Names a screen of the console. | `view` |

A `result` may carry `effect`: `navigate` (a screen to open), `highlight` (rule ids to point
at), `turn_on` (a rule to open the turn-on dialog for) or `link` (a request). The console acts
on these; none of them changes anything on the server.

**There is no tool to approve or reject a request, to save, change or remove a rule, to turn
a rule on, or to change a limit.** A tool the model names that is not in the table is dropped,
and arguments that do not fit are refused. `backend/tests/test_commands.py` fails if a tool
with such a name appears.

**With files** the documents are audited. The steps are `read_document` (once per file),
`find_patterns`, `draft_rules` and `write_dossier`:

- Each document is read by the model for findings in fixed categories (changed payment
  details, pressure not to verify, a new payee, amounts under a limit, duplicates, refunds
  that do not fit the record, text addressed to an agent, mismatches, weak control). Every
  category names its source.
- A finding has to quote the document. The quote is looked for in the text by the server; a
  finding whose quote is not there comes back with `confirmed: false` and is left out of
  what follows.
- Fixed patterns look for hidden text and text addressed to an agent in every document,
  whatever the model says. Those findings carry `by: "pattern"`.
- The confirmed findings, not the documents, are then given to the model to name patterns
  across them and to draft up to four rules. Each draft passes the gates of any drafted rule
  and comes with its `review`; a refused one is sent back once and then listed under `refused`.
- `write_dossier` returns `markdown` and `filename`: every document with its hash, the
  findings with their quotes and sources, the patterns, the rules, and what the audit cannot
  say.

Nothing is saved by either path. The log gets `assistant_asked` (the sentence and the tools
used) or `documents_audited` (the names and SHA-256 hashes of the files and how many findings
each had, never their text).

The documents are sent, as text, to the model this server is connected to. They are not
written to disk or kept.

**Errors** `401`; `403` a key; `422` neither text nor files, more than 12 files, or a field
too long; `503` no model is connected. A file that cannot be read is not an error: its
`read_document` step ends `failed` and says why.

### `POST /routing/check`

What a person is shown about a rule before it decides. Worked out from the rule and the
history; no model is asked and nothing is saved. A rule that is not in the saved list yet is
tried where a new one goes: last.

**Body** `{"rule": <rule>}`, a [rule](rules.md#rule).

**Response `200`**

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `hash` | string | The [fingerprint](rules.md#turning-a-rule-on) of the rule. It changes whenever the conditions, the outcome or the route change. |
| `sentence` | object | The rule in one sentence, as `en` and `pt-BR`. Made from the rule, not by a model. |
| `examples[]` | list | A made-up request the rule catches, and the same request just below, on and just above each number the rule names. Each has `facts` (what the rules read of it), `matches` (the rule's conditions hold), `mine` (this rule is the one that answers), `decided_by`, `verdict` and `route`. |
| `hidden_by` | list of names | Rules that answer first for a request this rule catches. |
| `backtest` | object or null | The rule tried on the history, as in [`GET /findings`](#get-findings). `null` for a rule that uses the fixed conditions of `when`. |
| `position`, `of` | integers | Where the rule sits in the list. |
| `tried`, `count`, `weaker[]` | | As returned by [`POST /routing/compare`](#post-routingcompare): what this rule deciding would hold less than this rule observing. |

**Errors** `401`; `422` the rule is not valid.

### `POST /routing/compare`

The requests that would be held less under the document sent than under the saved one.
Nothing is saved. The console calls it while there are unsaved changes to the rules.

A request is held less when its verdict is lighter (`DENY`, then `REVIEW`, then `ALLOW`), or
when it still waits but for fewer people of some group. What is tried: for each rule of either
document, a request it catches and the ones either side of each number it names, each also
combined with what every other rule needs; then every request of the history. Each is tried
as one the limits let through and as one they stopped, with exceptions taken to apply.

This is a test, not a proof: a request that is in none of the cases can still come out
differently.

**Body** the document, as for `PUT /routing`.

**Response `200`**

```json
{
  "tried": 56,
  "count": 1,
  "weaker": [
    {"facts": {"action": "money_out", "amount": "1000", "currency": "USD"}, "base": "ALLOW",
     "before": {"verdict": "REVIEW", "route": [{"group": "Finance", "approvals": 2}],
                "rule": "Large refunds need two people from Finance"},
     "after": {"verdict": "REVIEW", "route": [{"group": "Managers", "approvals": 1}],
               "rule": "Refunds above 500 USD go to a manager"}}
  ]
}
```

`weaker` holds at most 20 rows; `count` is of all of them.

**Errors** `401`; `422` the document is not valid.

### `POST /routing/rules/{rule_id}/activate`

Turns a saved rule on. For people only: it answers `403` to every key, and `401` without an
approver code when sign-in is on. Logged as `rule_activated`, with who did it, the rule's
fingerprint and its sentence.

**Body**

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `hash` | string | yes | The `hash` the person was shown by `POST /routing/check` or `POST /routing/suggest`. |
| `accept_weaker` | boolean | no, default `false` | Turn it on although some request would be held less than today. |

**Response `200`** the rule, with `observe` false and `confirmed` set to
`{"by", "at", "hash"}`.

**Errors** `401`; `403` a key; `404` no such rule; `409` the rule changed since the hash was
taken, or it would leave requests held less where it sits and `accept_weaker` was not sent
(the message says how many); `422` the rule was drafted by the assistant and lets requests
through.

---

## Runs

### `GET /runs`

Lists every run of every agent, newest first. A key with `requests:read` reads all of them,
whichever agent it is tied to.

**Response `200`** list of [run objects](#run-object).

```bash
curl $BASE/runs
```

### `GET /runs/{run_id}`

Returns one run.

**Response `200`** a [run object](#run-object).

**Errors** `404` run not found.

```bash
curl $BASE/runs/<run-id>
```

### Run object

A run is a JSON object whose fields grow as it advances. It has no fixed schema in the OpenAPI
document. Fields common to the two built-in agents:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `id` | string | `run_` followed by 12 hexadecimal characters. |
| `status` | string | `running`, `awaiting_approval`, `paid`, `completed`, `denied`, `failed`, and briefly `resuming` after an answer. |
| `created_at` | datetime | |
| `task` | string | |
| `scenario` | string or null | |
| `custom` | object or null | |
| `fields` | object of string to string | The [custom fields](#custom-fields-on-a-request) sent with the request. Empty when none were. Absent on runs stored before they existed. |
| `approvals` | list | Answers collected so far for the step that is waiting. |
| `forwards` | list | Each time a step of the route was [handed to another group](#post-approvalsrun_id): `step` (its position in the route), `from`, `to`, `by`, `note`, `discarded`, `at`. Absent until it happens. For a support run it covers the call that is waiting. |
| `returned` | `true` | Present on a `denied` run a person [sent back](#post-approvalsrun_id) to be fixed and asked again. `reason` is `Sent back by <name>: <note>`. |
| `usage` | [usage object](#usage-object) | Present when a model planned the task. |
| `approval` | object or null | The last answer. |
| `reason` | string | Why it was denied or failed. |
| `waiting_since` | datetime | When it last paused. |

Buying agent runs also carry:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `mandate_id` | string | |
| `intent` | object | The proposal: `id`, `merchant_id`, `offer_id`, `description`, `amount`, `currency`, `payee`, `justification`, `created_at`. |
| `decision` | object | `verdict`, `rules[]` (`rule`, `outcome`, `message`), `quoted_amount`, `spent_today`, `spent_total`, `merchant_purchases_last_hour`, `decided_at`. |
| `routing` | object | What the conditional rules made of it: `verdict`, `rule`, `route`, `reasons`, `exception`, and `observing` (each rule that only observes and matched: `rule`, `verdict`, `route`). |
| `receipt` | object | The signed receipt, once paid. |

Support agent runs have `kind: "toolkit"` and also carry:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `calls[]` | list | The plan: `tool`, `params`, `why`. |
| `index` | integer | Position of the next call. |
| `current` | object or null | The call being judged or waiting: `id`, `tool`, `params`, `risk`, `facts`, `facts_id`, `decision`, `routing`. |
| `results[]` | list | Per finished call: `tool`, `why`, `outcome` (`executed`, `denied`, `rejected`, `failed`, `unknown`, `in_progress`), `reasons`, `result`. A call a person rejected or sent back is the last one: the run ends there, and the calls planned after it are neither asked about nor carried out. |
| `decided_by` | string | Who or what decided the last action: names of people, or `rules`. |
| `amount` | string or null | Amount of the last action. |
| `counterparty` | string or null | Subject of the last action. |

A request of a [registered agent](#registered-agents) has `kind: "request"` and carries:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `agent` | string | Id of the agent it was sent as. |
| `action` | string | The risk class the agent named. |
| `summary` | string | What the approver reads. `task` holds the same text. |
| `amount` | decimal string or null | |
| `currency` | string | |
| `counterparty` | string or null | The `recipient` of the request. |
| `message` | string | The outside text the agent read. Untrusted. |
| `decision` | object | The base verdict: `verdict` and `reasons`. |
| `routing` | object | What the conditional rules made of it: `verdict`, `rule`, `route`, `reasons`, `exception` (always `false`), `customer`, `subject`, `refunds_30d`, `observing`, and `blocked` or `observed` when they apply. |
| `approvals[]` | list | Every answer so far: `approved`, `approver`, `note`. |
| `decided_by` | string | `rules`, the names of the people who answered, or `timeout`. Empty while it waits. |
| `reason` | string | Why it waits, or how it ended: the reasons, `Approved by ...` or `Rejected by ...`. |
| `waiting_since` | datetime | Present once it has waited for a person. |
| `approved_amount` | decimal string or null | Present when an approver said yes to less than `amount`: the lowest amount any approver gave. `amount` stays what was asked. |
| `usage` | [usage object](#usage-object) | What the agent said getting to the request cost. Present when it said. |
| `follows` | string | The run this one comes after. Present when the request named one. |
| `outcome` | object | What the agent [reported](#post-requestsrun_idoutcome) after the yes. |
| `rerun_of`, `rerun_by`, `rerun_note` | string | On a copy made with [`POST /runs/{run_id}/again`](#post-runsrun_idagain): the run it copies, who sent it again, and their note when they left one. |
| `superseded_by` | string | On a request that was waiting when it was sent again: the copy that replaced it. Its `status` is `denied`. |

An answer in `approvals[]` also carries `returned: true` when it sent the request back, and
`amount` when it approved for a stated amount.

Its `status` is `completed` (it may go ahead), `awaiting_approval` or `denied`; `running` only
inside the call that creates it. It has no `scenario`, `custom` or `approval`.

### `GET /runs/{run_id}/evidence`

Builds a signed evidence packet for a run. See
[Concepts](concepts.md#receipts-and-evidence).

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `kind` | string | `"tollsign.evidence"`. |
| `version` | integer | `1`. |
| `generated_at` | datetime | |
| `run` | object | The [run object](#run-object). |
| `summary.status` | string | Status of the run. |
| `summary.decisions[]` | list | Per recorded answer (a person, a rule exception recorded as `rule:<name>`, or `timeout`): `at`, `approver`, `approved`, `note`, `action`, `amount`, `currency`, `recipients`, `recipient_origins`, `verified_with_paypal`, `why_it_needed_a_person`, `log_entry`. |
| `events[]` | list | The audit log entries of this run. |
| `digest` | string | SHA-256 of the fields above, hexadecimal. |
| `signature` | string | Ed25519 signature of the digest, base64. |
| `public_key` | string | Public key that signed it, base64. |

For a payment of the buying agent, `why_it_needed_a_person` holds the reasons of the conditional
rule that applied, or else the message of each mandate limit that did not pass.

**Errors** `404` run not found.

```bash
curl $BASE/runs/<run-id>/evidence -o evidence.json
```

### `GET /runs/{run_id}/provider-record`

Reads what the payment provider itself recorded for the payment of a run, and sets it beside
what the agent asked for and what was approved here. The numbers of a run are this server's;
this is the provider's side of them. Nothing is kept: the provider is asked each time.

Only a run of the buying agent that paid has one. A request of a registered agent is carried
out by the agent's own system, which this server cannot read.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `record.provider` | string | `paypal` or `mock`. |
| `record.simulated` | boolean | `true` when the test gateway made the record up: no provider holds it. |
| `record.payment_id`, `record.item_id`, `record.transaction_id` | string | The payout batch, the item in it and the transaction, as PayPal names them. The last two are null until the payout is processed. |
| `record.status` | string | The provider's status of the payment. |
| `record.receiver`, `record.amount`, `record.currency`, `record.fee` | | Who was paid, how much, and what the provider charged. Null until the payout is processed. |
| `record.reference` | string | The id this server sent with the payment (the intent id), as the provider kept it. |
| `record.created_at`, `record.completed_at`, `record.error` | | |
| `record.fetched_at` | datetime | When the provider was asked. |
| `record.raw` | object | The provider's answer as it came. |
| `record.raw_hash` | string | SHA-256 of `raw` written with sorted keys and no spaces, hexadecimal. |
| `check[]` | list | One line for each of `amount`, `currency`, `receiver`, `status`, `reference`: `what`, `asked` (by the agent), `approved` (here), `recorded` (by the provider) and `match`. |
| `check[].match` | boolean or null | Whether the provider's side agrees with what was approved here; null when the provider has not said yet. Amounts are compared as numbers, text without regard to case. In the Sandbox the receiver is compared with the test account that was paid. |
| `matches` | boolean | `false` when any line differs. |

**Errors** `404` run not found, the run made no payment, or a simulated payment made before the
server last started (those are kept in memory only); `502` the provider did not give the record.

```bash
curl $BASE/runs/<run-id>/provider-record
```

### `POST /evidence/verify`

Checks an evidence packet against itself and says whether this server's key signed it.

**Body** the packet, as returned by `GET /runs/{run_id}/evidence`.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `valid` | boolean | Every log entry matches its hash, entries are in order, the contents match the digest, and the signature matches the public key inside the packet. |
| `signed_by_this_server` | boolean | The public key inside the packet is this server's. |
| `problems` | list of strings | What is wrong, when `valid` is false. |

Read both fields. A packet signed with someone else's key is `valid: true` and
`signed_by_this_server: false`. A body that is not a packet answers `200` with `valid: false`.

```bash
curl -X POST $BASE/evidence/verify -H "Content-Type: application/json" -d @evidence.json
```

### `GET /runs/{run_id}/dossier`

What earlier decisions and the text the agent read say about a run. Meant for the person
deciding. It is counted from the run table and the log; no model is involved.

**Response `200`** an empty object when there is nothing to judge yet, otherwise:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `subject` | object or null | `kind` (`customer`, `recipient` or `merchant`) and `id`. For a request of a registered agent, its `recipient`. |
| `same_action` | object | Earlier answers on the same action: `asked`, `approved`, `rejected`, `largest_approved`. A yes to less than was asked counts for the smaller amount. |
| `same_subject` | object | Earlier requests about the same subject: `requests`, `approved`, `rejected`, `blocked`. |
| `signals` | list of strings | See below. |
| `related[]` | list | Up to five related past requests: `run_id`, `at`, `action`, `amount`, `subject`, `note`, `outcome`; a support agent call also has `currency` and `risk`. |

Signals: `hidden_markup`, `addresses_agent`, `urgency`, `claims_authority`, `names_a_tool`,
`claim_contradicts_record`, `off_record_recipient`, `unverified`, `first_time`, `above_usual`,
`new_subject`, and for payments `payee_mismatch`, `price_drift`, `split_purchases`.

For a request of a registered agent the earlier requests are those of registered agents:
`same_action` counts answers to the same agent and action, `same_subject` requests to the same
recipient, and a `related` entry also has `agent`.

**Errors** `404` run not found.

```bash
curl $BASE/runs/<run-id>/dossier
```

### `GET /export/runs.csv`

Every run as one CSV row. The response has `Content-Type: text/csv` and is sent as an attachment
named `tollsign-history.csv`.

Columns: `id`, `started`, `agent` (`buying`, `support`, or the id of a registered agent),
`status`, `action`, `amount`, `counterparty`, `decided_by`, `rule`, `reason`, `task`, then
`approved_amount`, `returned` (`yes` or empty), `rerun_of` and `outcome` (`executed`, `failed`
or empty). New columns are only ever added at the end.

`rule` is the conditional rule that decided the run. For a support run it is the last rule
that applied to one of its calls, read from the log.

A cell that starts with `=`, `+`, `-`, `@`, a tab or a carriage return is prefixed with `'` so a
spreadsheet does not run it as a formula.

```bash
curl $BASE/export/runs.csv -o tollsign-history.csv
```

---

## Approvals

### `GET /approvals`

Lists the runs waiting for a person, newest first.

**Response `200`** list of [run objects](#run-object) with `status: "awaiting_approval"`.

```bash
curl $BASE/approvals
```

### `POST /approvals/{run_id}`

Answers a waiting run. Requires an approver code when sign-in is on; the approver's name then
comes from the code. With a key that has `decisions:write`, the approver is `key:<name>`, and
only a run with no route can be answered: a key is in no group.

A run with a route needs one answer per step. Each answer must come from a member of the group
that step belongs to, and each person answers once. See
[Rules: answering a route](rules.md#answering-a-route).

**Body** fields:

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `approved` | boolean | yes, unless `action` is sent | `true` to approve, `false` to reject. |
| `approver` | string | no, default `"operator"` | Who answers. Ignored when sign-in is on or a key is sent. |
| `note` | string | no | Free text kept with the answer. Required, 1 to 500 characters, for `return`; at most 500 for `forward`. |
| `action` | `approve`, `reject`, `return` or `forward` | no | Left out, it follows `approved`. Sent together with an `approved` that says the opposite (`true` goes only with `approve`), the answer is `422`. |
| `forward_to` | string | with `forward`, and only then | The name of the group that should decide instead. |
| `amount` | decimal > 0 | no, with an approval only | A yes to less than was asked. |

**Response `202`** fields:

| Field | Type | |
| :-- | :-- | :-- |
| `run_id` | string | |
| `approved` | boolean | `false` for `return` and `forward`. |
| `action` | string | Present only for `return` and `forward`. |

Whoever may approve the step that is waiting may also reject it, send it back or hand it on,
and nobody else: the check is the same for the four. A key that sends requests can do none.

**`return`: send it back with a note.** For every kind of run. The run ends as a rejection
does, `denied`, and carries `returned: true`; its `reason` is `Sent back by <name>: <note>`.
The entry that records the answer carries `returned: true`: `request_reviewed` for a request,
`human_decision` and `payment_blocked` for a purchase, `tool_call_reviewed` and
`tool_call_blocked` for a support call (whose `results[]` entry carries it too). Nothing is
executed. A request that was sent back is not history for `seen_before`: asking again after
fixing it is not a repeat.

**`forward`: someone else should decide.** For every kind of run. The step that is waiting
goes to the group `forward_to`; the run stays `awaiting_approval`.

- `forward_to` has to be an existing group other than the step's own.
- The step asks the new group for as many people as it asked the old one. Approvals already
  given for that step are discarded (the entry lists them); approvals of earlier steps stay,
  and later steps are untouched. No step is skipped.
- The new group needs that many members who can still approve: not counting anyone who
  approved an earlier step, nor anyone who handed this step on. **Whoever hands a step on
  cannot approve it** afterwards, even as a member of the new group; they may still reject it
  or send it back.
- A step is handed on at most 3 times per run; after that the answer is `409`.
- A run with no route (anyone, once) can be handed to a group too, as one step of one person.
- The time allowed for an answer starts again, and the request is announced again. It
  starts again as well each time a step of a route is approved and the next one begins.

Log entries: `approval_forwarded` (`from`, `to`, `by`, `note`, `discarded`), then
`approval_requested`. The run lists each hand-over under `forwards`.

**`approve` with `amount`: yes, to less.** Only for a request of a registered agent that
names an amount (`409` otherwise: this server carries out the other two kinds itself, with
the amount the rules were shown). `0 < amount <= ` the amount asked, in the request's
currency. It counts as an approval of the step. The lowest amount any approver of the run
gave is kept as `approved_amount`, so a later approver can lower it and never raise it;
`amount` stays what was asked. The final `reason` is
`Approved by a, b for <approved> <CUR> instead of <asked> <CUR>.`, `request_reviewed` carries
`approved_amount`, and each `approval_recorded` carries the `amount` its approver gave. An
amount equal to what was asked is a plain approval. The rules are not run again for the
smaller amount, and the agent has to read `approved_amount`: `completed` alone does not say
the yes was for less.

`202` means the answer was accepted and the run resumed. It does not mean the action ran: the
rules are evaluated again before execution. Read the run to see how it ended. A request of a
[registered agent](#registered-agents) is answered the same way, and is already `completed`,
`denied` or waiting for the next step of its route when the `202` comes back.

**Errors** `401`; `403` the approver already approved this request, is not in the group the
current step is for, handed this step on and is now approving it, or sent the request again
and is now approving the copy; `404` run not found; `409` the run is not awaiting approval,
the step was already forwarded 3 times, or this kind of run cannot be approved for less;
`422` validation, an `amount` above what was asked, or a `forward_to` that is no group, is
the step's own group, or has too few people left to approve.

```bash
curl -X POST $BASE/approvals/<run-id> -H "Content-Type: application/json" \
  -d '{"approved": true, "approver": "bia", "note": "Checked with the customer."}'
```

### `POST /runs/{run_id}/again`

Sends a request of a registered agent again as it was, as the same agent or as another one.
For a person signed in with a code, or a key with `decisions:write`; never the key of an
agent. Only for `kind: "request"`.

**Body** fields (an unknown field answers `422`):

| Field | Type | Required | Meaning |
| :-- | :-- | :-- | :-- |
| `agent` | string or null | no | The registered agent to send it as. Left out: the same one. |
| `note` | string, at most 500 characters | no | Why. Kept as `rerun_note` and in the log. |
| `approver` | string, 1 to 80 characters | no, default `"operator"` | Who asks, where sign-in is off. Ignored when a code or a key is sent, as for an approval. |

A new run is created with the same `action`, `summary`, `amount`, `currency`, `recipient`,
`message`, `fields` and `follows`, carrying `rerun_of`, `rerun_by` and `rerun_note`. `usage`
is not copied. It is judged like any request sent to `POST /requests`: base verdict, rules,
the hold while a rule is unreadable. Then, because it is a person who sends it and who picks
the agent, it is held to more:

1. **It never goes through alone.** An ALLOW becomes REVIEW, with the reason
   `Sent again by <who>: it waits for a person.` A DENY stays DENY.
2. **It never needs fewer people than the request it copies.** Its route is the route that
   request had when it was copied (a forwarded step included), each step with the larger
   number of people where the new judging names the same group, followed by any step of the
   newly judged route for a group the first did not name, or names fewer times. Nothing is
   dropped or shortened. A copy of a copy starts from the copy's route, and a copy a rule
   refused keeps the route on its `routing`, so a chain sheds nothing.
3. **Whoever sent it again never approves it.** An approval of the copy by the person or
   key in `rerun_by` answers `403`, at any step and whatever the route, also when they are
   in the group the step is for: one member of a group could otherwise bring back a request
   a colleague refused and let it through alone. A key counts as the person who created it,
   and the other way round. They may still reject the copy, send it back or hand a step on,
   and they are not counted among the people a group can supply for it. When that leaves a
   group with too few people for one of the copy's steps, the copy is still made, with the
   reason `The <group> group has too few people left to approve this; hand it to another
   group.` With sign-in off there are no identities and none of this is applied.
4. **A request that is still waiting is closed first, by who may answer it.** The caller has
   to be someone who may answer its current step (`403` otherwise; with sign-in off the
   `approver` of the body is held against the group, as for an approval). The request ends
   `denied` with `superseded_by` and the reason `Replaced by a new request (<id>).`; the
   approvals it had collected do not carry over. A request that had finished is left as it
   was, and still counts as history: sending a completed payment again is what a
   `seen_before` rule catches. The request that was closed this way is not sent again
   itself (`409`, naming its replacement): its copy is the request now.

At most 5 copies of one request.

**Response `201`** the new [run object](#run-object): `awaiting_approval`, or `denied` by a rule.

**Errors** `401`; `403` the key lacks `decisions:write`, or the caller may not answer the
step the request is waiting on; `404` run not found, or no agent registered under `agent`;
`409` the run is not a request of a registered agent, was already sent again 5 times, or
was replaced by a copy (`superseded_by`); `422` validation.

Log entries: on the request that was waiting, `request_superseded` (`superseded_by`, `by`,
`note`) and `run_finished`; then the copy's own, starting with `run_started`, which carries
`rerun_of`, `rerun_by` and `started_by`.

```bash
curl -X POST $BASE/runs/<run-id>/again -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your code>" -d '{"agent": "treasury", "note": "Wrong account"}'
```

### `GET /approvals/insights`

Help for the person approving. `suggestions` come from support agent runs only; `pending`
covers support agent runs and requests of registered agents.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `suggestions[]` | list | A policy change worth considering: `field` (`auto_refund_below`), `value`, `text`. Offered after at least three refunds were approved up to an amount nobody refused. |
| `pending` | object | Run id to `notes` (what stands out), `score` (higher is more serious) and `answer_due` (PayPal's deadline, when the record has one). |

A suggestion is never applied by the server. It becomes a rule only when someone saves it with
`PUT /toolkit/policy`.

```bash
curl $BASE/approvals/insights
```

---

## Audit of the history

### `GET /findings`

Runs the audit's tests on the log and returns what they found. Each test is arithmetic on
what the log holds; no model takes part. Requires an approver code, or a key with
`requests:read`, when sign-in is on.

```json
{
  "findings": [
    {
      "id": "repeats",
      "test": "repeats",
      "text": "3 of 31 payments repeated an earlier one: the same amount to the same recipient within 30 days.",
      "count": 3,
      "runs": ["run_3829d13bd463", "run_9d0270dd1807", "run_254c9e06dc34"],
      "of": 31,
      "rule": {
        "name": "Same amount to the same recipient within 30 days",
        "then": "review",
        "match": {"all": [{"field": "recipient.same_amount_30d", "op": "gte", "value": 1}]}
      },
      "backtest": {"matched": 3, "of": 31, "alone": 3, "approved": 0, "rejected": 0, "more_a_week": 3.0, "days": 12},
      "already": false
    }
  ],
  "tests": [{"id": "repeats", "name": "...", "asks": "...", "how": "...", "source": "...", "needs": "...", "not_for": "..."}],
  "history": {"requests": 31, "answers": 0}
}
```

| Field | Meaning |
| :-- | :-- |
| `id` | What was found: `repeats`, `under_limit:<limit>`, `split:<limit>`, `busy_day`, `far_amount:<action>`, `own_request`, `unread` or `one_person`. |
| `test` | Which of the six tests found it. `tests` describes each: what it asks, how it counts, where the method comes from, what it needs, and when not to trust it. |
| `count`, `runs` | How many requests it was counted from, and the ids of the latest 20 of them. |
| `rule` | A rule in the [rule language](rules.md) that answers the finding, or `null` when no rule can (the three findings about approvals). It is always a `review`. Nothing saves it: send it to [`PUT /routing`](#put-routing) with `observe` set, so it starts by watching. |
| `backtest` | The rule tried on every request of the history, each with only what came before it. `matched` requests of `of`; `alone` of those went through with nobody looking, which is the work the rule would add (`more_a_week` of them, over `days` of history); `approved` and `rejected` are what people answered about the others. |
| `already` | The rules hold one with the same condition. |

At most six findings are returned, the weightiest of each kind first. An empty list means no
test had enough to go on or nothing stood out. A person's answer is a judgement, not a label
of truth, so `backtest` says what a rule would have done, not whether it is right.
[`docs/eval-audit.md`](eval-audit.md) measures the tests on generated histories with
planted patterns.

## Audit log

### `GET /audit`

Returns log entries in order.

**Query parameters** (all optional):

| Name | Type | Default | Meaning |
| :-- | :-- | :-- | :-- |
| `after` | integer | `0` | Return entries with `seq` greater than this. |
| `run_id` | string | none | Only entries of this run. |

**Response `200`** list of entries:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `seq` | integer | Position in the log, starting at 1. |
| `run_id` | string or null | Run the entry belongs to. |
| `type` | string | See [Concepts: the audit log](concepts.md#the-audit-log). |
| `ts` | datetime | |
| `payload` | object | Depends on the type. |
| `prev_hash` | string | Hash of the entry before it. 64 zeros for the first entry. |
| `hash` | string | SHA-256 of `prev_hash` followed by the entry's content. |

There is no page size. The response holds every matching entry.

```bash
curl "$BASE/audit?after=0&run_id=<run-id>"
```

### `GET /audit/verify`

Recomputes the hash chain of the whole log and holds it against the signed head.

**Response `200`** fields:

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `valid` | boolean | Every entry matches its hash, links to the one before, follows it in `seq` with no gap, and the head fits the log. |
| `broken_at_seq` | integer or null | `seq` of the first entry that does not. When every entry does but the head disagrees: the first missing `seq` if entries were cut from the end, the last `seq` otherwise. |
| `head` | object or null | `count` (entries in the log), `last_hash` (hash of the last entry, 64 zeros for an empty log), `since` (entries the log already had when it got its first head) and `signature` (Ed25519, base64, over all three). See [Security: the audit log](security.md#the-audit-log). |
| `head_valid` | boolean | The head's signature verifies and its `count` and `last_hash` are those of the log as it is now. |
| `unsigned_before` | integer | How many entries, from the first, were in the log before it had a signed head. `0` for a log that was signed from its first entry. Above zero, those entries were never covered by a signature: either the database predates the head, or the head was removed and the server restarted. |
| `public_key` | string | The server's Ed25519 public key, base64 of the 32 raw bytes. |

```bash
curl $BASE/audit/verify
```

### `GET /audit/stream`

The log as server-sent events. The stream first sends every entry after `after`, then new
entries as they are written. The server looks for new entries every 0.3 seconds.

**Query parameters** (all optional):

| Name | Type | Default | Meaning |
| :-- | :-- | :-- | :-- |
| `after` | integer | `0` | Start after this `seq`. |

**Response `200`** `text/event-stream`. Each event has `id` set to the entry's `seq` and `data`
set to the entry as JSON.

**Errors** `401` when sign-in is on and the `Authorization` header carries no valid code or key.

```bash
curl -N "$BASE/audit/stream?after=0"
```
