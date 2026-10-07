## Why

The audit covered states and accessibility by code reading and narrow captures only. Known gaps:
a fixed four-column path at every width, tables without horizontal scroll, thirteen components
with no responsive variant (H-01); an endless animation on the start page and transitions outside
the reduced-motion rules (G-01).

## What Changes

- Empty, loading and error states for every list and panel, with the backend down included.
- The main journey usable by keyboard alone, with visible focus and no accidental action.
- Contrast at WCAG 2.1 AA for text and controls.
- No horizontal page scroll at 390px; the path of a request stacks.
- Motion uses the three duration tokens; loops stop and movement fades under reduced motion.

## Capabilities

### New Capabilities
- `states-and-access`: what every screen shows when empty, loading or failing, and how it is
  used by keyboard and at small widths.

### Modified Capabilities

## Impact

`frontend/src` broadly, `index.css`. No backend change.
