# MandatePay Guard for the PayPal Agent Toolkit

`backend/mandatepay_guard/` puts policy, human approval, idempotency and an audit trail in front
of the official [PayPal Agent Toolkit](https://github.com/paypal/agent-toolkit), without forking
it or changing how an agent uses it.

## Why

Read from the toolkit's source (Python 1.11.0) and its issue tracker on 2026-10-06:

| Gap in the toolkit | Evidence | What the guard does |
| :-- | :-- | :-- |
| The only control is switching tools on or off | `shared/configuration.py`; issues #82, #95 | Classifies all 42 tools by what they can do (read, draft, ledger, customer-facing, money in, money out, destructive) and decides per call |
| No human approval before money moves | The README example passes `pay_order` straight to the model; issue #95 | Calls outside policy wait for an approver; with none configured they do not run |
| The model supplies the facts | `accept_dispute_claim` takes an id and a note | Reads the dispute, order, invoice, series or subscription back from PayPal and decides on that |
| No idempotency: a retry creates a second order | No `PayPal-Request-Id` anywhere; issue #98 | Claims each call before it runs, returns the first result on a repeat, sends `PayPal-Request-Id` |
| No record of what the agent did | Debug logging only; issue #82 | One audit event per read, decision, review, execution, replay and failure |
| Errors surface as exceptions or bare strings | `shared/paypal_client.py` | Structured result; only a 4xx counts as "did not happen", anything else is reported as unknown |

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

When the answer comes later (an inbox, a paused LangGraph run), use the two halves:

```python
call = guard.check(tool, params)          # no side effects; safe before interrupt()
answer = interrupt(call.model_dump(mode="json"))
guard.execute(call, Approval(approved=answer["approved"], approver=answer["approver"],
                             call_id=call.id, facts_id=call.facts_id))
```

`execute` evaluates the call again. An approval only holds for the call id and the facts
fingerprint the person was shown, so an invoice edited while they were deciding is not sent.

### Where a value came from

Tell the guard what the agent read, and it traces each recipient of a call to one of three
places: the object PayPal holds, that text, or neither.

```python
with guard.reading(customer_message):          # or guard.check(tool, params, untrusted=[...])
    agent.invoke(customer_message)
```

Once untrusted text was read, any recipient that is not on the PayPal record waits for a person,
even when the tool's risk class is allowed and no domain list is set. One the guard finds in the
text itself can be refused outright with `GuardPolicy(untrusted_recipients="deny")`. `call.facts.origins` carries the label
(`account`, `untrusted_text`, `agent`) and the console shows it next to each address.

For calls to survive a restart, pass `scope=<stable run id>` and
`state=SqliteState(path)` to `Guard` or `protect`.

## How it was checked

- `backend/tests/test_guard.py`: 62 test cases. One fails when the toolkit adds a tool this
  package has not classified.
- Two rounds of adversarial review by a reviewer with no context beyond the code and a written
  contract. Round one reported 14 problems, round two 12 more; each one fixed has a test that
  failed before the fix.
- `uv run python scripts/guard_sandbox_check.py` against the PayPal Sandbox: an order created
  through the real toolkit with the guard in front, an identical second call returning the same
  order id, the amount for `pay_order` read back from PayPal, and PayPal's refusal to capture an
  order the payer has not approved reported as a failure.

## In the console

`backend/app/toolkit/` runs a merchant-side agent as a LangGraph workflow:
`agent -> guard_check -> (human_approval) -> execute -> ... -> finish`. `guard.check` sits
before the pause and `guard.execute` after it, the run id is the guard's scope and its state is
in SQLite, so a pending approval survives a restart without repeating earlier calls. Start one
from "New task", "Merchant support agent". Order tools use the real Sandbox when PayPal
credentials are set; disputes and invoices are simulated and labelled as such.

## Known limits

- Only orders were exercised against the Sandbox. Disputes, invoices, series and subscriptions
  are covered by tests with a fake API, including the response shapes, which are assumptions.
- Whether PayPal honours `PayPal-Request-Id` on invoicing and dispute endpoints was not verified;
  a lost connection on those is reported as unknown and may run twice if retried.
- The toolkit's HTTP calls have no timeout, and its dependency pins are untouched.
- Two calls that differ only in a field the toolkit ignores count as different calls.
- With `max_amount=None`, amounts in other currencies are not sent to a person either.
- Invoice totals ignore discounts (overstates only).
- The remote MCP server and payouts (not a toolkit tool) are not covered.
- A third review round has not been run; the origin tracing below was added after round two.
- A recipient is judged exactly as written. One that is not a plain ASCII address (wrapped in
  brackets, internationalised, carrying invisible characters) is denied when a domain list is
  set and waits for a person otherwise, so a legitimate internationalised address needs a person.
- Origin tracing covers recipients only. Finding an address in the text is a literal match
  (address or domain, ignoring case, spacing, invisible characters and look-alike forms), so an
  address a model rebuilds from a description is labelled `agent`: it still waits for a person,
  but `untrusted_recipients="deny"` does not refuse it.
