## Context

Findings A-01, A-02, B-01, B-02, B-03, D-01, D-05, F-01 and F-02 in `docs/audit/02-achados.md`.
The owner chose the audience "who approves, plus a demonstration".

## Decisions

- **Symmetric two-step answer in `Decide.tsx`.** The first step only records which answer; the
  second states the effect and commits. The keyboard shortcuts keep working because they click
  the first-step buttons, which no longer send anything. Rejected alternative: a browser
  `confirm()` dialog, which cannot state the facts in the product's own words or be translated.
- **The effect sentence is built by `DecisionPanel`** from the same facts it already shows, and
  the world comes from a small `WorldContext` set once in `App`, so no prop is threaded through.
- **`RunDetail` and `ToolkitRunDetail` never decide.** They lose the `decide` prop and gain
  `onDecide`, which Activity uses to open the request in the inbox.
- **The welcome becomes a state of the inbox** (`FirstVisit.tsx`), shown only with clean storage
  and no request ever run. The `intro` view and `Intro.tsx` are removed.
- **Shared naming lives in `lib.ts`**: `requestTitle`, `requestParty`, `requestAmount`,
  `statusOf`, `when`, `sameAmountBefore`, each with a unit test.
- **Tokens and primitives arrive with the screens that use them**: `--text-title`,
  `--text-display`, `--text-figure`, `--shadow-lift`, `--shadow-overlay`, three durations;
  `PageHeader`, `Tabs`, `TextLink`, `Field`, `Input`, `Select`, `Brand`, and a `size` on `Button`.

## Risks

- The run screen under Test still uses its own headline sizes; it is moved in
  `remaining-screens`. Until then two display sizes coexist there.
- The duplicate warning compares amounts in this server's own history only.
