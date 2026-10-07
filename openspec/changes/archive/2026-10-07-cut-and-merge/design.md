## Context

Findings E-02 and C-05 of the audit. This change only deletes; it prepares the ground for
`main-journey`.

## Decisions

- Each kind of removal is its own commit, so any one can be brought back with
  `git checkout <hash>^ -- <paths>`.
- Translation entries are removed by `docs/audit/evidence/orfas.py`, which searches the whole
  frontend and the backend (labels and rule reasons originate there) and normalises whitespace,
  because JSX text wraps across lines in the source. Patterns are not touched.
- A test goes only with the code it covers.

## Risks

- A translation entry built at run time could look unused. Mitigation: after removal, walk every
  screen in Portuguese and Spanish (`capture.cjs`) and look for English text.
