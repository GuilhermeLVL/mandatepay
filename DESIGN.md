# Design

> This file describes `frontend/`. The rebuilt console in `frontend-v2/` follows
> `frontend-v2/DESIGN.md`, which takes this file's place when that console does.

The one source of visual decisions for the console. A value that is not here is not used. It
describes the interface as it is since the owner chose the "one decision at a time" direction on
2026-10-07 (the three directions considered are in `design/v3/`).

## Overview

A working console for a person who decides about money. Calm, light, exact. One bar at the top,
one white card in front of you on a warm page, one primary action per screen. One typeface for
everything read, from the start page to a card.

## Colors

Every colour comes from the tokens in `frontend/src/index.css`; no other value.

| Role | Token | Use |
| :-- | :-- | :-- |
| Page | `paper` | the warm background of every screen, the start page included |
| Surface | `sheet` | cards, inputs, the section that is on in the top bar |
| Tint | `wash` | the foot of a card where the answer is given; a value inside a sentence |
| Text | `ink`, `muted` | body and secondary text |
| Lines | `line` | dividers inside a card, the border of a control |
| Brand | `brand`, `brand-deep`, `brand-soft` | links, selection, the primary button (`brand-deep`) |
| Gold | `gold`, `gold-deep` | the count of waiting requests; the one button on the start page's closing band |
| Went through | `mint`, `mint-soft` | |
| Waiting | `hold`, `hold-soft` | |
| Blocked or rejected | `stop`, `stop-soft` | |

`bg-white` is not used; the surface is `bg-sheet`. Checkboxes take `brand-deep`.

## Typography

Figtree for everything a person reads. JetBrains Mono for records: hashes, ids, signatures,
code. There is no serif.

| Step | Class | Size | Use |
| :-- | :-- | :-- | :-- |
| Note | `text-xs` | 0.75rem | captions, pills, meta |
| Body small | `text-sm` | 0.875rem | controls, lists, dense text |
| Body | `text-base` | 1rem | reading text |
| Lead | `text-lg` | 1.125rem | a rule written as a sentence; a card heading |
| Emphasis | `text-xl` | 1.25rem | an amount beside its request; the name in the rule editor |
| Title | `.title text-title` | 1.625rem | every page title; what a waiting request asks; how one ended |
| Display | `.title text-display` | clamp, up to 3.5rem | the start page headline only |

`.figure` is not a size: it sets tabular, tight digits on an amount at whatever step it sits.
No other `text-*` step and no bracketed font size. Weights: 400, 600 (`font-semibold`), 700
(`font-bold`, headings and buttons), 800 (`.title`, `.figure`). A page title is a short name
("Rules"), with one sentence under it; sentences are not titles.

## Layout

- Shell: `TopBar` with the brand, the five sections as a pill bar (Decide, History, Rules,
  Agents, Test), and at the right the world the server is in, the connection link, the guide
  and the language. Below `lg` the sections drop to a second row.
- Page: `PageHeader` (title, optional lead, optional actions), then content in one column:
  `max-w-3xl` for a request in front of you, `max-w-4xl` for everything else, `max-w-6xl` for
  the start page.
- A list is a column of rows, each its own rounded surface; what a row opens gets the page to
  itself, with a link back. There is no list beside a detail.
- Spacing follows the Tailwind scale. Reading width is `max-w-prose`.
- A card is never placed inside a card. A second level is a divider, a tinted foot or a row.

## Shapes

| Class | Radius | Use |
| :-- | :-- | :-- |
| `rounded-lg` | 0.5rem | inputs, selects, a condition or a value inside a sentence |
| `rounded-xl` | 0.75rem | buttons, and choices that behave like buttons |
| `rounded-2xl` | 1rem | cards, rows of a list, code blocks |
| `rounded-full` | pill | the section bar, pills, badges, the marks of the queue, a `Glyph` |

Four radii. No other `rounded-*` step and no bracketed radius.

## Elevation

| Token | Class | Use |
| :-- | :-- | :-- |
| `--shadow-card` | `shadow-card` | a card at rest (`Sheet`); a row under the pointer |
| `--shadow-lift` | `shadow-lift` | the section that is on in the top bar |
| `--shadow-overlay` | `shadow-overlay` | drawers, tooltips, a bar that floats over the page |

Cards have no border: the white surface and a soft shadow set them off the warm page. Rows of a
list rest flat.

## Motion

| Token | Value | Use |
| :-- | :-- | :-- |
| `--duration-fast` | 150ms | hover, press, colour |
| `--duration-base` | 240ms | the pill of the top bar, the marks of the queue, a row rising |
| `--duration-slow` | 400ms | a request dealt in front of you, the mark of a result being drawn |

Easing is `--ease-out`. Named movements, each used for one thing: `.view` (a screen arriving),
`.deal` (the request put in front of you), `.enter` (items of a list, in order), `.row` and
`.lift` (answering the pointer), `.nav-pill`, `.pip`, `.draw`, `.pop` (a count that changed).
Looping motion only where something is live. Under `prefers-reduced-motion` movement becomes a
fade and loops stop.

## Components

All in `frontend/src/ui.tsx`. A screen has no hand-built control.

| Primitive | Variants | Notes |
| :-- | :-- | :-- |
| `Button` | `primary`, `quiet`, `danger`, `gold`; size `md`, `lg` | one `primary` per screen; `gold` only on the start page |
| `TextLink` | — | `text-brand-deep`, underline on hover |
| `Input`, `Select` | — | the look in `styles.ts` (`control`) |
| `Tabs` | `line`, `pill` | `line` for the views of a page, `pill` for a filter or a small switch |
| `PageHeader` | — | `.title`, lead, actions |
| `Sheet` | — | the card: `rounded-2xl bg-sheet shadow-card` |
| `Pill`, `Meter`, `Drawer`, `Hint`, `Glyph`, `Brand` | | |

The decision card is the pattern for anything that asks for an answer: who wants what, the
amount beside it, why it stopped, then a tinted foot with the lesser answer on the left and the
primary one, wider, on the right. Both answers take a second step.

Raw `<button>` is allowed only inside `ui.tsx`, for a whole-row target in a list, for a choice
among a few (the outcome of a rule, a preset) and for an icon-only action.

## Do's and Don'ts

- Do say what will happen before the button that does it.
- Do show what PayPal reports and what the agent read in different places, labelled.
- Do keep the three outcomes under the same names and colours everywhere: went through alone,
  waits for a person, blocked.
- Do keep one name per thing (`docs/audit/04-decisoes.md`, glossary).
- Don't add a size, radius, shadow, duration or colour. Change this file first, with a reason.
- Don't keep the old version of anything a change replaces.
- Don't take a style recommendation from a tool or a reference unless it is already here.
