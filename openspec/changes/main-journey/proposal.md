## Why

The console never chose whom it serves, and its decision screen was designed as a demonstration.
One unmodified key approves a payment with no confirmation (A-01); approving takes one click and
rejecting three (A-02); the fact that decides a request sits two clicks behind the button (B-01);
the screen says neither what will happen nor what happened (B-02, F-02); the same request can be
answered on three screens in two layouts (D-01); the console opens on a welcome inside "Test"
(F-01). The owner decided the console is for the person who approves.

## What Changes

- The console always opens on the inbox. The welcome screen is removed; a first visit gets the
  explanation and an example to run inside the empty inbox. **BREAKING**: `#console/intro` goes.
- Approving and rejecting take the same two steps. The second step states the effect (amount,
  recipient, PayPal), the world (simulated or Sandbox) and that it cannot be undone. The `A` and
  `R` keys only open that step.
- After an answer the inbox says what was done and offers the proof.
- What stands out about a request (the same amount approved for the same party moments ago) is
  shown on the card. Ready-made reasons gain "duplicate" and "over the budget".
- One place to decide: Activity shows a waiting request read-only with the way to the inbox. The
  old approval cards lose their buttons.
- A person's rejection is labelled "Rejected", not "Blocked". A request has one title in the
  inbox and in Activity. Activity shows the date of anything not from today.
- The start page says whom the product is for and names PayPal.
- Design tokens for type, radius, shadow and duration, and the primitives these screens need
  (`PageHeader`, `Tabs`, `TextLink`, `Field`, `Input`, `Select`, `Brand`), are introduced with
  the screens that use them: shell, inbox, decision. Those screens end with no hand-built control.

## Capabilities

### New Capabilities
- `deciding-a-request`: how a waiting request is presented, answered and confirmed.
- `opening-the-console`: where the console opens and what a first visit sees.

### Modified Capabilities
- `console-shell`: `#console/intro` is retired.

## Impact

`frontend/src` (App, Sidebar, InboxView, DecisionPanel, Decide, RunFocus, RunsView, RunDetail,
ToolkitRunDetail, Landing, Intro removed, lib, ui, index.css, route, i18n), README, the guide,
`docs/roteiro-video.md`, `docs/devpost-draft.md`. No change to decision logic in the backend.
