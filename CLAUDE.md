# MandatePay AI

Financial firewall between an AI agent and a payment API: the agent proposes a `SpendIntent`,
deterministic rules decide ALLOW / REVIEW / DENY, REVIEW pauses the LangGraph run until a human
answers. Target: PayPal AI Hackathon.

## Stack
- Backend: Python 3.12, uv, FastAPI, Pydantic v2, LangGraph 1.x (`interrupt()` + `Command(resume=...)`,
  `AsyncSqliteSaver`), httpx, SSE via sse-starlette.
- Frontend: React 19, TypeScript, Vite, Tailwind v4 (`@tailwindcss/vite`, tokens in `src/index.css`).

## Commands
- Backend: `cd backend && uv run uvicorn app.main:app --port 8000`
- Backend tests / lint: `cd backend && uv run pytest -q` / `uv run ruff check . && uv run ruff format .`
- Frontend: `cd frontend && npm run dev -- --host 127.0.0.1` (port 5500, proxies `/api` to :8000)
- Frontend tests / build: `cd frontend && npm test` / `npm run build`
- Frontend lint: `cd frontend && npm run lint`

## Frontend rules
- The design rules are in `DESIGN.md`. Controls come from `frontend/src/ui/` (a screen has no
  hand-built control), logic from `frontend/src/core/` (pure, with its tests), server data from
  `frontend/src/data/queries.ts`, text from `frontend/src/i18n/`.
- Every screen draws loading, failed, empty and loaded (`Async`), and holds at 390px with the
  worst content. `#/_kit` shows every component in every state.

## Rules that must not be broken
- `app/policy/engine.py` is pure and deterministic. No LLM call, no I/O. Every rule has a test.
- Planner output is untrusted. Payee and quote always come from `app/catalog.py`, never from the
  intent. The executor re-runs the policy right before paying.
- Code before `interrupt()` in a node re-runs on resume: keep it free of side effects.
- Every state change goes through `Store.emit`, which appends to the hash-chained audit log.
- Never commit `.env`, `backend/data/` or keys.

## Layout
- `backend/app/schemas.py` models, `policy/` rules + signing, `graph/build.py` workflow,
  `service.py` run driver, `payments/` gateways (mock, PayPal Payouts), `main.py` HTTP API.
- `docs/spec.md` scope, `docs/backlog.md` what is left.
