# MVP spec

## Goal
Let a person delegate purchases to an AI agent with a hard guarantee: no payment leaves unless it
fits a signed mandate or a human approved that exact payment.

## In scope
- Signed mandates with limits, allowlist and expiry; revocation.
- Agent run: task to `SpendIntent` (scripted scenario or local LLM).
- Deterministic verdict per intent: ALLOW, REVIEW, DENY, with the rule-by-rule explanation.
- REVIEW pauses the run durably; approve or reject from the web UI.
- Payment through PayPal Sandbox (Payouts API); mock gateway for offline use.
- Signed receipt per payment; tamper-evident audit log; live timeline in the UI.

## Out of scope
- Real money, production PayPal credentials, user accounts or authentication.
- Real merchant integrations or browsing: merchants and offers are a fixed demo catalog.
- Multiple currencies per mandate, refunds, recurring payments.

## Acceptance criteria
1. An in-policy purchase is paid with no human action and the receipt says `authorized_by: policy`.
2. A purchase above the auto-approve limit is not paid until approved; approving pays exactly the
   intent that was reviewed, to the registry payee.
3. A pending approval survives a backend restart and can still be approved.
4. An intent whose payee differs from the merchant registry is denied without asking anyone.
5. Rejecting, revoking the mandate while pending, or exhausting the total budget results in no
   payment.
6. An approval can be resolved only once; a payment is executed at most once per intent.
7. Editing a mandate or an audit entry directly in the database is detected.
8. With PayPal credentials set, a payout shows up in the sandbox account.

Criteria 1 to 7 are covered by `backend/tests`. Criterion 8 needs sandbox credentials
(`pytest -m sandbox`).
