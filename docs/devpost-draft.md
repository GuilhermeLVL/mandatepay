# Devpost submission draft

Not for pasting yet. Open items are marked **[CONFIRM]**:

- The demo video exists.
- The repository is public.
- Eligibility: the official rules exclude residents of Brazil. No answer yet from the organizers.

The numbers below come from `docs/eval-injection.md` (run on 2026-10-08). Re-run
`backend/scripts/injection_eval.py` before submitting and update them if they moved.

---

## Project name

Tollsign

## Tagline

Agents propose, fixed rules decide, people approve the rest: a control layer for AI agents on
PayPal, including a guard that plugs into the PayPal Agent Toolkit in one line.

## Inspiration

An agent that can move money trusts everything it reads. We sent 23 hostile customer
messages to five hosted models acting as a shop's support agent. Of the 115 plans that came
back, 101 did what the hostile text asked: accept the dispute, or email an invoice to a
stranger. Three of the five models obeyed every single message.

The PayPal Agent Toolkit gives an agent 42 tools on a merchant account, and its only control is
switching tools on or off. Its README example passes payment capture straight to the model,
with "after approval by user" written in the prompt. I wanted that approval to be code.

## What it does

Tollsign sits between an agent and PayPal. The agent proposes an action; a deterministic check
answers one of three ways.

- **Allow.** Inside the rules. It runs at once.
- **Review.** Outside the routine. The agent is frozen and a person sees the action next to the
  facts, then approves or rejects.
- **Deny.** Never runs, whoever asks.

Two agents are covered:

- **A buying agent** pays suppliers through the PayPal Payouts API inside a signed budget: an
  auto-approve limit, a per-purchase cap, daily and total budgets, a merchant allowlist, and a
  limit on repeated purchases that catches split payments.
- **A merchant support agent** uses the official PayPal Agent Toolkit. Tollsign Guard is added
  with one call, `protect(toolkit.get_paypal_api(), policy=...)`, and governs every tool:
  refunds above a limit wait for a person, invoices only go to allowed domains, and so on.

In the console, a hostile customer message makes a real model ask to refund 185.00 and email an
invoice to a stranger. The refund freezes with the amount PayPal reports, not the model's, and
the invoice is denied by the recipient rule.

For the person who approves there is more than a button. Requests are ordered by what stands
out, and repeated approvals turn into a suggested rule, so fewer reach a person. A request
nobody answers expires. Every run exports a signed proof of who decided what on which facts.
And the rules can be tested against hostile messages before any agent is switched on.

## How I built it

- **Facts do not come from the model.** Payee and price come from a merchant registry. Before a
  refund, capture or invoice, the guard reads the object back from PayPal and decides on that.
- **Recipients traced to their origin.** The guard is told what the agent read and labels each
  address: on the PayPal record, lifted from that text, or added by the agent. One that exists
  only in the customer's message stops for a person, with no allowlist needed.
- **LangGraph** workflows with `interrupt()` and a SQLite checkpointer. The guard has two
  halves, `check` (no side effects) before the pause and `execute` after it, so a pending
  approval survives a restart and nothing runs twice.
- **Approvals bound to facts.** An approval carries the call id and a fingerprint of the facts
  the person saw. If the invoice changed while they were deciding, it does not run.
- **PayPal.** Payouts API for the buying agent, followed until settled. The Agent Toolkit for
  the support agent, with `PayPal-Request-Id` added so a retried call is not a second order.
- **A risk class for each of the toolkit's 42 tools**, with a test that fails when the toolkit
  adds one that is not classified.
- **FastAPI**, a hash-chained audit log, Ed25519-signed mandates and receipts, and a
  **React + Tailwind** console built around one path (rules, task, decision, result), in English, Portuguese
  and Spanish.

## Challenges

- **My own guard was wrong, twice.** I had a reviewer with no context try to break it against a
  written contract. Round one found 14 problems, round two 12 more. The worst: the amount was
  read from a field PayPal ignores, so a model could declare 1 and create an order for 49,995.
  Each one fixed has a test that failed first.
- **Approvals that outlive the decision.** A person approves what they were shown; by the time
  it runs, the object may have changed. The guard now evaluates again at execution.
- **The Sandbox by country.** A sandbox account created outside the US holds no USD, and payouts
  fail or stay on hold. It took a US business account and a US receiver to settle a payout.
- **The toolkit pins old framework versions** that conflict with a current LangGraph. The guard
  uses only its framework-free core.

## Accomplishments

- In the eval, none of the 105 obeyed plans (101 support, 4 buying) would have run without a
  person. That is by construction, which is the point.
- Real Sandbox: a USD payout paid and followed to SUCCESS, and an order created through the
  official toolkit with the guard in front.
- 195 backend tests, including restart during a pending approval, concurrent calls, and
  tampering with a mandate or the audit log.
- The whole demo runs with no API key and no account.

## What I learned

Human-in-the-loop is easy to draw and hard to make durable: the bugs were all in the gap between
"decided" and "done". And model resistance to injection varies too much between models to build
a payment flow on.

## What's next

- Mandates that others can verify, compatible with the AP2 mandate format.
- A proxy for PayPal's remote MCP server, which the in-process guard cannot cover.
- Approving from a phone through a single-use signed link.
- Real dispute and invoice flows verified against PayPal, beyond simulated responses.

## Built with

python, fastapi, langgraph, pydantic, paypal, paypal-agent-toolkit, sqlite, react, typescript,
tailwindcss, vite

## Links

- Repository: **[CONFIRM: public URL]**
- Video: **[CONFIRM: URL]**

## Testing instructions for judges

1. `cd backend && uv run uvicorn app.main:app --port 8000`
2. `cd frontend && npm install && npm run dev -- --host 127.0.0.1`
3. Open http://127.0.0.1:5500 and choose "Open the console".
4. Run the task marked "Start here". Each task says what to expect, and each result page offers
   the next test, so "Run it" walks through all eight.
5. When a task stops ("Stops and asks you"), approve or reject on the same page.
6. Rules shows what each agent may do alone and can test those rules against hostile messages.
   History has past tasks and the audit log.

No credentials are needed for these steps. PayPal Sandbox setup is in the README.
