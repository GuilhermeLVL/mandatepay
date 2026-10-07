## 1. Dead files and code

- [x] 1.1 Delete `App.css`, `src/assets/hero.png`, `react.svg`, `vite.svg`, `public/icons.svg`
- [x] 1.2 Remove the `approvals` mode from `RunsView` and its caller's `mode` prop
- [x] 1.3 Remove the old address aliases from `route.ts` and their test
- [x] 1.4 Remove `api.health`, `api.audit`, `pipelineProgress` (with its test) and `.track-fill`
- [x] 1.5 Link `favicon.svg` in `index.html`

## 2. Translations

- [x] 2.1 Remove orphan entries from `pt-BR.ts` and `es.ts` with `orfas.py --remove`
- [x] 2.2 Check the console in Portuguese for text left in English

## 3. Sweep

- [x] 3.1 Tests, lint and build pass; scoreboard measured again; no reference to a removed name
