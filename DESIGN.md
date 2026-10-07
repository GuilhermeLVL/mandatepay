# Design

The one source of visual decisions for the console. A value that is not here is not used. This
is the target system, written on 2026-10-07 from the audit in `docs/audit/`; the scales below
(type, radius, shadow, weight) hold on every screen since 2026-10-07; the shared controls are
adopted screen by screen (state in `docs/audit/05-relatorio-final.md`).

## Overview

A working console for a person who decides about money. Calm, light, exact. One shell, one
accent, one primary action per screen. The serif appears only at two moments: the start page,
and the line that says how a request ended.

## Colors

Unchanged. Every colour comes from the tokens in `frontend/src/index.css`; no other value.

| Role | Token | Use |
| :-- | :-- | :-- |
| Page | `paper` | background of working screens |
| Surface | `sheet` | cards, inputs, the side bar |
| Text | `ink`, `muted` | body and secondary text |
| Lines | `line` | borders and dividers |
| Brand | `brand`, `brand-deep`, `brand-soft` | links, selection, the primary button |
| Decision | `gold`, `gold-deep` | the one button that commits money |
| Went through | `mint`, `mint-soft` | |
| Waiting | `hold`, `hold-soft` | |
| Blocked or rejected | `stop`, `stop-soft` | |

`bg-white` is not used; the surface is `bg-sheet`.

## Typography

Figtree for everything a person works with. Instrument Serif only through `.display`.
JetBrains Mono for records: hashes, ids, signatures, code.

| Step | Class | Size | Use |
| :-- | :-- | :-- | :-- |
| Note | `text-xs` | 0.75rem | captions, pills, meta |
| Body small | `text-sm` | 0.875rem | controls, lists, dense text |
| Body | `text-base` | 1rem | reading text |
| Lead | `text-lg` | 1.125rem | the sentence under a title |
| Title | `.title` | `--text-title` | every page title in the console |
| Display | `.display` | `--text-display` | start page headline; how a request ended |
| Figure | `.figure` | `--text-figure` | the amount of the request being decided |

Six sizes plus the figure. No other `text-*` step and no bracketed font size. Weights: 400, 600,
800. Headings inside a page are `text-base font-semibold` or `text-lg font-semibold`.

## Layout

- Shell: side bar on the left from `lg`, along the bottom below it; the world strip on top.
- Page: `PageHeader` (eyebrow, title, optional lead, optional actions) then content in one
  column up to `max-w-5xl`, or a list beside a detail up to `max-w-7xl`.
- Spacing follows the Tailwind scale; sections are separated by `mt-8`, items by `gap-3`.
- Reading width is `max-w-prose` (65ch) or `max-w-xl`. A bracketed `ch` width is allowed only
  to set the measure of a headline (up to 22ch).
- A card is never placed inside a card. A second level is a divider or a tinted row.

## Shapes

| Token | Class | Use |
| :-- | :-- | :-- |
| `--radius-control` | `rounded-lg` (0.5rem) | inputs, selects, small boxes |
| `--radius-card` | `rounded-2xl` (1rem) | cards, panels, drawers |
| pill | `rounded-full` | buttons, pills, tabs, badges |

Three radii. No other `rounded-*` step and no bracketed radius.

## Elevation

| Token | Class | Use |
| :-- | :-- | :-- |
| `--shadow-lift` | `shadow-lift` | a selected tab, a card that reacts to hover |
| `--shadow-overlay` | `shadow-overlay` | drawers, tooltips, anything above the page |

Cards rest flat with a 1px `line` border. Two shadows, no bracketed shadow.

## Motion

| Token | Value | Use |
| :-- | :-- | :-- |
| `--duration-fast` | 150ms | hover, press, colour |
| `--duration-base` | 240ms | entering content, tabs, drawers |
| `--duration-slow` | 400ms | the path of a request, a result arriving |

Easing is `--ease-out`. Looping motion only where something is live (a request waiting). Under
`prefers-reduced-motion` movement becomes a fade and loops stop.

## Components

All in `frontend/src/ui.tsx`. A screen on this system has no hand-built control.

| Primitive | Variants | Notes |
| :-- | :-- | :-- |
| `Button` | `primary`, `approve`, `danger`, `quiet`; size `md`, `lg` | one `primary` or `approve` per screen |
| `TextLink` | — | `text-brand-deep`, underline on hover; one colour direction |
| `Input`, `Select` | — | `rounded-lg border-line bg-sheet px-3 py-2 text-sm`; a labelled `Field` and a `Textarea` are added when the forms in Rules and Test are moved |
| `Tabs` | `line`, `pill` | `line` for the views of a page, `pill` for a filter |
| `PageHeader` | — | eyebrow, `.title`, lead, actions |
| `Sheet`, `Pill`, `Meter`, `Drawer`, `Hint`, `Glyph` | as today | |
| `Brand` | size `sm`, `md` | the mark, drawn once |

Raw `<button>` is allowed only inside `ui.tsx`, for a whole-row target in a list, for the
ready-made reasons of a rejection (toggle chips) and for an icon-only dismiss.

## Do's and Don'ts

- Do say what will happen before the button that does it.
- Do show what PayPal reports and what the agent read in different places, labelled.
- Do keep one name per thing (`docs/audit/04-decisoes.md`, glossary).
- Don't add a size, radius, shadow, duration or colour. Change this file first, with a reason.
- Don't keep the old version of anything a change replaces.
- Don't take a style recommendation from a tool or a reference unless it is already here.
