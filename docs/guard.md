# MandatePay Guard for the PayPal Agent Toolkit

`backend/mandatepay_guard/` puts policy, human approval, idempotency and an audit trail in front
of the official [PayPal Agent Toolkit](https://github.com/paypal/agent-toolkit), without forking
it or changing how an agent uses it.

## Why

Read from the toolkit's source (Python 1.11.0) and its issue tracker on 2026-10-06:

| Gap in the toolkit | Evidence | What the guard does |
| :-- | :-- | :-- |
| The only control is switching tools on or off | `shared/configuration.py`; issues #82, #95 | Classifies all 42 tools by what they can do (read, draft, customer-facing, money in, money out, destructive) and decides per call |
| No human approval before money moves | The README example passes `pay_order` straight to the model; issue #95 | Calls outside policy wait for an approver; with none configured they do not run |
| The model supplies the facts | `accept_dispute_claim` takes an id and a note | Reads the dispute, order or invoice back from PayPal and decides on that amount |
| No idempotency: a retry creates a second order | No `PayPal-Request-Id` anywhere; issue #98 | Same call in one session returns the first result; sends `PayPal-Request-Id` |
| No record of what the agent did | Debug logging only; issue #82 | Emits one audit event per decision, review, execution, replay and failure |
| Provider errors surface as exceptions or bare strings | `shared/paypal_client.py` | Returns a structured result the model can explain, and does not cache it |

Not covered: the toolkit's dependency pins, missing timeouts on HTTP calls, the remote MCP
server, payouts (not a toolkit tool).

## Use

```python
from paypal_agent_toolkit.langchain.toolkit import PayPalToolkit
from mandatepay_guard import Approval, GuardPolicy, protect

toolkit = PayPalToolkit(client_id, secret, configuration)

protect(
    toolkit.get_paypal_api(),
    policy=GuardPolicy(max_amount=500, auto_refund_below=20,
                       allowed_recipient_domains={"client.com"}),
    approver=lambda call: Approval(approved=ask_a_person(call), approver="ana"),
    audit=lambda event, payload: log.info("%s %s", event, payload),
)

tools = toolkit.get_tools()   # unchanged; every adapter goes through PayPalAPI.run
```

Every adapter the toolkit ships (LangChain, OpenAI Agents, CrewAI, Bedrock) calls
`PayPalAPI.run(method, params)`, so guarding that method covers all of them.

## Verified

- `backend/tests/test_guard.py`: 16 tests, including one that fails when the toolkit adds a tool
  this package has not classified.
- `uv run python scripts/guard_sandbox_check.py` against the PayPal Sandbox: an order created
  through the real toolkit with the guard in front, an identical second call returning the same
  order id, the amount for `pay_order` read back from PayPal, and PayPal's own refusal to
  capture an order the payer has not approved reported as a structured failure.

## Not done yet

- The guard is a library; the console does not show guarded tool calls yet.
- An approver that pauses a LangGraph run with `interrupt()`.
- Only orders were exercised against the Sandbox; disputes and invoices are covered by tests
  with a fake API.
