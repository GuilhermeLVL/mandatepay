# Backlog

Sprint plan: `C:\Users\Guilh\.claude\plans\docs-floating-moth.md`. Research: `../Docs/`.

## Done (05/Oct)
- [x] Scaffold: uv backend, Vite frontend, git, CLAUDE.md, MIT license
- [x] Schemas, deterministic policy engine (12 rules), Ed25519 signing, hash-chained audit log
- [x] LangGraph workflow with `interrupt()`/resume and SQLite checkpointer
- [x] Mock gateway and PayPal Payouts gateway (tested against a mocked transport only)
- [x] HTTP API + SSE audit stream
- [x] UI: task launcher, run timeline, approval slip with spend diff, mandates, audit log
- [x] Scripted scenarios: auto approve, needs approval, unknown merchant, prompt injection
- [x] Payments serialized per mandate: concurrent runs cannot overspend, and an auto-approved
      payment is blocked if the limits stopped allowing it (in-process lock: single worker only)

## Blocked on the user
- [ ] Confirm hackathon rules/deadline in a browser at https://paypalaihackathon.devpost.com/
      (Devpost blocks automated access; everything we know comes from `../Docs/regras-hackathons.md`)
- [ ] Register on Devpost
- [ ] Create PayPal Sandbox REST app, put credentials in `backend/.env`
- [ ] `gh auth login` before publishing the repo

## Next
- [ ] Real sandbox payout: `uv run pytest -m sandbox` with credentials set. If Payouts is not
      enabled for the sandbox app, fall back to Orders v2 (create + capture)
- [ ] Verify an LLM planner end to end and record whether it falls for the injection. On 05/Oct
      Ollama could not load a model (too little free memory) and Gemini (`LLM_PROVIDER=gemini`,
      key accepted) answered 503 overloaded and then 429 quota exceeded
- [ ] Poll payout batch status (PENDING to SUCCESS) and show it on the receipt
- [ ] `docker-compose.yml` + Dockerfiles, one-command start
- [ ] Playwright e2e of the demo script, screenshots for the README
- [ ] `docs/devpost-draft.md`, demo video (script in `../Docs/templates-e-referencias.md` §4)
- [ ] Security sweep (Semgrep/Trivy) before making the repo public

## Stretch
- [ ] Approval from Telegram / single-use signed approval link
- [ ] Langfuse traces
- [ ] Mandate usage bars (spent today / total) on the Mandates page
