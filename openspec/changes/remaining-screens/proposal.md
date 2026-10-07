## Why

After `main-journey` the shell, the inbox and the decision are on one design system, and Test,
Activity, Rules, Setup, Guide and the audit log are not. Two reviewers with no context named
exactly those screens as "another product" (E-01).

## What Changes

- Every remaining screen gets the same page header, tabs, fields, links and cards from `ui.tsx`,
  one at a time; a screen is fully moved or not touched.
- "Start over" leaves the tabs of Rules and becomes an action with a confirmation at its end.
- The four-step bar stops marking "Decide" as done for a request that never stopped (D-04).
- "Waiting on others" exists only when sign-in is on (C-02).
- Raw identifiers shown to the person deciding get words (F-03).
- README stops promising payment rules the editor does not offer (C-03); the guide stops saying
  a button turns the bar green (C-04).
- The glossary reaches every screen, in three languages.

## Capabilities

### New Capabilities
- `one-design-system`: the closed scales and the primitives every screen is built from.

### Modified Capabilities

## Impact

`frontend/src` (TestView, TaskLauncher, RealTest, CaseBuilder, RunFocus, RunsView, RunDetail,
ToolkitRunDetail, AuditView, RulesView, RoutingEditor, MandatesView, SelfTest, WhatIf, SetupView,
LearnView, guide.ts, i18n), guide screenshots, README, `docs/roteiro-video.md`.
