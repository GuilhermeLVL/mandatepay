# Concepts

## What MandatePay is

MandatePay sits between an AI agent and a PayPal account. The agent proposes an action. Fixed
rules answer **ALLOW**, **REVIEW** or **DENY**. A person decides every REVIEW. Only then does
anything reach PayPal.

No language model takes part in the decision. The rules are ordinary code that reads numbers,
identifiers and records. Text the agent read, such as a customer message or a merchant page,
cannot change what the rules answer.

## The path of a request

```mermaid
sequenceDiagram
    actor Person
    participant Agent as Agent (model or script, untrusted)
    participant Rules as Rules (deterministic code)
    participant PayPal
    participant Log as Audit log

    Agent->>Rules: proposes a payment or a PayPal tool call
    Rules->>PayPal: reads the record the call acts on (support agent)
    PayPal-->>Rules: dispute, order or invoice as PayPal holds it
    Rules->>Log: decision with its reasons
    alt ALLOW
        Rules->>PayPal: execute
        PayPal-->>Rules: result
    else REVIEW
        Rules-->>Person: run pauses, facts and reasons are shown
        Person->>Rules: approve or reject
        Rules->>Log: who answered and what
        opt approved
            Rules->>Rules: evaluate again on current facts
            Rules->>PayPal: execute
            PayPal-->>Rules: result
        end
    else DENY
        Rules-->>Agent: not performed, with the reason
    end
    Rules->>Log: execution, block or failure
```

Step by step:

1. **The agent proposes.** A buying agent proposes a `SpendIntent`: merchant, offer, amount,
   payee and a justification. A support agent proposes a list of PayPal tool calls. Both come
   from a model, a script or a hand-built case, and both are treated as untrusted.
2. **Fixed rules answer.** The rules compare the proposal with facts the agent did not supply:
   the signed budget, the merchant registry, the payment history, and the record PayPal holds.
   A conditional rule can also read fields the caller sent with the request; those are the
   caller's word, and no protection rests on them.
3. **A person decides a REVIEW.** The run pauses. The pause is stored on disk, so it survives a
   restart. A request nobody answers within `APPROVAL_TTL_HOURS` (24 by default) is refused.
4. **The check runs again before execution.** An approval covers what the person was shown. If
   the facts changed in between, or the budget was spent or revoked, the action does not run.
5. **PayPal executes**, or the simulated gateway does when no PayPal account is connected.
6. **Every step is logged.** Each decision, answer and execution is an entry in the audit log.

### Verdicts

| Verdict | Meaning | What happens |
| :-- | :-- | :-- |
| `ALLOW` | Inside the rules. | Runs with no person. |
| `REVIEW` | Outside what the rules let through alone. | The run pauses until a person, or the people of a route, answer. |
| `DENY` | Never allowed. | Does not run. No person can approve it. |

### Run statuses

| Status | Meaning |
| :-- | :-- |
| `running` | The agent is planning or a step is being checked. |
| `awaiting_approval` | Paused on a REVIEW. |
| `paid` | Buying agent: the payment was made and a receipt was signed. |
| `completed` | Support agent: every call ran. Registered agent: the request may go ahead. |
| `denied` | Blocked by the rules or rejected by a person. |
| `failed` | The agent could not plan, or the provider did not complete a call. |

Between an answer and the end of the run, a run briefly shows the status `resuming`.

## The two agents

### Buying agent

The buying agent pays suppliers. Its limit is a **mandate**: a budget a person creates, with a
cap per transaction, a daily budget, a total budget, a threshold below which it pays without
asking, a list of allowed merchants and an expiry date. The server signs each mandate with
Ed25519. A mandate that was edited in the database fails verification, and every payment under
it is denied.

What the rules use:

- The **payee** always comes from the merchant registry (`backend/app/catalog.py`). If the agent
  names a different payee, the request is denied.
- The **amount** is the one the agent asks for. The rules compare it with the listed price of
  the offer; an amount that differs from it, above or below, by more than the mandate's
  tolerance (none by default) stops for a person, and so does a purchase with no listed price.
- **Spend so far** comes from the payments table, not from the agent.

An allowed payment goes through the payment gateway: PayPal Payouts when PayPal is connected,
a simulated gateway otherwise. The merchant registry and the offers are a fixed demo catalog.

### Agents you register

The buying agent and the support agent are built in. Any other agent, one that pays supplier
invoices or issues credits in a system of yours, can be registered by its owner with an id, a
name and the amount up to which it may act alone (`PUT /agents/{agent_id}`).

Such an agent runs elsewhere and asks before it acts: it sends `POST /requests` with what it
is about to do (a class of action, a one-line summary, an amount, a recipient, the outside
text it read, custom fields) and gets back a run that says `completed`, `awaiting_approval`
or `denied`. MandatePay judges and records the request. It executes nothing and calls no
payment account for it; the agent's own system acts once the answer is `completed`.

Because everything in such a request is the agent's own word, the answer is ALLOW only inside
the limit its owner set, an `allow` rule never applies to it, and a person who approves sees
it labelled as unchecked. `deny` and `review` rules, routes, groups, the dossier, evidence and
the log work as for the other two. See [API: registered agents](api.md#registered-agents).

Around that one question and its answer there is a little more:

- **Before:** the request can say what getting to it cost the agent (`usage`) and which
  earlier run it comes after (`follows`), such as the order a payment settles.
- **After:** the agent reports what it did with the yes (`POST /requests/{run_id}/outcome`).
  The decision stays `completed`; an outcome with `executed: false` is the failure a person
  sees.
- **Again:** a person can send a request again as it was, as the same agent or another
  (`POST /runs/{run_id}/again`). The copy always waits for a person, for at least the people
  the first one needed.

All of it is the agent's word, recorded and shown, never checked.

### What a person can answer

Yes and no are two of four answers ([API](api.md#post-approvalsrun_id)):

| Answer | What happens |
| :-- | :-- |
| Approve | The step is filled; the run goes on to the next step, or ahead. For a registered agent's request the yes can be for a smaller amount (`approved_amount`). |
| Reject | The run ends `denied`. |
| Send back | The run ends `denied` with `returned: true` and a note: fix this and ask again. |
| Forward | The step goes to another group, which has to give as many approvals. The run keeps waiting. |

Only someone who may approve the step that is waiting can give any of them.

### Support agent

The support agent works on a shop's PayPal account by calling tools of the
[PayPal Agent Toolkit](https://github.com/paypal/agent-toolkit): read a dispute, accept a claim,
send an invoice, create an order. Every call goes through the **guard**
(`backend/mandatepay_guard`), which:

- classifies each tool by what it can do: `read`, `draft`, `ledger`, `customer_facing`,
  `money_in`, `money_out`, `destructive`. A tool the guard does not know is treated as
  `money_out`;
- reads the dispute, order, invoice, recurring series or subscription back from PayPal before a
  call that acts on one, and decides on that copy rather than on the agent's arguments;
- traces each email recipient to one of three origins: the PayPal record (`account`), text the
  agent read (`untrusted_text`), or neither (`agent`);
- binds an approval to the call id and to a fingerprint of the facts the person saw;
- claims each call before it runs, so a retry returns the first result instead of acting twice.

On top of the guard's answer, **conditional rules** can send a request to a group of people,
ask for several approvals, refuse it, or let it through as an exception. See [Rules](rules.md).

In the running application, disputes and invoices are simulated data. Order tools go to the
PayPal Sandbox when PayPal is connected.

The guard is also a library. You can put it in front of your own toolkit instance:

```python
from paypal_agent_toolkit.langchain.toolkit import PayPalToolkit
from mandatepay_guard import Approval, GuardPolicy, protect

toolkit = PayPalToolkit(client_id, secret, configuration)
protect(
    toolkit.get_paypal_api(),
    policy=GuardPolicy(max_amount=500, auto_refund_below=20,
                       allowed_recipient_domains={"client.com"}),
    approver=lambda call: Approval(approved=ask_a_person(call), approver="ana"),
)
tools = toolkit.get_tools()
```

`protect` replaces the `run` method of the toolkit's `PayPalAPI` object. With no `approver`,
the default refuses everything that needs a person.

## The audit log

Every state change is appended to one log in SQLite. Each entry stores the hash of the entry
before it and its own hash, which is the SHA-256 of the previous hash followed by the entry's
content. Changing an entry, or removing one that has entries after it, breaks the hash of that
entry or of the next one. The server also keeps a **head**: the number of entries and the last
hash, signed with its key and updated with every entry, so that a log whose hashes were all
recomputed, or that lost entries from the end, no longer fits it.

`GET /audit/verify` recomputes the chain, holds it against the head and reports the first
broken entry.
[Security](security.md#verify-it-yourself) shows how to check it yourself.

Entry types you will see:

| Type | Written when |
| :-- | :-- |
| `mandate_created`, `mandate_revoked` | A budget is signed or revoked. |
| `guard_policy_changed`, `routing_changed` | The support agent policy, or customers, groups and rules, are saved. |
| `run_started`, `run_finished`, `run_failed` | A run starts, ends, or crashes. |
| `run_recovered` | At startup: a run whose answer had been claimed when the server stopped waits again. |
| `agent_planning`, `spend_intent`, `risk_decision` | Buying agent: planning, the proposal, the rules' answer. |
| `agent_plan` | Support agent: the list of tool calls it wants to make. |
| `tool_call_read`, `tool_call_decided`, `tool_call_reviewed`, `tool_call_executed`, `tool_call_blocked`, `tool_call_replayed`, `tool_call_failed`, `tool_call_unknown` | Support agent: one per read, decision, answer, execution, block, repeat, refusal by PayPal, and call whose outcome is not known. |
| `rule_applied`, `rule_observed` | A conditional rule changed the outcome, or would have: in observe-only mode, or because the rule itself only observes. |
| `rule_blocked` | An `allow` rule matched but a protection stopped it. The entry names the rule and the reasons. |
| `audit_head_started` | A log that had entries and no signed head got its first head. The entry records the length and last hash it found; those entries are reported as `unsigned_before` from then on. |
| `approval_requested`, `approval_recorded`, `approval_expired`, `human_decision` | A run pauses, one step of a route is answered, a request times out, a person answers a payment. |
| `payment_executed`, `payment_blocked`, `payment_failed`, `payment_status` | Buying agent: paid, blocked, provider error, later status from the provider. |
| `notification_sent`, `notification_failed` | A notice was posted to `NOTIFY_WEBHOOK_URL`. |
| `demo_reset` | The demonstration was started over. The entry records the length and last hash of the log it replaced. |

## Receipts and evidence

- **Receipt.** Each payment of the buying agent produces a receipt: intent, run, mandate,
  merchant, payee, amount, provider payment id and status, and who authorised it (`policy`, or
  `human:<names>`). The server signs it with Ed25519. When the provider reports a new status,
  the receipt is updated and signed again.
- **Evidence packet.** `GET /runs/{run_id}/evidence` returns one file for a run: the run, a
  summary of each answer a person gave next to the facts they were shown, and the log entries
  of the run. The packet carries a digest, a signature over the digest and the public key.
  `POST /evidence/verify` tells whether a copy was edited and whether this server signed it.
  In the console this is the **Download proof** button.
- **Dossier.** `GET /runs/{run_id}/dossier` gives the person deciding counts from earlier
  decisions on the same action and the same customer, merchant or recipient, and fixed-pattern
  signals found in the text the agent read. It informs the decision. It decides nothing.

An evidence packet proves what this server recorded and that the copy was not edited. It does
not prove that the server recorded the truth. See [Security](security.md#known-limits).
