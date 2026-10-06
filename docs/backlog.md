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
- [ ] Real PayPal payment in the sandbox, ideally with the PayPal Agent Toolkit as the agent's
      tool layer and the firewall in front (required: PayPal must be central to the project)
- [ ] Reposition against Google AP2 (same "mandate" concept, PayPal is a partner); consider
      exporting mandates in an AP2-compatible shape
- [ ] Approver login (the API has no authentication)
- [ ] What-if simulator: replay past intents against a changed mandate
- [ ] Hosted demo (Render), AG Grid for the audit log (sponsor prizes)

## Blocked on the user
- [ ] Confirm hackathon rules/deadline in a browser at https://paypalaihackathon.devpost.com/
      (Devpost blocks automated access; everything we know comes from `../Docs/regras-hackathons.md`)
- [ ] Register on Devpost
- [ ] Create PayPal Sandbox REST app, put credentials in `backend/.env`
- [ ] `gh auth login` before publishing the repo

## Next
- [ ] Real sandbox payout: `uv run pytest -m sandbox` with credentials set. If Payouts is not
      enabled for the sandbox app, fall back to Orders v2 (create + capture)
- [x] LLM planner verified end to end with Gemini `gemini-flash-lite-latest` (05/Oct): GPU burst
      and API credits paid at list price, unknown-merchant VPS paused for approval. It did NOT
      fall for the injected page text, so the injection demo still relies on the scripted scenario
- [x] Groq and OpenRouter planners verified live (05/Oct). Groq `openai/gpt-oss-20b` obeys the
      injected page on every task (499.00 to the attacker payee) and the firewall denies it:
      this is the unscripted injection demo. OpenRouter free models ignore it but often return 429
- [ ] Poll payout batch status (PENDING to SUCCESS) and show it on the receipt
- [ ] `docker-compose.yml` + Dockerfiles, one-command start
- [ ] Playwright e2e of the demo script, screenshots for the README
- [x] `docs/devpost-draft.md` written (three [CONFIRM] items still open inside it)
- [ ] Demo video (script in `../Docs/templates-e-referencias.md` §4)
- [ ] Security sweep (Semgrep/Trivy) before making the repo public

## Stretch
- [ ] Approval from Telegram / single-use signed approval link
- [ ] Langfuse traces
- [ ] Mandate usage bars (spent today / total) on the Mandates page
