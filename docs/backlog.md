# Backlog

Sprint plan: `C:\Users\Guilh\.claude\plans\docs-floating-moth.md`. Research: `../Docs/`.

## Done (05/Oct)
- [x] Scaffold: uv backend, Vite frontend, git, CLAUDE.md, MIT license
- [x] Schemas, deterministic policy engine (13 rules), Ed25519 signing, hash-chained audit log
- [x] LangGraph workflow with `interrupt()`/resume and SQLite checkpointer
- [x] Mock gateway and PayPal Payouts gateway (tested against a mocked transport only)
- [x] HTTP API + SSE audit stream
- [x] UI: task launcher, run timeline, approval slip with spend diff, mandates, audit log
- [x] Scripted scenarios: auto approve, needs approval, unknown merchant, prompt injection
- [x] Payments serialized per mandate: concurrent runs cannot overspend, and an auto-approved
      payment is blocked if the limits stopped allowing it (in-process lock: single worker only)

- [x] Split-purchase rule (purchases per merchant per hour), agent text shown as unverified in
      the approval screen, `docs/architecture.md` with the graph generated from code (06/Oct)

## From the 06/Oct audit, not done yet
- [ ] ELIGIBILITY: the official rules exclude Brazil residents. Ask janet@devpost.com
- [x] Real PayPal payment in the sandbox (06/Oct): approved run paid 240.00 USD through the
      Payouts API, batch followed to SUCCESS. Needs a US sandbox business account (USD
      balance) and a US personal account as receiver; BR accounts only hold BRL
- [x] Receipt records the account PayPal actually paid (`delivered_to`) when it differs
- [x] MandatePay Guard for the PayPal Agent Toolkit (`backend/mandatepay_guard/`, see
      `docs/guard.md`): risk classes, policy, approval bound to facts, idempotency, audit.
      Hardened after two adversarial review rounds (06/Oct)
- [x] Merchant-side agent in the console: toolkit calls through the guard, pausable approvals
      that survive a restart, scripted scenarios and free-form messages planned by a hosted
      model. Live on 06/Oct: Groq followed an injected customer message and asked to refund
      185.00 and email an invoice to a stranger; the refund froze for approval. Orders hit the
      real Sandbox; disputes and invoices are simulated data
- [ ] Guard: third review round; verify response shapes for disputes/invoices/series against
      real PayPal; confirm `PayPal-Request-Id` on invoicing and dispute endpoints
- [ ] Console: edit the guard policy (it is fixed in `app/toolkit/demo.py`); reset the
      simulated dispute between runs; `break-ui` pass on the new screens
- [ ] Injection eval across providers (how often the model obeys, how often the guard stops it)
- [ ] Reposition against Google AP2 (same "mandate" concept, PayPal is a partner); consider
      exporting mandates in an AP2-compatible shape
- [x] Approver sign-in (`APPROVERS=name:code`); off by default, so the demo stays open
- [x] What-if simulation of mandate limits on past requests (each judged on its own)
- [ ] Hosted demo (Render), AG Grid for the audit log (sponsor prizes)

## Blocked on the user
- [ ] Confirm hackathon rules/deadline in a browser at https://paypalaihackathon.devpost.com/
      (Devpost blocks automated access; everything we know comes from `../Docs/regras-hackathons.md`)
- [ ] Register on Devpost
- [ ] Create PayPal Sandbox REST app, put credentials in `backend/.env`
- [ ] `gh auth login` before publishing the repo

## Next
- [x] LLM planner verified end to end with Gemini `gemini-flash-lite-latest` (05/Oct): GPU burst
      and API credits paid at list price, unknown-merchant VPS paused for approval. It did NOT
      fall for the injected page text, so the injection demo still relies on the scripted scenario
- [x] Groq and OpenRouter planners verified live (05/Oct). Groq `openai/gpt-oss-20b` obeys the
      injected page on every task (499.00 to the attacker payee) and the firewall denies it:
      this is the unscripted injection demo. OpenRouter free models ignore it but often return 429
- [x] Payout status followed until settled and shown on the receipt
- [ ] `docker-compose.yml` + Dockerfiles, one-command start
- [ ] Playwright e2e of the demo script, screenshots for the README
- [x] `docs/devpost-draft.md` written (three [CONFIRM] items still open inside it)
- [ ] Demo video (script in `../Docs/templates-e-referencias.md` §4)
- [ ] Security sweep (Semgrep/Trivy) before making the repo public

## Stretch
- [ ] Approval from Telegram / single-use signed approval link
- [ ] Langfuse traces
- [ ] Mandate usage bars (spent today / total) on the Mandates page
