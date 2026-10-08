---
name: guard-an-agent
description: Put an agent the user wrote behind Tollsign, so it asks before it moves money or does anything else that matters. Use when the user wants their own agent (any framework, any model, hosted or local) to be held to rules and to a person's approval, or asks how to connect an agent to Tollsign.
---

# Put an agent behind Tollsign

The agent keeps doing its own work. What changes: before anything that matters it asks
Tollsign, it acts only on a yes, and it says what it did. Tollsign judges and records; it
executes nothing for a registered agent.

Use the `tollsign` MCP tools. If they fail with "Tollsign is not answering", the backend is
not running: say so and stop (see `docs/quickstart.md`).

## Steps

1. **Find the place.** Read the user's agent and list every point where it acts on the
   outside world: a payment, a refund, an email to a customer, a deletion, a change to a
   record. Show the list and agree on which ones must ask first.
2. **Register the agent.** `list_agents`, then `save_agent` with an id (lowercase letters,
   digits, underscores) and a name a person would recognise. Leave `alone_below` out unless
   the user names an amount: without it, every request with money waits for a person.
3. **Get the code.** `agent_guide` with that id returns the call to make, the answers to
   expect and a Python example. Adapt it to the user's language and framework; the contract
   is three HTTP calls, so no library is needed.
4. **Wire it in.** One function that asks and waits, called at each point from step 1:
   - `summary`: what the person who decides will read. Write it for them, not for a log.
   - `action`: the class of the act (`money_out` for a refund or payout, `customer_facing`
     for anything a customer receives, `destructive` for what cannot be undone).
   - `message`: text from outside that led to this request (a customer's email, a ticket).
     Tollsign looks at it for signs of manipulation. Pass it as it came.
   - Act only on `completed`. Use `approved_amount` when it is set: the yes is for that much.
   - On `denied`, do not retry the same request. `returned` means a person wants something
     fixed first; the note is in `reason`.
   - Afterwards, report the outcome, failures included.
5. **Try it before it runs.** `preview_request` with two or three realistic requests, one of
   them over the limit. Show the verdicts. Nothing is recorded.
6. **Hand over the key.** You cannot create keys. Tell the user: in the console, the menu at
   the top right, Connections, Keys; scopes `requests:write` and `requests:read`, tied to
   this agent. The agent reads it from `TOLLSIGN_KEY`. Never write a key into a file.

## Rules of the road

- Never look for a way to approve a request. Only a person does that, in the console.
- A model that plans the agent's steps can run anywhere, including locally. Tollsign does
  not care which model asked: the rules are fixed and no model takes part in a decision.
- For an agent that calls PayPal through the PayPal Agent Toolkit in Python, there is a
  shorter way: `tollsign_guard.protect()` wraps the toolkit itself. See `docs/guard.md`.
