# Design

The one source of visual decisions for the console. A value that is not here is not used.

The identity is the one the owner kept on 2026-10-07: a warm page, white cards, PayPal's blues
and gold, Figtree. What changed is that every scale is closed in `frontend/src/index.css`, and every
control comes from `frontend/src/ui/`.

## Overview

A working console for a person who decides about money. Calm, light, exact. One bar at the top
with four sections, one subject in front of you, one primary action per screen.

## Sections

| Section | Address | Holds |
| :-- | :-- | :-- |
| Decide | `#/decide[/<id>]` | the requests waiting for a person, one at a time |
| History | `#/history`, `/<id>`, `/insights`, `/log` | every request, one request, what they add up to, the signed log |
| Rules | `#/rules[/people \| /try \| /changes \| /map \| /templates \| /<agent>]` | the rules and what they name |
| Agents | `#/agents[/<id>[/test \| /connect]]` | each agent: what it may do alone, a test, how it connects |

The assistant is not a section: it is a panel at the side of whichever one is open (Ctrl+K,
or the button at the bottom right), so it can open a screen and still be there. On a phone
it covers the screen.

Connections (`#/settings`) and the Guide (`#/guide/<topic>`) are under the "…" menu, with the
language and sign-out. On a phone the four sections are a bar at the bottom. An address of the
old console (`#console/...`) is rewritten to where the screen lives now (`shell/route.ts`).

## Colors

Every colour is a token in `frontend/src/index.css`; no other value. `bg-white` is not used.

| Role | Token |
| :-- | :-- |
| Page, tint, surface | `paper`, `wash`, `sheet` |
| Text, lines | `ink`, `muted`, `line` |
| Brand | `brand`, `brand-deep` (primary button, links), `brand-soft` |
| Gold | `gold`, `gold-deep`: the count of waiting requests, the start page's closing button |
| Went through / waiting / blocked or rejected | `mint`, `hold`, `stop`, each with a `-soft` |

A state is never colour alone: `Status` and `Note` carry a mark with it.

## Typography

Figtree for everything read; JetBrains Mono for records (ids, hashes, keys, code). No serif.
Six sizes, and the theme defines no other:

| Class | Size | Use |
| :-- | :-- | :-- |
| `text-xs` | 0.75rem | captions, status, meta |
| `text-sm` | 0.875rem | controls, lists, dense text |
| `text-base` | 1rem | reading text |
| `text-lg` | 1.125rem | a section heading, a lead |
| `text-title` | 1.5rem | every page title; what a waiting request asks |
| `text-display` | clamp up to 3.25rem | the amount of a request; the start page headline |

`.figure` sets heavy, tight, tabular digits on an amount; `.tabular` only aligns digits. No
bracketed font size.

## Shapes, elevation

Three radii: `rounded-sm` (0.5rem, controls), `rounded-md` (0.75rem, buttons and notes),
`rounded-lg` (1rem, cards). Pills use `rounded-full`. Two shadows: `shadow-card` (a card at
rest) and `shadow-overlay` (menus, dialogs, tooltips, the unsaved bar).

A card never holds a card. Inside one, parts are set apart by a line (`Section`, a divided
list), a tinted foot (`bg-wash`) or a `Note`.

## Motion

From `emil-design-eng`. Durations `--duration-fast` 150ms, `--duration-base` 200ms,
`--duration-slow` 240ms; easing `--ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`).

- Only `transform` and `opacity` move. Never `transition: all`, never from `scale(0)`,
  never `ease-in`.
- Nothing moves in answer to a key: J/K, A/R and switching a tab change the screen at once.
- `.pressable`: anything pressed scales to 0.97. Hover styles only where a pointer hovers.
- `.pop`: menus, tooltips and popovers grow from what opened them and leave faster than they
  came. The second tooltip in a row is instant.
- `.dialog`, `.veil`: a dialog grows from its middle; on a phone it is a sheet from the bottom.
- `.arrive`: what changes while you watch (the result of a request, the unsaved bar).
- `.skeleton`, `.spinner`: something is on its way.
- `.aura`: a ring of `brand`, `gold` and `brand-deep` around what a model is asked through
  (the assistant's card, its button, its mark). It stands still, and turns only while the
  model is working (`data-busy`). Added on 2026-10-10 because the assistant read as one
  more form field; it is the one place a gradient is used, and it uses no new colour.
- `.pulse`: the microphone while it listens.
- Under `prefers-reduced-motion` fades stay and travel goes; the start page's example does
  not play by itself.

## Components

All in `frontend/src/ui/`, exported from `frontend/src/ui/index.ts`. A screen that needs a control it cannot find
there adds it there first. `#/_kit` shows every one in every state, with usual and worst-case
content.

| Primitive | Notes |
| :-- | :-- |
| `Button` (`primary`, `secondary`, `danger`, `ghost`; `sm`, `md`, `lg`), `IconButton`, `TextLink` | one `primary` per screen; `loading` keeps the width and takes no second press |
| `Field`, `Input`, `Textarea`, `Select`, `Checkbox` | a control always has a visible name; help and error are wired to it |
| `Tabs`, `Filter` | tabs are the views of a page (arrow keys); a filter is pills over a list |
| `Dialog`, `ConfirmDialog` | focus goes in and comes back; a confirm starts on the way out |
| `Menu`, `Tooltip`, `Hint` | a hint opens on a press, so it works under a finger |
| `Status`, `Note` | a state in a word; a fact that stands out |
| `Page`, `PageHeader`, `Card`, `Section`, `Facts`, `Fact` | the layout of every screen |
| `Async`, `Skeleton`, `SkeletonRows`, `EmptyState`, `ErrorState` | the four states of anything loaded |
| `CodeBlock`, `CopyButton`, `Mono`, `Money`, `Time`, `Table`, `Meter` | records and figures |
| `toast` | done, error, and undo for what was just removed |

The decision card is the pattern for anything that asks for an answer: who wants what, the
amount, why it stopped and what stands out, everything on record, then a tinted foot with the
lesser answer on the left and the primary one, wider, on the right. Every answer takes a second
step that says what it will do; focus starts on Back.

## Data and text

- What the server says is asked once and shared (`frontend/src/data/queries.ts`); the audit stream
  says when to ask again. Every screen draws loading, failed, empty and loaded.
- What a screen says is a key in `frontend/src/i18n/en.ts` and `pt-BR.ts`; the compiler refuses a key
  one of them lacks. Sentences that arrive in English, from the server and from `frontend/src/core`,
  go through `tr` and the phrase table; `i18n/phrases.test.ts` fails when one has no entry.
- One name per thing (`docs/audit/04-decisoes.md`): request, budget, Rejected for a person's
  no and Blocked for the rules', "Waiting for you".

## Do's and Don'ts

- Do say what will happen before the button that does it.
- Do show what PayPal reports and what the agent read in different places, labelled.
- Do ask before what cannot be taken back, or offer to undo it.
- Do make every layout hold at 390px with the worst content: long names, long amounts, text
  with no spaces. A grid's children take `min-w-0`.
- Don't add a size, radius, shadow, duration or colour. Change this file first, with a reason.
- Don't hide an action until a pointer is over it.
- Don't keep the old version of anything a change replaces.
