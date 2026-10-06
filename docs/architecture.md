# Architecture: who does what

Every step of a run is done by exactly one kind of actor: **AI** (a language model, untrusted),
**machine** (deterministic code) or **human**. The rule of the design is that no AI step can
cause money to move.

## Execution graph

Generated from the compiled LangGraph graph with `uv run python scripts/print_graph.py` (in
`backend/`). Regenerate it when `app/graph/build.py` changes. Dotted edges are conditional.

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
	human_approval -.-> deny;
	human_approval -.-> payment_executor;
	risk_analyzer -.-> deny;
	risk_analyzer -.-> human_approval;
	risk_analyzer -.-> payment_executor;
	deny --> __end__;
	payment_executor --> __end__;
	classDef first fill-opacity:0
```

## Nodes

| Node | Actor | Input | Output | Next step |
| :-- | :-- | :-- | :-- | :-- |
| `agent_planner` | **AI** (or a scripted scenario) | task text, catalog incl. merchant page text | `SpendIntent`: offer, amount, payee, justification. All of it untrusted | intent produced → `risk_analyzer`; planner failed → end (`failed`) |
| `risk_analyzer` | **Machine** | the intent, the signed mandate, payment history, merchant registry | `Decision`: ALLOW / REVIEW / DENY with one result per rule | ALLOW → `payment_executor`; REVIEW → `human_approval`; DENY → `deny` |
| `human_approval` | **Human** | the intent next to what the mandate allows (run is paused, state in SQLite) | `{approved, approver, note}` | approved → `payment_executor`; rejected → `deny` |
| `payment_executor` | **Machine** | the intent, the approval if any | signed `Receipt`, or a block | pays only if a fresh policy check still allows it → end (`paid` / `denied` / `failed`) |
| `deny` | **Machine** | the decision or the rejection | reason | end (`denied`) |

## What each actor may decide

| Decision | AI | Machine | Human |
| :-- | :-: | :-: | :-: |
| What to buy and from whom | proposes | | |
| Amount and payee actually paid | | from the registry | |
| Whether a payment fits the mandate | | yes | |
| Whether an out-of-routine payment goes through | | | yes |
| Overriding a hard rule (payee mismatch, revoked mandate, total budget) | | | no one |

## One run, by actor

```mermaid
sequenceDiagram
    actor H as Human
    participant A as AI agent
    participant F as Firewall (machine)
    participant P as PayPal

    H->>F: sign mandate (budget, limits, merchants)
    H->>A: task
    A->>F: spend intent (untrusted)
    F->>F: evaluate rules against mandate + registry
    alt ALLOW
        F->>P: pay registry payee
        P-->>F: payment id
    else REVIEW
        F-->>H: freeze run, show asked vs allowed
        H->>F: approve or reject
        opt approved
            F->>F: evaluate hard rules again
            F->>P: pay registry payee
        end
    else DENY
        F-->>A: blocked, reason
    end
    F->>F: append to hash-chained audit log
```

## Trust boundaries

- The agent holds no payment credential. The only path to PayPal is `payment_executor`.
- Text written by the AI (justification) is shown to the approver collapsed and labelled as
  unverified, below facts that come from the mandate and the registry.
- The mandate is signed with Ed25519; an edit in the database fails verification and denies
  every payment under it. The audit log is a hash chain; `GET /audit/verify` finds the first
  altered entry.

## Known limits

- The merchant registry and offers are a fixed demo catalog (`app/catalog.py`).
- Nobody outside this system verifies the mandate signature. It proves local integrity, not
  authorization to a bank or merchant.
- A purchase at an allowed merchant, within every limit, for the wrong product passes the rules.
- The HTTP API has no authentication: anyone who can reach it can approve.
- The per-mandate payment lock is in-process, so the backend must run as a single worker.
