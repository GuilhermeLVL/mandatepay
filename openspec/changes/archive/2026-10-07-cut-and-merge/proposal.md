## Why

The console was rebuilt five times in two days and each rebuild left pieces of the one before:
an unused stylesheet, template assets, a dead mode of the activity screen, aliases for addresses
that no longer exist, about ninety translation entries with no source. They make every later
change harder to reason about and inflate what looks like the product. Nothing new should be
built on top of them (audit finding E-02, `docs/audit/02-achados.md`).

## What Changes

Removal only. Nothing new enters in this change.

- **BREAKING** Remove the old address aliases (`#console/approvals`, `#console/history`); the
  app has no users and no external links.
- Remove `frontend/src/App.css`, the Vite template assets and `frontend/public/icons.svg`.
- Remove the `approvals` mode of `RunsView` and the text only it used.
- Remove `api.health`, `api.audit`, `pipelineProgress` and the `.track-fill` class, all unused.
- Remove the translation entries whose English text appears nowhere in the frontend or backend.
- Link the favicon that already exists, so the page stops requesting a missing `favicon.ico`.

## Capabilities

### New Capabilities
- `console-shell`: the addresses the console answers to and what loads with it.

### Modified Capabilities

## Impact

`frontend/src` (route.ts, RunsView.tsx, api.ts, lib.ts, index.css, i18n/pt-BR.ts, i18n/es.ts,
assets), `frontend/public`, `frontend/index.html`, the frontend tests that covered removed code.
No backend change.
