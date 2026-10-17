# Rules reference

This page describes the rules as the code implements them. There are three sets:

| Set | Applies to | Where it lives | How you change it |
| :-- | :-- | :-- | :-- |
| [Support agent policy](#support-agent-policy) | Every PayPal tool call of the support agent | `backend/tollsign_guard/policy.py` | `PUT /toolkit/policy` |
| [Conditional rules](#conditional-rules) | Support agent calls, and payments of the buying agent | `backend/app/routing.py` | `PUT /routing` |
| [Mandate limits](#mandate-limits) | Payments of the buying agent | `backend/app/policy/engine.py` | `POST /mandates` (a new signed budget) |

No model is consulted by any of them.

## Support agent policy

The policy is a `GuardPolicy`. `GET /toolkit` returns the one in force under `policy`.

| Field | Type | Default | Meaning |
| :-- | :-- | :-- | :-- |
| `allow` | set of risk classes | `["read", "draft"]` | Classes that run without a person. Every other class waits for one. `money_out` is not governed by this field; see `auto_refund_below`. |
| `deny_tools` | set of tool names | empty | Tools that never run, whatever the agent or a person says. Applies to read tools too. |
| `currency` | string | `"USD"` | Currency of the amount limits. An amount in another currency waits for a person. |
| `max_amount` | decimal or null | `500` | Orders, invoices and other non-refund calls above this amount wait for a person, even if their class is allowed. `null` switches the amount check off, including the currency check. |
| `auto_refund_below` | decimal | `0` | Dispute claims up to this amount are accepted without a person. `0` means always ask. |
| `allowed_recipient_domains` | set of domains or null | `null` | When set, a call may only reach email addresses in these domains. Anything else is denied. |
| `untrusted_recipients` | `"review"` or `"deny"` | `"review"` | What to do with a recipient found only in text the agent read and not on the PayPal record. |
| `hourly_limit_per_tool` | integer | `20` | Once one tool has made this many state-changing calls in an hour, further calls wait for a person. |

The running application starts with these values instead of the library defaults:
`max_amount` 500, `auto_refund_below` 20, `allowed_recipient_domains` `["client.com"]`. A policy
saved through `PUT /toolkit/policy` is kept in `data/guard_policy.json` and applies to runs
started afterwards.

### Risk classes

Each toolkit tool has one class. `GET /toolkit` returns the full table under `risk`.

| Class | Meaning | Examples |
| :-- | :-- | :-- |
| `read` | Looks something up. | `get_dispute`, `list_invoices`, `get_order_details` |
| `draft` | Creates merchant-side records nobody else sees yet. | `create_invoice`, `create_product` |
| `ledger` | Changes what a customer owes or is recorded as having paid. | `record_payment_for_invoice` |
| `customer_facing` | A customer gets an email, a bill or a charge request. | `send_invoice`, `create_order`, `update_invoicing` |
| `money_in` | Captures a payment. | `pay_order` |
| `money_out` | Gives money back. | `accept_dispute_claim` |
| `destructive` | Cancels or deletes something that was live. | `cancel_subscription`, `delete_invoice` |

A tool that is not in the table is treated as `money_out`.

### Facts a decision is made on

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `amount` | decimal or null | Amount the call involves. Read from PayPal for calls on an existing object; computed from the arguments for `create_order`, `create_invoice` and `create_recurring_series`. |
| `currency` | string or null | Currency of that amount. |
| `recipients` | list of strings | Every email address the call could reach: those on the PayPal record plus any the call adds. |
| `origins` | map of address to origin | `account` (on the PayPal record), `untrusted_text` (only in text the agent read), `agent` (neither). |
| `read_untrusted` | boolean | The agent had read untrusted text when it asked for this. |
| `verified` | boolean | The facts were read back from PayPal. |
| `detail` | object | Extra fields from the record: status, dispute reason, buyer, tracking, answer deadline. |

A fingerprint of these facts (`facts_id`) is what an approval is bound to.

### Order of evaluation for one call

1. If the tool is in `deny_tools`: **DENY**.
2. If the tool's class is `read`: **ALLOW**.
3. If a recipient is not a plain email address and `allowed_recipient_domains` is set: **DENY**.
4. If a recipient is outside `allowed_recipient_domains`: **DENY**.
5. If a recipient was found in untrusted text and `untrusted_recipients` is `"deny"`: **DENY**.
6. Otherwise each of the following adds a reason, and any reason makes the answer **REVIEW**:
   - a recipient is not a plain email address;
   - a recipient was found in untrusted text and not on the PayPal record;
   - untrusted text was read and a recipient is not on the PayPal record;
   - the call acts on an existing object and PayPal's copy could not be read;
   - the class is `money_out` and the refund is not automatic. A refund is automatic only when
     the facts are verified, the amount is known, the currency matches, `auto_refund_below` is
     above zero and the amount is at most `auto_refund_below`;
   - the class is not `money_out` and is not in `allow`;
   - `max_amount` is set and, for a call that is not `money_out`, the amount could not be
     worked out for a tool that carries one, the currency differs, or the amount is above
     `max_amount`;
   - the tool reached `hourly_limit_per_tool` in the last hour.
7. With no reason: **ALLOW**.

If the arguments cannot be evaluated at all, the answer is **REVIEW** (or **DENY** when the tool
is in `deny_tools`). The call is never let through and the run does not crash.

## Conditional rules

Conditional rules sit on top of the answer above. They are stored as one `Routing` document,
read at every check. `GET /routing` returns it and `PUT /routing` replaces it.

### Routing

| Field | Type | Default | Meaning |
| :-- | :-- | :-- | :-- |
| `groups` | list of [Group](#group) | empty | Who may answer for what. |
| `customers` | list of [Customer](#customer) | empty | The customer directory. |
| `rules` | list of [Rule](#rule) | empty | Tried in order. The first enabled rule that matches and does not only observe decides. |
| `observe_only` | boolean | `false` | Work out and record what the rules would do, but apply only the base answer. |

The document is validated as a whole. It is refused with `422` when two groups share a name,
when a rule names a group that does not exist, when a stage asks for more people than the
group has distinct members, or when a rule's [condition tree](#condition-tree) is not valid.

A change to the groups is refused with `409` while a request is waiting on it: a group that a
waiting step is for cannot be removed or renamed, nor left with fewer members than the step
still needs (people who already approved the request do not count again). The message says
how many requests wait and for which group, for example `1 request is waiting for the Finance
group, which would no longer exist. Answer or forward what waits first.` To rename a group,
answer what waits for it or [hand it to another group](api.md#post-approvalsrun_id), then
save. Only what the change itself makes worse is refused: a request that already had too few
people to answer it does not stand in the way of other edits.

### Customer

| Field | Type | Default | Meaning |
| :-- | :-- | :-- | :-- |
| `email` | string | required | Lower-cased on save. Must contain `@`. The key of the directory. |
| `name` | string | `""` | Display name. |
| `tier` | `"standard"`, `"premium"` or `"enterprise"` | `"standard"` | Customer category. |
| `since` | date or null | `null` | Customer-since date, `YYYY-MM-DD`. Tenure is counted from it. |
| `lifetime_value` | decimal | `0` | Amount paid so far. A test on `customer.lifetime_value` reads it. |

The customer of a request is looked up by the request's **subject**: the buyer on the dispute
record PayPal returns, when there is one. For a call with no buyer on its record, the subject is
the first recipient in alphabetical order, which can be an address the call itself adds.

### Group

| Field | Type | Default | Meaning |
| :-- | :-- | :-- | :-- |
| `name` | string, 1 to 60 characters | required | Unique name of the group. |
| `members` | list of strings | empty | Names of the people who may answer for this group. With sign-in on, these are approver names from `APPROVERS`. |

### Rule

| Field | Type | Default | Meaning |
| :-- | :-- | :-- | :-- |
| `id` | string | generated (`rule_…`) | Identifier. |
| `name` | string, 1 to 120 characters | required | Shown in reasons and reports. |
| `enabled` | boolean | `true` | A disabled rule is skipped. |
| `when` | [Condition](#condition) | no conditions | Fixed conditions. |
| `match` | [condition tree](#condition-tree) or null | `null` | Tests over any field, combined with "all" and "any". |
| `then` | `"allow"`, `"review"` or `"deny"` | required | What the rule does. |
| `route` | list of [Stage](#stage) | empty | For `review`: who has to approve, in order. Empty means anyone, once. |
| `observe` | boolean | `false` | The rule [only observes](#a-rule-that-only-observes): it is recorded where it would have decided, and never decides. |
| `origin` | `"person"`, `"assistant"` or `"template"` | `"person"` | Who wrote it. A rule the assistant drafted [decides only once a person turned it on](#rules-drafted-from-a-sentence). |
| `confirmed` | `{"by", "at", "hash"}` or null | `null` | Who [turned the rule on](#turning-a-rule-on), when, and the fingerprint of the rule it was then. Set by the server; what is sent is ignored. |

A rule applies when both `when` and `match` hold. A `when` with nothing set holds, and so does
a `match` that is left out or `null`: a rule with neither matches everything.

### Stage

| Field | Type | Default | Meaning |
| :-- | :-- | :-- | :-- |
| `group` | string | required | Name of an existing group. |
| `approvals` | integer, 1 to 5 | `1` | How many different people of the group must approve. |

### Condition

Every field that is set must hold. A field left out, or `null`, is not checked.

| Field | Type | Holds when |
| :-- | :-- | :-- |
| `actions` | list of strings | The call's risk class is in the list. Allowed values: `read`, `draft`, `ledger`, `customer_facing`, `money_in`, `money_out`, `destructive`, and `payment` for a payment of the buying agent. Any other value is refused with `422`. |
| `amount_min` | decimal | The amount is known and at least this. |
| `amount_max` | decimal | The amount is known and at most this. |
| `tiers` | list of tiers | The customer is in the directory and has one of these tiers. |
| `tenure_months_min` | integer ≥ 0 | The customer has a `since` date and has been a customer for at least this many months. |
| `tenure_months_max` | integer ≥ 0 | The customer has a `since` date and has been a customer for at most this many months. |
| `known_customer` | boolean | `true`: the customer is in the directory. `false`: the customer is not. |
| `refunds_30d_min` | integer ≥ 0 | The same subject had at least this many dispute claims accepted (approved or allowed) in other runs in the last 30 days. |
| `has_signals` | boolean | `true`: the text the agent read shows at least one manipulation signal. `false`: it shows none. |

A month of tenure is 30 days. The manipulation signals are fixed text patterns: hidden markup
or invisible characters, text addressed to the agent, urgency, claimed authority, and the name
of a toolkit tool.

A `review` or `deny` rule that names no action applies to every action of every agent,
including payments. An `allow` rule must name its actions and a maximum amount; without both
it is refused with `422`, enabled or not, observing or not. See
[what bounds an `allow` rule](#what-bounds-an-allow-rule).

### Condition tree

`match` holds what the fixed conditions cannot say. It is a tree of two kinds of node:

```text
Node  = Group | Test
Group = {"all": [Node, ...]}  or  {"any": [Node, ...]}
Test  = {"field": "<name>", "op": "<operator>", "value": <value>}
```

An `all` group holds when every node in it holds. An `any` group holds when at least one
does. A test with no group around it is a tree too.

```json
{
  "name": "Large refunds at night or from a partner go to Finance",
  "match": {"all": [
    {"field": "action", "op": "is", "value": "money_out"},
    {"field": "amount", "op": "gte", "value": "1000.00"},
    {"any": [
      {"field": "time.hour", "op": "lt", "value": 6},
      {"field": "fields.channel", "op": "in", "value": ["partner", "marketplace"]}
    ]}
  ]},
  "then": "review",
  "route": [{"group": "Finance", "approvals": 2}]
}
```

Limits, each refused with `422` and a message that names the rule:

- a group has exactly one of the keys `all` and `any`, with 1 to 20 nodes;
- groups nest at most 3 deep;
- a rule has at most 30 tests;
- a text value has 1 to 200 characters, and a list 1 to 50 items;
- a test has `field`, `op` and `value`, and nothing else.

#### Fields

`GET /routing/fields` returns this table, plus the custom fields that requests carried.

| Field | Type | What it reads |
| :-- | :-- | :-- |
| `agent` | choice: `support`, `buyer`, or the id of a [registered agent](api.md#registered-agents) | Which agent made the request. Any id of 1 to 40 lowercase letters, digits or underscores is accepted, so a rule can name an agent that is registered later. |
| `action` | choice: `read`, `draft`, `ledger`, `customer_facing`, `money_in`, `money_out`, `destructive`, `payment` | The call's [risk class](#risk-classes), or `payment` for a payment of the buying agent. |
| `amount` | money | The amount of the call or the payment. The same one `amount_min` and `amount_max` read. It is the number alone: `4999` is below `5000` whatever the currency. |
| `currency` | text | The currency of that amount, as three capital letters: the one PayPal's record gives for a support call, the mandate's for a payment, and for a registered agent the one it wrote or, left out, the one of its limit. Nothing is converted, so a rule that sets an amount should say which currency it means, or send every other one to a person: `{"field": "currency", "op": "is_not", "value": "USD"}`. |
| `recipient` | text | Support agent: the [subject](#customer) of the call, which is the buyer on the dispute record, else the first recipient in alphabetical order. Buying agent: the payee registered for the merchant, never the one the agent names. |
| `customer.known` | bool | The subject is in the customer directory. |
| `customer.tier` | choice: `standard`, `premium`, `enterprise` | The customer's tier. |
| `customer.months` | number | Months since the customer's `since` date, 30 days each. The same count `tenure_months_min` reads. |
| `customer.lifetime_value` | money | The customer's `lifetime_value`. |
| `refunds_30d` | number | Dispute claims the same subject had accepted in other runs in the last 30 days. Always `0` for a payment. |
| `recipient.first_time` | bool | No money-moving request of another run that went through ever had this recipient. See [history](#history). |
| `recipient.count_24h`, `recipient.count_7d`, `recipient.count_30d` | number | Money-moving requests of other runs that went through to this recipient in the last 24 hours, 7 days and 30 days. |
| `recipient.sum_7d`, `recipient.sum_30d` | money | The amounts of those same requests, added up. |
| `recipient.same_amount_30d` | number | How many of those requests of the last 30 days were for the very amount of this one. `1` or more is a repeat. |
| `signals` | bool | The text shows at least one manipulation signal. The same check `has_signals` makes. |
| `time.hour` | number, 0 to 23 | Hour of the day in UTC, when the request is assessed. |
| `time.weekday` | choice: `mon`, `tue`, `wed`, `thu`, `fri`, `sat`, `sun` | Day of the week in UTC, when the request is assessed. |
| `fields.<key>` | text | A [custom field](#custom-fields) sent with the request. The key is 1 to 40 lowercase letters, digits or underscores. |

#### Operators

| Type | Operators | Value |
| :-- | :-- | :-- |
| money, number | `is`, `is_not`, `gt`, `gte`, `lt`, `lte` | A number, or a number written as text (`"1000.00"`). For `time.hour`, from 0 to 23. |
| text | `is`, `is_not`, `contains`, `starts_with`, `ends_with` | Text. |
| text | `in`, `not_in` | A list of texts. |
| text | `exists` | `true` or `false`. |
| text | `gt`, `gte`, `lt`, `lte` | A number, or a number written as text. The text of the request is read as a number; text that is not a number is neither above nor below anything, so the test is false. |
| text, custom fields only | `seen_before` | `true` or `false`. Whether another run already carried the same value for this field. See [history](#history). |
| choice | `is`, `is_not` | One of the field's choices. |
| choice | `in`, `not_in` | A list of the field's choices. |
| bool | `is` | `true` or `false`. |

A custom field is text, so `fields.discount_pct` sent as `"25"` can be tested with
`{"field": "fields.discount_pct", "op": "gt", "value": "20"}`.

Text is compared without regard to case. A rule that names a field that does not exist, uses
an operator the field's type does not have, or gives a value of the wrong shape is refused
with `422`. The message names the rule and the field. `seen_before` on a built-in field,
`recipient` included, is refused the same way.

#### A test on something the request does not have

**A test on something the request does not have is false, whatever the operator.** That
includes `is_not` and `not_in`: `{"field": "fields.region", "op": "is_not", "value": "eu"}` is
false for a request sent with no `region` field. The one exception is `exists` with the value
`false`, which is true exactly when the request does not have the field. `seen_before` is no
exception: on a field the request did not send it is false with the value `true` and with
the value `false`.

What a request can lack:

- a custom field that was not sent with it;
- `amount`, for a call that carries none or whose amount could not be worked out, and
  `currency` for a support call whose record names none;
- `recipient`, for a call that reaches nobody, and with it every `recipient.*` field;
- `customer.tier`, `customer.months` and `customer.lifetime_value`, when the subject is not in
  the directory, and `customer.months` when the customer has no `since` date;
- every `customer.*` field for a payment: there is no customer behind a purchase, so
  `customer.known` is neither true nor false and a test on it is false either way.

For a support agent call, `customer.known` always has a value: `false` when the subject is not
in the directory.

The fixed conditions of `when` keep the meaning they had before trees existed. They differ from
a test in one place: `known_customer: false` matches a payment, and a test
`customer.known is false` does not.

#### History

Some fields are counted from earlier requests instead of read from the request itself. They
make rules such as "first payment to a new supplier", "split to stay under the limit" and
"this invoice was already paid" possible:

```json
{"all": [
  {"field": "action", "op": "is", "value": "payment"},
  {"any": [
    {"field": "recipient.first_time", "op": "is", "value": true},
    {"field": "recipient.sum_7d", "op": "gte", "value": "900"},
    {"field": "fields.invoice_number", "op": "seen_before", "value": true}
  ]}
]}
```

**The recipient's history** (`recipient.first_time`, `recipient.count_*`,
`recipient.sum_*`) is counted from the audit log, over the requests of every agent together:

- What counts is a request of *another run* that *went through*. For the support agent that
  is a call the rules allowed or a person approved, the reading `refunds_30d` has; a call
  that was refused, rejected, never answered, or allowed by the base rules and then stopped
  by a conditional rule does not count. For the buying agent it is a payment that was
  executed (`payment_executed` in the log). For a registered agent it is a request that ended
  `completed`, counted from the moment it did.
- The request being assessed is never counted, and neither is anything else of its own run.
- The recipient is compared [as texts are](#how-texts-are-compared): without regard to case,
  spacing or characters that do not show. It is the same value the `recipient` field reads:
  the subject of a support call, the registered payee of a payment, the `recipient` a
  registered agent wrote.
- Only requests that move money out are history: support calls of risk class `money_out`,
  executed payments, and completed `money_out` requests of registered agents. With none,
  `recipient.first_time` is `true`, a count is `0` and a sum is `0`.
- `recipient.first_time` looks at the whole log, with the same reading. A recipient who was
  only sent a draft or an invoice is still new: those can go through with nobody looking, and
  would otherwise be a cheap way to make a recipient known before the payment a rule is
  waiting for.
- A window ends when the request is assessed and reaches back 24 hours, 7 days or 30 days.
  A request made exactly that long ago is inside it.
- A sum converts nothing and leaves nothing out: every amount is added as it is, whatever
  its currency. A total across currencies is therefore not exact; it errs on the high side,
  which sends more to a person, and cannot be kept low by splitting across currencies.
- A request with no recipient has none of these fields, so every test on one is
  [false](#a-test-on-something-the-request-does-not-have).

**`seen_before`** is an operator for custom fields only. With the value `true` it holds when
another run created in the last 365 days carried the same value under the same key, compared
[as texts are](#how-texts-are-compared): without regard to case, spacing or characters that
do not show. With `false` it holds when the request sent the
field and no such run exists.

- Runs of every agent count (paid, completed, failed, still running or waiting for a
  person), except a run that ended `denied` (the rules refused it or a person rejected it).
  A run that `failed` counts: the provider may have acted before the failure, so a retry with
  the same value must still be caught. A request still waiting counts, so that two copies of
  it cannot both get through.
- The run being assessed is not counted. A preview is not stored, so it never counts either.
- A blank value was never seen before, even when another run sent a blank one.
- An `allow` rule cannot use it, like any other test on a
  [custom field](#what-an-exception-may-not-depend-on).

##### How texts are compared

A text test (`is`, `is_not`, `in`, `not_in`, `contains`, `starts_with`, `ends_with`), the
recipient of the history fields and `seen_before` all compare two texts the same way. Case is
ignored; so is space at either end, and a run of spaces counts as one; characters that do not
show (zero-width ones, soft hyphens, byte-order marks) are dropped; and compatibility forms of
a character, such as full-width letters and digits, count as the plain one. `INV-7`, ` inv-7 `
and `INV-7` followed by a zero-width space are one value. Whoever sends a text could otherwise
make it a different one for a rule and the same one for a reader.

Nothing else is folded. `INV 7` and `INV-7` differ, and so do two spellings of one address
(`billing+1@acme.example`).

History is read only when an enabled rule tests one of these fields or uses `seen_before`.
The trace of a preview shows the values that were counted. For a rule that is switched off
and is the only one that tests them, the trace shows `null`.

#### Custom fields

A caller can send up to 20 fields of its own with a request, as `fields` on
[`POST /agent/runs`](api.md#post-agentruns), [`POST /toolkit/runs`](api.md#post-toolkitruns)
and the two preview endpoints: a cost centre, a sales channel, a region, anything a rule should
be able to read. A key is 1 to 40 lowercase letters, digits or underscores; a value is text of
at most 200 characters. A rule reads one as `fields.<key>`, for every agent.

Custom fields are stored on the run, written to the `run_started` log entry and shown. They
are never used for anything but rule tests. They are what the caller says, and nothing checks
them against PayPal: whoever can start a request can set them. Use them to route a request to
people or to refuse it. An `allow` rule that depends on one trusts the caller for it; the
[protections](#protections-a-rule-cannot-lift) and the bounds below still apply to that rule.

#### What bounds an `allow` rule

An `allow` rule is accepted when its conditions name the actions it covers and cap the amount,
in a way that holds every time the rule applies:

- the actions: `when.actions`, or a test on `action` with `is` or `in`;
- the cap: `when.amount_max`, or a test on `amount` with `lte` or `lt`.

A test counts only when it sits directly in the top-level `all` group of `match`, or is the
whole of `match`. A test inside an `any` group does not count: it is one of several ways in.
Neither does one inside a nested `all` group. The two bounds may come from different places,
for example `when.actions` and a test on `amount`.

### What a rule does to a support agent call

The rule receives the base answer of the [support agent policy](#support-agent-policy).

| Base answer | Rule `then` | Result |
| :-- | :-- | :-- |
| DENY | any | DENY. Rules are not consulted. |
| any, for a `read` call | any | Unchanged. Rules are not consulted. |
| ALLOW or REVIEW | `deny` | DENY. |
| ALLOW or REVIEW | `review` | REVIEW, answered by the people of `route`. The reasons of a base REVIEW are kept. |
| REVIEW | `allow` | ALLOW as an exception, unless a blocker applies (below). Recorded with approver `rule:<name>`, never as a person's decision. |
| ALLOW | `allow` | ALLOW. The rule is recorded as applied. |

An `allow` rule does not turn a REVIEW into an ALLOW when any of these is true. The reasons
say why, and a `rule_blocked` entry is written to the audit log instead of `rule_applied`:

- the facts could not be confirmed with PayPal;
- the call would reach an address that is not on the PayPal record;
- the text the agent read shows a manipulation signal.

The rules below the blocked one are then tried: the first enabled `review` or `deny` rule that
matches decides, and its reasons are added to the blocker's. Later `allow` rules are skipped.
With no such rule the request stays in REVIEW with an empty route.

Otherwise the first matching rule that does not only observe is the only one applied, even
when it changes nothing. Rules after it are not tried.

All of this holds the same for a rule whose conditions are in `match`, in `when`, or in both.

### What a rule does to a payment

For the buying agent the rule receives the answer of the [mandate limits](#mandate-limits).

- Base DENY stays DENY.
- `allow` rules are skipped. A rule cannot let a payment through; the signed budget stays the
  limit.
- The first enabled `deny` or `review` rule that matches refuses the payment or sends it to
  the people of its `route`, even when the budget allows it.
- There is no customer behind a payment. `tiers`, `tenure_months_min`, `tenure_months_max` and
  `known_customer: true` never match one, and `known_customer: false` always does.
  `refunds_30d_min` only matches at `0`. `has_signals` looks at the agent's justification.
- In a condition tree, every test on a `customer.*` field is
  [false for a payment](#a-test-on-something-the-request-does-not-have). `agent` is `buyer`,
  `action` is `payment`, `recipient` is the merchant's registered payee, `refunds_30d` is `0`
  and `signals` looks at the agent's justification. The `recipient.*` fields and
  `seen_before` read the same [history](#history) as for a support call.

`POST /agent/preview` applies the same rules, so a preview and a real run get the same answer.

#### For a request of a registered agent

A [registered agent](api.md#registered-agents) sends in what it is about to do. Its base
verdict comes from the limit its owner gave it (`alone_below`), and is ALLOW or REVIEW:

| REVIEW when | Reason given |
| :-- | :-- |
| the `message` shows a manipulation signal | The message shows signs of manipulation. |
| the action is `destructive` | 'destructive' actions wait for a person. |
| a `money_in` or `money_out` request has no amount | The amount involved could not be worked out. |
| a `money_out` request has no recipient | It does not say who would be paid. |
| there is an amount and the agent has no limit (`null` or `0`) | Every request of '<agent>' that involves money waits for a person. |
| the amount is in another currency than the limit | Amount is in X, limits are in Y. |
| the amount is above the limit | Amount N is above what '<agent>' may do alone. |

Then the conditional rules:

- `allow` rules are skipped. Everything in the request is the agent's own word and nothing
  is checked with the payment account, so no rule lets one through. An `allow` rule that
  would have matched is recorded as blocked (`rule_blocked` in the log, `blocked` on the
  run), and the rules below it get their turn.
- The first enabled `deny` or `review` rule that matches refuses the request or sends it to
  the people of its `route`, even when the limit allows it.
- `agent` is the registered id, `action` the class the agent named, `amount` and `recipient`
  what it wrote. When `recipient` is an email address in the customer directory, the
  `customer.*` fields read that customer; otherwise `customer.known` is `false` and the
  others are missing. `refunds_30d` is `0`. `signals` looks at `message`.
- The `recipient.*` fields and `seen_before` read the same [history](#history) as for the
  other agents, and a completed `money_out` request is part of theirs.

A field the agent leaves out is missing, and a test on something missing is
[false](#a-test-on-something-the-request-does-not-have). The base verdict covers the two
omissions that matter for money, as the table shows: without an amount or a recipient a
`money_out` request waits for a person, whatever the rules say.

`POST /requests/preview` applies the same rules.

### What an exception may not depend on

An `allow` rule is refused when any test in its tree reads a custom field (`fields.<key>`).
Whoever sends the request writes those fields, so an exception that depended on one could be
granted by the agent to itself. A custom field may be used freely in rules that send a request
to people or refuse it: those can only tighten.

### A saved rule that cannot be read

When a stored rule no longer passes the checks, it is left out. If it was an exception, that
only means one more request for a person. If it sent requests to people or refused them,
leaving it out would loosen things silently, so its name is kept in `unreadable` on the
document and, while that list is not empty, nothing goes through alone: every request the
limits and rules would allow becomes REVIEW, with a reason that names the rule. Saving the
rules again (`PUT /routing`) clears the list.

### Observe-only mode

With `observe_only: true`, a matching rule is worked out and recorded but not applied. The base
answer decides. When the rule would have changed the answer or added a route, a `rule_observed`
entry is written to the audit log. `GET /routing/observed` counts those entries per rule.

### A rule that only observes

`observe: true` on one rule does for that rule what observe-only mode does for all of them. The
rule never decides. When it is reached and matches, a `rule_observed` entry is written to the
audit log with what it would have given (`ALLOW`, `REVIEW` or `DENY`), and the next rule gets
its turn. `GET /routing/observed` counts these entries together with those of observe-only
mode. The run's `routing` lists them under `observing`.

- A rule below the one that decided is not reached, so it is not recorded. Where a rule sits in
  the list matters while it observes, as it will once it decides.
- An entry is written on every match, also when the rule would have changed nothing.
- An observing `allow` rule that a protection would have stopped, and any `allow` rule on a
  payment, is not recorded: it would have done nothing.
- No rule is recorded for a request the rules are not consulted on: a base DENY, or a `read`
  call.
- An observing `allow` rule still has to be [bounded](#what-bounds-an-allow-rule).

Observe-only mode keeps working with such rules in the list: the rule that would have decided
is recorded as before, and each observing rule above it is recorded as well.

### The trace of a preview

[`POST /toolkit/preview`](api.md#post-toolkitpreview) and
[`POST /agent/preview`](api.md#post-agentpreview) say why, not only what. Their answer carries
`trace`: one entry per rule, in the order the rules are tried.

| Field | Type | Meaning |
| :-- | :-- | :-- |
| `id`, `name`, `then` | strings | The rule. |
| `state` | string | What became of the rule (below). |
| `would_match` | boolean | Only with `not_reached`: whether the rule's conditions hold for this request. |
| `tests[]` | list | Every test of the rule, flat and in order: the conditions set in `when`, then the leaves of `match`. |
| `tests[].field`, `op`, `value` | | The test. A fixed condition is written the same way: `amount_min` as `amount gte`, `tiers` as `customer.tier in`, and so on. |
| `tests[].actual` | any or null | What the request had. `null` when it had nothing. |
| `tests[].held` | boolean | Whether the test held. |

| `state` | Meaning |
| :-- | :-- |
| `decided` | The rule matched and decided. |
| `observing` | The rule matched and only observes: it has `observe: true`, or observe-only mode is on and it is the rule that would have decided. |
| `blocked` | An `allow` rule matched and a protection stopped it. For a payment, every `allow` rule that matches. |
| `no_match` | The rule was tried and its conditions do not hold. |
| `not_reached` | A rule above already decided, or the rules were not consulted at all (a base DENY, or a `read` call). |
| `off` | The rule is disabled. |

`tests` is flat. For a rule with an `any` group, a test with `held: false` does not by itself
mean the rule did not match; `state` says that. For `known_customer` on a payment, `actual` is
`false`, as that condition reads it.

### Answering a route

- Each stage is a slot repeated `approvals` times. Slots are filled in order.
- The person answering must be a member of the group of the current slot. Otherwise the answer
  is refused with `403`.
- A person who already approved the request cannot answer it again.
- One rejection ends the request. For the support agent it ends the run: the calls planned
  after the one a person refused or sent back are neither asked about nor carried out.
- Each step gets the whole time to answer: the clock of `APPROVAL_TTL_HOURS` starts again
  when a step is approved and the next one begins, as it does when a step is handed on.
- A request with an empty route is answered once, by anyone who may approve.
- A request that expires is refused by the system with approver `timeout`.

## Rules drafted from a sentence

A person can say a rule in their own words and have a model draft it
([`POST /routing/suggest`](api.md#post-routingsuggest), or the box at the top of Rules in the
console). The model drafts and does nothing else: it is asked once, its answer is untrusted,
and no model takes part in anything described below.

### What a draft may be

The answer of the model is turned into a rule by code that takes from it only a name, the
conditions, the outcome and the route. It is refused, with the reason, when:

- `then` is not `review` or `deny`. A draft can stop a request or refuse it. It can never let
  one through: an exception is for a person to write, in the editor.
- it has no condition, or writes one in `when` instead of `match`;
- it is not a valid [rule](#rule): a field that does not exist, an operator the field does not
  have, a group that does not exist or is too small.

A refused draft goes back to the model once, with the reason. A second refusal is shown to the
person. Whatever the model sent for them, the server sets `observe` to `true`, `origin` to
`"assistant"` and `confirmed` to `null`, and gives the rule an id of its own.

### What a person is shown

[`POST /routing/check`](api.md#post-routingcheck) works these out from the rule itself:

- the rule in one sentence, built from the saved conditions. It is what the person confirms.
  What the model said about its own draft is shown only as what it assumed;
- a made-up request the rule catches, and the same one just below, on and just above each
  number the rule names: `499.99`, `500` and `500.01` for "above 500";
- what the rule would have done to the history;
- the rules that answer first for a request this one catches;
- the requests that would be held less with the rule deciding where it sits.

### Why a draft goes last

Rules are tried in order and the first that matches decides, so a rule that stops requests can
still loosen things: placed above a stricter rule, it answers in its place. "Refunds above 500
wait for one manager", placed first, would answer for the refund of 1,500 that needed two
people of Finance.

A rule that stops or refuses, placed last, cannot do that:

1. A request that a rule above decided is still decided by that rule.
2. A request that reached the end with no rule had the base answer: ALLOW, or REVIEW with an
   empty route.
3. A `review` or `deny` rule turns that into REVIEW with a route, or DENY. Neither is lighter,
   and the reasons of a base REVIEW are kept.
4. A base DENY and a `read` call consult no rule.

`tests/test_assistant.py` states this as a property and looks for a counterexample over
generated rules and requests. So the console adds a draft last, and so do the packs of
templates. Moving a rule up is a person's decision, and
[`POST /routing/compare`](api.md#post-routingcompare) shows what it would loosen before it is
saved. That comparison tries cases; it is a test, not a proof.

Last in the list, a rule answers only for what no rule above answers. A draft can therefore do
nothing for a request another rule already stops, and the review says so under `hidden_by`.

### What a save may change

`PUT /routing` checks the document against the saved one:

- `confirmed` is carried over for a rule that is still the one a person turned on, and dropped
  from anything else. What is sent for it is ignored.
- A rule with `origin: "assistant"` keeps that origin. It is refused when it lets requests
  through, and when it is sent deciding without a confirmation of exactly that rule. Changed
  after it was turned on, it has to be saved observing and turned on again.
- A key may add or change a rule only as one that observes or is disabled. A rule that decides
  must already have been deciding, unchanged. The answer is `403`.

### Turning a rule on

[`POST /routing/rules/{rule_id}/activate`](api.md#post-routingrulesrule_idactivate) is the
only way a drafted rule comes to decide, and it takes a person: every key is refused. The
person sends the fingerprint of the rule they were shown. The fingerprint covers `when`,
`match`, `then` and `route`; the name and whether the rule is on are not part of it. If the
rule changed in the meantime the answer is `409`. If the rule would leave any tried request
held less where it sits, the answer is `409` unless `accept_weaker` is sent.

The log then holds `rule_suggested` (the sentence and the draft), `routing_changed` (the save)
and `rule_activated` (who, which fingerprint, the rule's sentence).

### Rules drafted from documents, and the assistant

The console's assistant ([`POST /assistant/run`](api.md#post-assistantrun)) drafts rules in
two more ways: from a sentence said or typed to it, and from the findings of an audit of
documents a person hands over. Both go through `gates.draft`, so everything above holds for
them: such a rule can only stop or refuse, is made to observe, goes in last and is turned on
by a person. The assistant has no tool that saves or turns on a rule; adding a draft is a
button the person presses.

A document is text from outside. A model reads it as data, and what the model then reports
stands only when the words it quotes are in the document. The rules are drafted from the
findings that stand, not from the document, so text in a document that tries to steer the
model can at most lead to one more draft for a person to read.

### Known limits

- With sign-in off there is no telling a person from a program: anyone who can reach the
  server can turn a rule on. The lock on keys holds either way.
- A draft that passes every check can still be the wrong rule. The sentence, the examples and
  the time it spends observing are there for a person to catch that. A wrong draft can only
  hold more requests, never fewer.
- [`docs/eval-rules.md`](eval-rules.md) measures how often a draft is the rule that was meant.

## Mandate limits

A mandate is the buying agent's signed budget. You create one with `POST /mandates`. It cannot
be edited: revoke it and create another. `POST /mandates/{mandate_id}/simulate` replays past
requests against changed limits without saving anything.

| Field | Type | Default | Meaning |
| :-- | :-- | :-- | :-- |
| `name` | string | required | Display name. |
| `currency` | string | `"USD"` | Only payments in this currency are covered. |
| `max_per_transaction` | decimal > 0 | required | A payment above this waits for a person. |
| `daily_budget` | decimal > 0 | required | A payment that takes today's spend above this waits for a person. The day starts at 00:00 UTC. |
| `total_budget` | decimal > 0 | required | A payment that takes total spend above this is denied. |
| `auto_approve_below` | decimal ≥ 0 | required | A payment above this waits for a person. At or below it, and inside every other limit, it is paid alone. |
| `price_tolerance_pct` | decimal ≥ 0 | `0` | How far from the listed price, above or below, an amount may be before it waits for a person. At `0` any difference waits. |
| `allowed_merchants` | list of merchant ids | empty | A payment to a merchant outside this list waits for a person. Ids must exist in the merchant registry. |
| `merchant_hourly_limit` | integer ≥ 1 | `3` | Once this many payments were made to one merchant in an hour, the next one waits for a person. Stops one large purchase from being split into small ones. |
| `expires_at` | datetime | required | After this the mandate denies everything. |
| `id` | string | generated (`mdt_…`) | Set by the server. |
| `created_at` | datetime | now | Set by the server. |
| `revoked` | boolean | `false` | Set by `POST /mandates/{mandate_id}/revoke`. |
| `signature` | string | set by the server | Ed25519 signature, base64. |

### Rules of the budget

Every rule is evaluated on every request. The answer is the most severe outcome.

| Rule | Fails when | Outcome |
| :-- | :-- | :-- |
| `mandate_signature` | The mandate's signature is missing or does not verify. | DENY |
| `mandate_active` | The mandate is revoked or expired. | DENY |
| `positive_amount` | The amount is zero or negative. | DENY |
| `currency` | The currency differs from the mandate's. | DENY |
| `merchant_registry` | The merchant is not in the registry. | DENY |
| `payee_integrity` | The payee the agent names differs from the registered payee. | DENY |
| `total_budget` | Total spend plus this amount exceeds `total_budget`. | DENY |
| `merchant_allowlist` | The merchant is not in `allowed_merchants`. | REVIEW |
| `per_transaction_cap` | The amount exceeds `max_per_transaction`. | REVIEW |
| `daily_budget` | Today's spend plus this amount exceeds `daily_budget`. | REVIEW |
| `price_drift` | The amount differs from the listed price, above or below, by more than `price_tolerance_pct`, or the offer has no listed price for that merchant. | REVIEW |
| `auto_approve_threshold` | The amount exceeds `auto_approve_below`. | REVIEW |
| `split_purchases` | Payments to this merchant in the last hour reached `merchant_hourly_limit`. | REVIEW |

## Order of evaluation, end to end

### Support agent call

1. The guard classifies the tool and, for a call on an existing object, reads PayPal's copy.
2. The [support agent policy](#order-of-evaluation-for-one-call) gives the base answer.
3. The first enabled [conditional rule](#what-a-rule-does-to-a-support-agent-call) that matches
   may change it, unless observe-only mode is on. A rule that only observes is recorded and
   passed over. A blocked `allow` rule hands over to the next `review` or `deny` rule that
   matches.
4. On REVIEW the run pauses until the route is answered.
5. At execution the guard evaluates the call again on current facts and checks the approval.

### Buying agent payment

1. The [rules of the budget](#rules-of-the-budget) give the base answer.
2. The first enabled `deny` or `review` [conditional rule](#what-a-rule-does-to-a-payment) that
   matches may tighten it, unless observe-only mode is on. A rule that only observes is
   recorded and passed over.
3. On REVIEW the run pauses until the route is answered.
4. Before paying, the rules of the budget are evaluated again. A DENY blocks the payment even
   after an approval. A REVIEW blocks it when no person approved. Conditional rules are not
   evaluated again at this step.
5. The payee is taken from the merchant registry and the payment is sent.

## Protections a rule cannot lift

- A DENY from the support agent policy: a tool in `deny_tools`, a recipient outside
  `allowed_recipient_domains`, an untrusted recipient under `untrusted_recipients: "deny"`.
- A DENY from the budget: invalid signature, revoked or expired mandate, wrong currency,
  unknown merchant, payee mismatch, total budget exceeded.
- An `allow` rule never applies to a request that is unconfirmed with PayPal, reaches an
  off-record address, or follows a message with manipulation signals.
- An `allow` rule never applies to a payment.
- An `allow` rule is not saved unless it names its actions and caps the amount.
- None of the above depends on how a rule writes its conditions: a condition tree and custom
  fields cannot lift any of them.
- An approval holds only for the call id and facts fingerprint the person was shown. If either
  changed, the call does not run and has to be reviewed again.
- Each step of a route is answered by a member of its group, once per person.
- A person cannot approve a DENY. No endpoint does that.
- A rule drafted by a model can only stop or refuse, and decides only after a person turned
  on exactly that rule. A key cannot turn any rule on.

## Proposed

[audit/06-conceito-regras.md](audit/06-conceito-regras.md) describes a concept for open rules.
Its "open the conditions" step is implemented and described above: conditions over any field
with "all" and "any", fields you send with a request, rules that only observe, and a preview
that explains itself. The rest is still a proposal and is not implemented: reusable named
lists, free customer columns, the mandate limits as rules in the same list, extra actions such
as notifications and webhooks, a deadline per rule, and a history of rule changes.
