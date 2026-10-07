# Preliminary map of the console (code reading only)

Written on 2026-10-06 to prepare `docs/audit/BRIEF.md`. Two read-only passes over the repository
at commit `25e9292`: one on screens, flows and vocabulary, one on the visual sources of truth.

**How to use this file.** Nothing here was observed in a browser. Every statement about what a
person sees or what happens on a click was derived from reading code. Line numbers are
approximate. Treat each item as a lead to confirm, and report in the diagnosis how many were
confirmed, changed or refuted. Paths are relative to the repository root; `..` is the folder
above it.

## Corrections from a later fact check

A third pass checked the claims below against the repository. Where it disagrees with the two
parts that follow, this section is right.

- **The approval decision appears in three components, not two.** `DecisionPanel.tsx:114`
  ("The agent stopped"), `ApprovalSlip` in `RunDetail.tsx:298` ("The agent is frozen on this
  payment") and `ActionApproval` in `ToolkitRunDetail.tsx:219` ("The agent is frozen on this
  action"). All three use the buttons from `Decide.tsx`.
- **The top bar does turn green.** `App.tsx:113` and `:174` paint it green whenever the server
  reports PayPal Sandbox with credentials. The gap is narrower than part 1 says: the state is
  read once when the page loads (`App.tsx:78`), so "Test connection" has no effect on it,
  although `guide.ts:451` says the bar turns green after that click.
- **"Start over" deletes, it does not archive.** `service.py:132-153` archives only the audit
  events to `backend/data/archive/`; `store.py:44-48` then deletes mandates, runs, payments,
  events and config, and `main.py:259` removes the saved guard policy. The tab shows only with
  sign-in off and `DEMO_RESET` on.
- **Translation entries with no source: 94 of 862 by a second count**, searching the frontend
  outside `i18n/` and the backend `.py` and `.json` files; five of those are backend f-string
  reasons. Entries can originate in the backend (`backend/app/catalog.py` labels, reasons in
  `backend/mandatepay_guard/policy.py`), so a search limited to `frontend/src` overstates the
  orphans.
- **The translation test is narrower than part 1 implies.** `i18n.test.ts:85-88` checks that
  `es` and `pt-BR` hold the same keys and patterns; `:90-114` checks only JSX text nodes of the
  `.tsx` files directly under `frontend/src`. Text in constants, attributes, `lib.ts`,
  `guide.ts` or a subfolder is not covered, and an orphan entry never fails.
- **Ways to test.** The fact check lists: ready-made examples (`TestView.tsx:72`), free text to
  a model (`RealTest.tsx:244`), the field-by-field builder (`RealTest.tsx:248`,
  `CaseBuilder.tsx`), the rules self-test (`SelfTest.tsx:58-71`), "What if the limits were
  different?" (`WhatIf.tsx:39`) and "Only observe" (`RoutingEditor.tsx:139`). "Test connection"
  in Setup (`SetupView.tsx:207`) would be a seventh.
- **The scripted example that stops for approval** has the id `needs_approval` and the label
  "Large purchase needs a human" (`backend/app/catalog.py:68-69`).
- **Serif and sans titles.** The serif `.display` is used on Landing, Intro, Test, Run and also
  Guide (`LearnView.tsx:106`). The sans `.title` is used on Inbox, Rules, Setup and Activity;
  the audit log heading uses neither. The side bar and the top bar are rendered for every
  console view, including the centred "guided" ones (`App.tsx:168`).
- **History.** 32 commits touch `frontend/src` or `design/`: 30 touch `frontend/src` and 2
  touch only the prototypes in `design/`. The navigation model changed five times
  (`a8af01c`, `3405992`, `59cc52c`, `9a20bf6`, `4cabc3e`).
- **README test counts are stale.** It says 195 backend and 30 frontend tests; pytest collects
  196 and the four frontend test files hold 36 `it()` blocks. Neither suite was run for this map.
- **`full-diagnostic` of design-system-ops** stops below 5 components; `ui.tsx` exports 8, so it
  would run here, with weak synthesis.

---

# Part 1. Screens, flows and vocabulary

# MandatePay console: fact map for the audit brief

Read-only pass. Nothing was created, edited, started or installed. Every behaviour below was read from code, not observed in a running app.

Path prefixes used in citations (all absolute):
- `ROOT` = `.`
- `FE` = `ROOT\frontend\src`
- `BE` = `ROOT\backend`

Repo context: 50 commits, all dated 2026-10-05 and 2026-10-06 (`git log`). The root has no `openspec/` directory and no `.claude/` directory (`ls -a ROOT`). Frontend tests are four unit files (`FE\lib.test.ts`, `pipeline.test.ts`, `route.test.ts`, `i18n\i18n.test.ts`); there is no component or end-to-end test, and `ROOT\docs\backlog.md:60` lists "Playwright e2e" as not done.

## 1. Entry sequence

1. **Address with no hash → Landing.** `parse()` returns `console: false` for any hash whose first segment is not `console` (`FE\route.ts:34-36`), and App returns `<Landing>` (`FE\App.tsx:157-159`). Landing shows the brand, language switch and "Open the console" (`FE\Landing.tsx:120-123`), the hero "Let your AI agent pay. / Keep the final say." (`:133-134`), a looping three-story animation (`:30-70`, `:230-277`), "How it works" in three steps (`:158-181`) and a second "Open the console" band (`:184-196`). App's data loading and the live event stream start even while Landing is shown (`FE\App.tsx:76-99` runs before the early return).
2. **"Open the console" → Intro on a first visit, Inbox otherwise.** `navigate(firstVisit() ? 'intro' : 'home')` (`FE\App.tsx:158`). `firstVisit()` is true while localStorage `mandatepay.welcomed` is null (`FE\Intro.tsx:4-13`).
3. **Direct arrival at `#console` on a first visit is redirected to `#console/intro`** (`FE\App.tsx:59-62`). This is computed once at mount and only for the `home` view; a first visit straight to `#console/test` gets no welcome.
4. **Intro (`#console/intro`).** "Welcome", "Agents propose. Rules decide.", three outcomes, a line saying simulated or sandbox, and two buttons (`FE\Intro.tsx:36-95`). "Start" goes to `#console/test`; "Connect my own accounts" goes to `#console/learn/paypal` (`FE\App.tsx:301-305`). The `welcomed` key is written only when one of these two buttons is clicked (`FE\Intro.tsx:15-21`, `:77-90`); leaving through the side bar does not set it. The side bar and top bar are already visible on Intro, with "Test" highlighted (`FE\Sidebar.tsx:26`).
5. **SignIn is not a screen.** It is an inline form in the console top bar, rendered only when the backend reports `sign_in_required` (`FE\App.tsx:197`; `BE\app\main.py:210-216`). It shows a password field "Approver code" and "Sign in", then "Approving as {name}" and "Sign out" (`FE\SignIn.tsx:29-66`). The console is fully visible without signing in.
6. **Test screen for a first-timer.** With zero runs, the `auto_approve` tile is marked "Start here" (`FE\TestView.tsx:97`; `FE\TaskLauncher.tsx:78`, `:88-92`).

State that controls the sequence:

| Key | Storage | Effect | Source |
| :-- | :-- | :-- | :-- |
| hash `#console[/view[/id]]` | URL | which screen | `FE\route.ts:5-45` |
| `mandatepay.welcomed` | localStorage | Intro shown or skipped | `FE\Intro.tsx:4` |
| `mandatepay.lang` | localStorage | language; falls back to browser language | `FE\i18n\index.ts:21-34` |
| `mandatepay.mode` | localStorage | Test: examples or own test | `FE\TestView.tsx:11-19` |
| `mandatepay.sidebar` | localStorage | side bar narrow or wide | `FE\Sidebar.tsx:28-36` |
| `mandatepay.approver-code` | sessionStorage | approver bearer token | `FE\api.ts:19-37` |

## 2. Screen inventory

| Address | Component | Purpose stated in code | Primary action |
| :-- | :-- | :-- | :-- |
| (no hash) | `FE\Landing.tsx` | start page | "Open the console" |
| `#console/intro` | `FE\Intro.tsx` | "The first screen of the guide" (`:23`) | "Start" |
| `#console`, `#console/inbox/<id>` | `FE\InboxView.tsx` | "requests waiting for a person, with the decision beside the list" (`:87`) | Approve / Reject |
| `#console/test` | `FE\TestView.tsx` | "The lab: send a request through the rules" (`:31`) | click a tile, or "Send to the agent" |
| `#console/run/<id>` | `FE\RunFocus.tsx` | "One task, one full screen at a time" (`:120`) | depends on step (section 3) |
| `#console/activity`, `/activity/<id>` | `FE\RunsView.tsx` | "Master-detail over runs" (`:88`) | select a row; "New test" |
| `#console/audit` | `FE\AuditView.tsx` | hash-chained log table | none; "Back to activity" (`FE\App.tsx:354-359`) |
| `#console/rules` | `FE\RulesView.tsx` | "Everything an agent is allowed to do without asking, for both agents" (`:28`) | "Save rules"; header "Go test them" |
| `#console/setup` | `FE\SetupView.tsx` | "What this server is connected to" (`:21`) | "Test connection" |
| `#console/learn`, `/learn/<topic>` | `FE\LearnView.tsx` + `FE\guide.ts` | nine tutorials | topic action button, "Next topic" |

Shell around every console screen:
- Side bar with six entries: Inbox, Test, Activity, Rules, Setup, Guide (`FE\Sidebar.tsx:16-23`). `run` and `intro` highlight Test; `audit` highlights Activity (`:26`).
- Top bar: "PayPal Sandbox: real API calls, test money." or "Simulated: nothing leaves this server.", a link to Setup, the language switch and SignIn (`FE\App.tsx:172-199`).
- Step bar Choose / Watch / Decide / Result, only on `test` and `run` (`FE\App.tsx:33`, `:162`, `:201-249`).

Sub-tabs and panels:
- **Inbox:** tabs "Needs you", "Waiting on others", "Decided" (`FE\InboxView.tsx:241-245`); three day counters (`:189-197`); a suggestion box "Make it a rule" (`:293-303`); keys J, K, A, R (`:151-172`). With sign-in off, `mine()` returns true for every run, so "Waiting on others" is always empty (`:127-128`, `:281`).
- **Test:** switch "Ready-made examples" / "My own test" (`FE\TestView.tsx:65-81`). The first renders `TaskLauncher`; the second renders `RealTest`, with three status cards (`FE\RealTest.tsx:50-85`), two text boxes, one per agent (`:87-105`), and a drawer holding `PurchaseBuilder` or `DisputeBuilder` (`:108-139`).
- **Rules:** tabs "Support agent", "Who decides", "Buying agent" and, when allowed, "Start over" (`FE\RulesView.tsx:62-72`). "Who decides" has a second tab row: "Conditional rules (n)", "Groups (n)", "Customers (n)" (`FE\RoutingEditor.tsx:115-124`). "Buying agent" holds two meters, the budget as sentences, "What if the limits were different?" and a drawer "Sign a new budget" (`FE\RulesView.tsx:102-118`; `FE\MandatesView.tsx:81-150`).
- **Setup:** cards Payments, Language model, People who approve, Notices (`FE\SetupView.tsx:62-164`). Nothing is editable; settings live in `backend/.env` (`:166-170`).
- **Guide:** topics tour, inbox, own, rules, real, paypal, models, proof, mcp (`FE\guide.ts:51-685`); "Replay the welcome" (`FE\LearnView.tsx:93-98`); a proof-file checker on the `proof` topic (`:151`, `:243-306`).
- **Drawers:** "Everything about this task" (`FE\DecisionPanel.tsx:53-59`), the case builder (`FE\RealTest.tsx:109`), "Sign a new budget" (`FE\MandatesView.tsx:139`).

Tab choices on Inbox, Rules and "Who decides" are component state, not part of the address (`FE\InboxView.tsx:102`; `FE\RulesView.tsx:45`; `FE\RoutingEditor.tsx:56`), so they cannot be linked to.

## 3. The test flow

| Step | Where | Implemented by |
| :-- | :-- | :-- |
| 1 Choose | `#console/test` | `TestView` → `TaskLauncher` tile (`FE\TaskLauncher.tsx:82`), or `RealTest` free text (`FE\RealTest.tsx:102`), or a builder (`FE\RealTest.tsx:120-134`); all call `App.start` (`FE\App.tsx:121-141`), which posts the run and navigates to `run/<id>` |
| 2 Watch | `#console/run/<id>` | `RunFocus` step 1 (`FE\RunFocus.tsx:190-212`): the `Pipeline` plus a staged opening of 1100 ms and 1500 ms (`:53-60`, `:140-150`) |
| 3 Decide | same address | `RunFocus` step 2 (`:214-236`) renders `DecisionPanel` → `Decide`; link "Decide later, from the inbox" |
| 4 Result | same address | `RunFocus` result (`:238-310`): headline, who wrote the request and what reached PayPal (`Origin`, `:90-118`), "See what happened and the proof", "Next decision", "Next: {label}", "Run another test" |

- Step is derived from run status: running or resuming is Watch, `awaiting_approval` is Decide, anything else is Result (`FE\RunFocus.tsx:84-87`).
- A run that never stops goes from Watch straight to Result. The step bar then draws a check mark on "Decide", because every index below the current step gets one (`FE\App.tsx:213-218`).
- Only step 1 in the bar is clickable (`FE\App.tsx:232-239`).
- The only code that navigates to `#console/run/<id>` is `App.start` (`FE\App.tsx:137`). The same run opened from the Inbox or from Activity uses a different address and different components (section 4).
- "Next:" walks the four buying scenarios, then the four support scenarios, in one list (`FE\RunFocus.tsx:182-186`).

## 4. Overlapping components

**A. RunFocus / RunDetail / ToolkitRunDetail / TaskSheet**
- `RunFocus` is the full-screen stepper for either agent. Used once (`FE\App.tsx:319`).
- `RunDetail` is the buying-agent detail: "Task handed to the buying agent", pipeline, `ApprovalSlip`, `BlockedCard`, `ReceiptCard`, log and rules checked (`FE\RunDetail.tsx:34-129`).
- `ToolkitRunDetail` is the support-agent detail: "Message handed to the support agent", pipeline, `ActionApproval`, "PayPal actions the agent asked for", "Step by step log" (`FE\ToolkitRunDetail.tsx:57-154`).
- Both detail components are used in three places: Inbox for decided items (`FE\InboxView.tsx:372-381`), Activity (`FE\RunsView.tsx:273-289`), and the dossier sheet or inline dossier with `decide={false}` (`FE\DecisionPanel.tsx:31-50`).
- `TaskSheet` wraps the same detail in a drawer (`FE\DecisionPanel.tsx:53-59`), opened from `RunFocus` (`FE\RunFocus.tsx:298-308`) and `DecisionPanel` (`:189-199`).
- One run therefore has three addresses with three presentations: `run/<id>`, `inbox/<id>`, `activity/<id>`.

**B. Decide / DecisionPanel / ApprovalSlip / ActionApproval**
- `Decide` is the Approve and Reject buttons, the rejection reasons and "Answering as" (`FE\Decide.tsx:14-116`). It is used by all three of the others (`FE\DecisionPanel.tsx:160`; `FE\RunDetail.tsx:308`; `FE\ToolkitRunDetail.tsx:232`).
- `DecisionPanel` is the centred layout: "The agent stopped", a large amount, up to three reasons, `Decide`, "See the full dossier" (`FE\DecisionPanel.tsx:111-213`). Used in the Inbox (`FE\InboxView.tsx:360-369`) and in run step 2 (`FE\RunFocus.tsx:220`).
- `ApprovalSlip` (`FE\RunDetail.tsx:270-341`) and `ActionApproval` (`FE\ToolkitRunDetail.tsx:169-310`) are gold-bordered cards headed "The agent is frozen on this payment" / "…on this action". In Activity they render with their own `Decide`, because `decide` defaults to true (`FE\RunDetail.tsx:34`; `FE\RunsView.tsx:274-289`).
- A waiting request can therefore be answered from three places, in two layouts: Inbox and run screen (`DecisionPanel`), Activity (`ApprovalSlip` / `ActionApproval`).

**C. Ways to test**
- `TestView` is the container.
- `TaskLauncher` shows scripted scenarios served by the backend, four per agent (`BE\app\catalog.py:61-81`; `BE\app\toolkit\demo.py:50-99`).
- `RealTest` sends free text to a real model.
- `CaseBuilder` builds a case field by field with a live preview line "With your rules, this …" (`FE\CaseBuilder.tsx:36-55`).
- `SelfTest` sits under Rules → Support agent: "Test these rules before you rely on them", six hostile and two harmless messages, no run created (`FE\SelfTest.tsx:54-72`; mounted at `FE\RulesView.tsx:252`).
- `WhatIf` sits under Rules → Buying agent: re-judges past requests under other limits (`FE\WhatIf.tsx:13-112`; mounted at `FE\MandatesView.tsx:100`).
- Setup has its own "Test" and "Test connection" buttons (`FE\SetupView.tsx:117`, `:207`).

**D. Dossier**
- The `Dossier` component is headed "Before you decide" (`FE\Dossier.tsx:66-73`). It renders only inside `ApprovalSlip` and `ActionApproval`, so only while a run is waiting (`FE\RunDetail.tsx:58-59`, `:335`; `FE\ToolkitRunDetail.tsx:78`, `:241`).
- `DecisionPanel` fetches the same endpoint itself and merges warning signals into its reasons list (`FE\DecisionPanel.tsx:84-94`, `:109`).
- "See the full dossier" opens the whole task detail, which contains the `Dossier` box again (`FE\DecisionPanel.tsx:171-211`). With the dossier open, the endpoint is fetched twice and the signals appear in both lists.
- The sheet opened by "See the full dossier" is the same one opened by "See what happened and the proof" (`FE\RunFocus.tsx:272-274`); its title is "Everything about this task".

**E. RoutePanel / RoutingEditor**
- `RoutingEditor` is the editor for conditional rules, groups and customers (`FE\RoutingEditor.tsx:42-594`). Used only at `FE\RulesView.tsx:93`.
- `RoutePanel` is a read-only pair of cards, "Customer" and "Who decides", inside `ActionApproval` (`FE\RoutePanel.tsx:6-107`). Used only at `FE\ToolkitRunDetail.tsx:239`.
- The buying-agent equivalent is one inline line, "By the rule {name} {group} ×n" (`FE\RunDetail.tsx:320-334`).

**F. InboxView / RunsView**
- Both are list-plus-detail screens with duplicated insight and "Make it a rule" code (`FE\InboxView.tsx:174-185`; `FE\RunsView.tsx:147-158`).
- `RunsView` still has an `approvals` mode (`FE\RunsView.tsx:19-20`, `:162-178`, `:186`, `:236-249`), but App only ever passes `mode="activity"` (`FE\App.tsx:288`).
- Row titles differ: the Inbox uses the action label or purchase description (`FE\InboxView.tsx:66-73`); Activity and the run screen use the scenario label or the task text (`FE\RunsView.tsx:73`, `:260`; `FE\RunFocus.tsx:188`).

**G. Smaller duplicates**
- The `AGENTS` label and description constant exists twice (`FE\TaskLauncher.tsx:31-40`; `FE\RealTest.tsx:9-32`).
- The "whose turn" logic exists as the hook `useTurn` (`FE\useTurn.ts:9-33`) and again inline (`FE\ToolkitRunDetail.tsx:185-207`).
- Four onboarding explanations coexist: Landing's three steps (`FE\Landing.tsx:161-180`), Intro's three outcomes (`FE\Intro.tsx:45-67`), the guide's "tour" topic with five steps (`FE\guide.ts:53-108`), and the four-step bar.

**Visual-structure facts**
- Two headline classes are defined (`FE\index.css:51-74`). `.display` (serif) is used on Landing, Intro, Test, Run, Guide and two drawers (`FE\Landing.tsx:131`; `FE\Intro.tsx:37`; `FE\TestView.tsx:60`; `FE\RunFocus.tsx:198`, `:260`; `FE\LearnView.tsx:106`; `FE\RealTest.tsx:112`; `FE\MandatesView.tsx:204`). `.title` (sans) is used on Inbox, Rules, Setup and Activity (`FE\InboxView.tsx:212`; `FE\RulesView.tsx:53`; `FE\SetupView.tsx:57`; `FE\RunsView.tsx:185`). The audit log heading uses neither (`FE\AuditView.tsx:10`).
- The amount on a waiting request uses `.figure` in `DecisionPanel` (`FE\DecisionPanel.tsx:123`) and `text-5xl` / `text-4xl font-extrabold` in the two older cards (`FE\RunDetail.tsx:300`; `FE\ToolkitRunDetail.tsx:225`).
- Page widths vary by screen: `max-w-7xl` (Inbox, Activity), `6xl` (Test, Guide), `5xl` (Rules, Audit), `4xl` (Setup, Intro), `3xl`/`2xl` (Run).
- Commit subjects record five console reorganisations in two days: `a8af01c` (Home, Approvals, Activity, Rules), `3405992` (one path), `59cc52c` (guided layout from prototypes; deleted `Stepper.tsx` and `Welcome.tsx`), `d4eeb7e` (one subject per screen), `4cabc3e` (opens on an inbox). Two static prototypes remain in `ROOT\design\` (`versao-a-foco.html`, `versao-b-guiado.html`).

## 5. Unreachable or unused

**Files**
- `FE\App.css` (184 lines of Vite template CSS) is imported nowhere; `FE\main.tsx:3` imports only `index.css`.
- `FE\assets\hero.png`, `react.svg`, `vite.svg` and `ROOT\frontend\public\icons.svg` are referenced nowhere in `src` or `index.html`. `public\favicon.svg` has no `<link>` in `ROOT\frontend\index.html:1-18`.
- `ROOT\frontend\README.md` is the unmodified Vite template text.
- No component file is orphaned; each `.tsx` is imported at least once.

**Code**
- The `approvals` mode of `RunsView` (see 4F), including the strings "Waiting for you (n)" and "Try a task".
- `api.health` and `api.audit` are never called (`FE\api.ts:87`, `:143`).
- `pipelineProgress` is used only by a test (`FE\lib.ts:363`); CSS class `.track-fill` is used by no component (`FE\index.css:259`).
- `Insights.pending[].notes` is typed (`FE\types.ts:183`) but never rendered.
- `SetupStatus.payments.receiver` and `toolkit_source` are typed (`FE\types.ts:221`, `:225`) but never read.
- Backend routes with no frontend caller: `GET /runs/{run_id}` (`BE\app\main.py:485`) and `GET /approvals` (`:518`).

**Routes**
- `#console/audit` has no side-bar entry; the only link is "Open the tamper-evident audit log" in Activity (`FE\RunsView.tsx:220-225`).
- `#console/intro` is linked only from Landing on a first visit and from "Replay the welcome" inside Guide, while the side bar files it under Test (`FE\Sidebar.tsx:26`).
- Old addresses still parse: `inbox` and `approvals` → Inbox, `history` → Activity (`FE\route.ts:26`). `inbox` is also the current address of an open request (`:43`).

**Translation entries (`FE\i18n\pt-BR.ts`, mirrored in `es.ts`)**
- A script compared the 862 exact keys with component and backend source: 131 were not found. About 41 of those are generated at run time (audit event names, PayPal field names, backend f-strings), leaving roughly 90 with no source.
- Examples: `Home`, `Approvals` (`:5-6`); the "// Home" block "Your agents, your rules", "Review now", "Latest activity", "See all" (`:59-87`); old Landing copy "You sign a mandate", "thirteen fixed rules", "Four ready-made tasks" (`:31-40`); "Firewall rules" (`:187`); "Revoke mandate", "New mandate" (`:334`, `:339`); "How this works, in four steps" (`:730`); "What do you want to test?" (`:474`); "Back to history" (`:472`).
- Patterns with no source: "Firewall paused it", "Firewall blocked it" (`:1546-1551`); "Shops and pays on its own, inside …" (`:1517`); "(n) actions are on hold" (`:1509`).
- The translation test checks that component text has an entry, not the reverse (`FE\i18n\i18n.test.ts:90-114`). A second script found no user-facing string literal missing from pt-BR.

**Guide entries**
- `FE\guide.ts:294-296` gives the example rule "gold customers pass up to $50". The tiers are `standard`, `premium`, `enterprise` (`FE\RoutingEditor.tsx:9`; `BE\app\routing.py:19`).
- `FE\guide.ts:451-453` says to click "Test connection" and "The bar at the top turns green". The bar's colour comes from setup data loaded once at mount (`FE\App.tsx:78`, `:113`, `:174`); the check result is not connected to it.
- All guide `shot` names exist as PNGs under `public\guide\en` and `pt-BR`. There is no `es` folder; Spanish falls back to English pictures (`FE\LearnView.tsx:183-184`).
- All guide `action.view` and `next` targets exist.

## 6. Signs of unfinished work

- **Comments:** no TODO, FIXME, HACK or XXX in `FE` (grep). The backend has one `raise NotImplementedError` in the `LLMPlanner` class body (`BE\app\planner.py:84`).
- **Disabled controls:** none is unconditionally disabled. In the zero-configuration setup the README describes (`ROOT\README.md:169-170`), "Send to the agent" is disabled because no model is connected (`FE\RealTest.tsx:92-98`, `:243`), and each model's "Test" button is disabled until configured (`FE\SetupView.tsx:114`).
- **Copy that points at an earlier layout:** the conditional-rules text says "the limits above apply" and "let only the limits above decide" (`FE\RoutingEditor.tsx:127-129`, `:141-142`), but the limits form is on a different tab (`FE\RulesView.tsx:74-95`).
- **README versus UI:**
  - `ROOT\README.md:235-236` says the console opens with "a four-step guide and a choice"; `:172` says it opens on the Inbox. In code a first visit gets Intro with three outcomes, and later visits get the Inbox.
  - `ROOT\README.md:80-81` describes rules with the action `payment` for purchases, and the backend supports it (`BE\app\routing.py:53`, `:293-313`). The rule editor's "Kind of action" list has no such option (`FE\RoutingEditor.tsx:11-17`, `:249-255`), and the tab text says "These apply to the support agent." (`FE\RulesView.tsx:89-91`).
  - `ROOT\README.md:113-115` says the queue shows what stands out first; the `notes` that carry this are not rendered.
- **Backlog out of step:** `ROOT\docs\backlog.md:35` lists "Console: edit the guard policy" as not done, but the form exists (`FE\RulesView.tsx:166-255`); `:68` lists budget usage bars as a stretch item, but they exist (`FE\RulesView.tsx:102-116`). Still unchecked: `break-ui` pass (`:36`), Playwright e2e (`:60`), demo video (`:62`), security sweep (`:63`).
- **Raw identifiers shown to users:**
  - tool ids such as `accept_dispute_claim` next to the risk phrase (`FE\ToolkitRunDetail.tsx:110-112`)
  - PayPal field names with underscores replaced (`FE\ToolkitRunDetail.tsx:284-289`)
  - merchant ids in the limits table (`FE\lib.ts:49-50`)
  - event type names and run ids in the audit log (`FE\AuditView.tsx:45-46`)
  - tier values untranslated (`FE\RoutingEditor.tsx:286`, `:505`)
- **Other small items:**
  - "Add a customer" inserts `new@customer.example` (`FE\RoutingEditor.tsx:546`).
  - The import result reads "Imported / lines skipped: 3 / 0" (`FE\RoutingEditor.tsx:70`, `:576`).
  - "(USD)" is hard-coded in two forms (`FE\MandatesView.tsx:225`; `FE\CaseBuilder.tsx:221`).
  - One date ignores the chosen language (`FE\Dossier.tsx:147`).
- **API comparison:** every path in `FE\api.ts:86-145`, the event stream (`FE\App.tsx:84`) and the CSV link (`FE\RunsView.tsx:227`) has a route in `BE\app\main.py:210-553`. No frontend call targets a missing endpoint. The `/api` prefix is stripped by the Vite proxy (`ROOT\frontend\vite.config.ts:20-25`).

## 7. Vocabulary shown to users

**The unit of work has six names**

| Word | Where | Example |
| :-- | :-- | :-- |
| request | Inbox, Test headline, result | "One request is waiting for you." (`FE\InboxView.tsx:219`); "Send a request and see what the rules do." (`FE\TestView.tsx:61`) |
| task | details, Activity, Setup | "Task handed to the buying agent" (`FE\RunDetail.tsx:47`); "Search by task, customer, merchant or person" (`FE\RunsView.tsx:216`); "Everything about this task" (`FE\DecisionPanel.tsx:55`) |
| test | Test section and flow | "My own test" (`FE\TestView.tsx:77`); "Run another test" (`FE\RunFocus.tsx:296`) |
| example | Test tab | "Ready-made examples" (`FE\TestView.tsx:72`), called "ready-made tasks" elsewhere (`FE\Landing.tsx:189`; `FE\SetupView.tsx:75`, `:93`) |
| case | builder | "Make your own case." (`FE\RealTest.tsx:113`); "Run this case" (`FE\CaseBuilder.tsx:146`) |
| run | audit log, timeline, address | column "Run" (`FE\AuditView.tsx:32`); "Run crashed", "Run closed" (`FE\lib.ts:152`, `:194`); `#console/run/<id>` |

Beside these, a support request is an "action" ("PayPal actions the agent asked for", `FE\ToolkitRunDetail.tsx:89`) and a buying request is a "payment" or "purchase" (`FE\RunDetail.tsx:298`; `FE\MandatesView.tsx:19`).

**One word, several meanings**
- **test:** a side-bar section (`FE\Sidebar.tsx:18`), one request sent through the rules, the hostile-message check (`FE\SelfTest.tsx:58-59`), and a connection check (`FE\SetupView.tsx:207`).
- **step:** the four test steps (`FE\App.tsx:33`), an approval step of a group ("This step is for the group", `FE\DecisionPanel.tsx:155`; "Add another step after this one", `FE\RoutingEditor.tsx:406`), a log ("Step by step log", `FE\ToolkitRunDetail.tsx:129`), guide steps, and Landing's "Step 1" (`FE\Landing.tsx:221`).
- **shop:** the supplier the buying agent pays ("Any other shop stops and asks.", `FE\MandatesView.tsx:95-96`) and the user's own business ("Answers a shop's customers and acts on its PayPal account.", `FE\TaskLauncher.tsx:38`).
- **Blocked:** status `denied` shows the pill "Blocked" (`FE\lib.ts:25`) both for a rule block and for a person's rejection. The same runs elsewhere read "The answer was no." (`FE\RunFocus.tsx:67`), "You rejected this payment" (`FE\RunDetail.tsx:354`) and "Not approved" (`FE\ToolkitRunDetail.tsx:43`).
- **dossier:** the button "See the full dossier" opens the whole task detail (`FE\DecisionPanel.tsx:176`), while the dossier box inside it is headed "Before you decide" (`FE\Dossier.tsx:72`).
- **rules:** the section covers three different objects: editable limits, saved with "Save rules" (`FE\RulesView.tsx:246`); "Conditional rules" (`FE\RoutingEditor.tsx:120`); and the signed budget. The same limits are also called "the limits above" and "the base limits" (`FE\RoutingEditor.tsx:128`; `FE\RoutePanel.tsx:69`).
- **pedido (pt-BR only):** it translates "request" ("Um pedido está", `FE\i18n\pt-BR.ts:1382-1383`), a PayPal order ("Criar um pedido de pagamento", `:254`) and a customer's order ("Meu pedido não chegou", `:494-495`). All three occur in the Portuguese guide (`FE\guide.ts:57`, `:216`, `:363`).

**One thing, several names**
- **budget / mandate:** the interface says "budget" ("Signed budget, valid until", `FE\MandatesView.tsx:64`), and pt-BR translates even "Mandate" as "Orçamento" (`FE\i18n\pt-BR.ts:181`). In English, backend rule messages shown in the reasons and "Rules checked" lists say "mandate" ("Mandate was revoked.", "not in the mandate allowlist.", `BE\app\policy\engine.py:49`, `:91`), and the audit log shows "mandate created". The product name keeps the word.
- **rules / policy / firewall / guard:** "Blocked by policy" (`FE\ToolkitRunDetail.tsx:42`); "inside policy" (`FE\lib.ts:162`); the scenario label "Small in-policy purchase" (`BE\app\catalog.py:63`); "going through the firewall" (`FE\Landing.tsx:237`); the audit event "guard policy changed"; the station labelled "Rules" has the key `firewall` (`FE\lib.ts:244`).
- **merchant / shop / supplier / payee:** "Merchant" (`FE\lib.ts:48`), "The merchant on record" (`FE\CaseBuilder.tsx:125`), "Shops it can pay without review" (`FE\MandatesView.tsx:249`), "pays suppliers" (`FE\TaskLauncher.tsx:34`), "Payee is not the merchant on record" (`FE\Landing.tsx:62`). pt-BR renders merchant and shop both as "loja" (`FE\i18n\pt-BR.ts:161`, `:1340-1341`).
- **the other party:** "customer", "recipient", "counterparty", "payee" (`FE\Dossier.tsx:25-35`).
- **the human:** "you" (station "You", `FE\lib.ts:250`), "a person" (`FE\lib.ts:162`), "a human" (`FE\lib.ts:125`, `:247`), "someone" (`FE\lib.ts:129`), "People who approve" (`FE\SetupView.tsx:131`), "Who decides" (`FE\RulesView.tsx:68`), "approver" (`FE\SignIn.tsx:48`), "Answering as" (`FE\Decide.tsx:48`), and the default name "operator" (`FE\Decide.tsx:32`).
- **the three verdicts:**
  - ALLOW: "Goes through alone", "Runs on its own", "Paid without asking", "inside policy", "Inside the rules" (`FE\lib.ts:334`; `FE\SelfTest.tsx:15`; `FE\WhatIf.tsx:8`; `FE\lib.ts:162`; `FE\Intro.tsx:50`)
  - REVIEW: "Stops and asks you", "Needs approval", "Waiting for you", "waits for a person", "Outside the rules" (`FE\lib.ts:335`; `FE\RoutingEditor.tsx:21`; `FE\lib.ts:22`; `FE\SelfTest.tsx:24`; `FE\Intro.tsx:57`)
  - DENY: "Gets blocked", "Never allowed", "Forbidden", "denied" (`FE\lib.ts:336`; `FE\RoutingEditor.tsx:22`; `FE\Intro.tsx:64`; `FE\lib.ts:162`)
- **the waiting state:** "stopped" (`FE\DecisionPanel.tsx:114`), "frozen" (`FE\RunDetail.tsx:298`), "paused" (`FE\lib.ts:125`), "waiting for you" (`FE\lib.ts:22`).
- **proof / evidence:** "Download proof" (`FE\ProofButton.tsx:36`) and "Check a proof file" (`FE\LearnView.tsx:264`), but the error says "This is not a readable evidence packet." (`FE\LearnView.tsx:257`).
- **history:** "Activity" (`FE\Sidebar.tsx:19`), "Audit log" (`FE\AuditView.tsx:10`), "Step by step log", "What happened" (`FE\RunDetail.tsx:72`), "this server's own history" (`FE\Dossier.tsx:167`).
- **Guide / welcome:** the view id is `learn`, the label is "Guide" (`FE\Sidebar.tsx:22`), Intro is "Welcome" (`FE\Intro.tsx:36`).
- **Same label, two destinations:** "How to connect it" goes to Setup from the top bar (`FE\App.tsx:192-193`) and to the guide's PayPal topic from the Test status card (`FE\RealTest.tsx:74-75`).

## 8. Two agent types

**How the interface tells them apart**
- Names and one-liners: "Buying agent: Shops for your company and pays suppliers through PayPal." and "Support agent: Answers a shop's customers and acts on its PayPal account." (`FE\TaskLauncher.tsx:31-40`). The README calls the second "merchant support agent" (`ROOT\README.md:11`).
- Code names: `buyer` / `merchant` for the agent kind (`FE\TaskLauncher.tsx:17`); `kind: 'toolkit'` on a support run and no `kind` on a buying run (`FE\types.ts:81`); tab ids `buying` / `support` (`FE\RulesView.tsx:26`).
- Icons: shopping cart versus headset (`FE\InboxView.tsx:306`; `FE\RunsView.tsx:59`). Inbox rows carry only the icon; Activity rows also carry the name (`FE\RunsView.tsx:75`).
- Detail header: "Task handed to the buying agent" versus "Message handed to the support agent".
- Decision buttons: "Approve payment" / "Reject payment" versus "Approve" / "Reject" (`FE\DecisionPanel.tsx:163-164`).
- Last pipeline station: "Payment" versus "PayPal" (`FE\lib.ts:262`, `:309`).
- Landing's hero text and animation describe only purchases (`FE\Landing.tsx:133-139`, `:30-70`); the second agent first appears in "How it works" step 1 (`:166`). Intro speaks of "An AI agent" without distinguishing (`FE\Intro.tsx:41`).

**Where the user has to know the difference to proceed**
- **Test → My own test:** two separate boxes, "What should it buy?" and "What does the customer write?" (`FE\RealTest.tsx:13`, `:24`, `:87-105`); the builder differs by agent (`:119-135`).
- **Rules:** three tabs. Support limits are an editable form with Save (`FE\RulesView.tsx:206-251`). The buying budget cannot be edited, only revoked and re-signed (`FE\MandatesView.tsx:65-78`). Groups, customers and conditional rules are presented as support-only (`FE\RulesView.tsx:89-91`).
- **A buying agent with no budget:** its tiles are replaced by "This agent has no budget yet. Add one under Rules." and its free-text box and builder are disabled (`FE\TaskLauncher.tsx:68-71`; `FE\RealTest.tsx:92-100`).
- **Tools tied to one agent:** the rules self-test is support-only (`FE\RulesView.tsx:252`); "What if" is buying-only (`FE\MandatesView.tsx:100`); "Make it a rule" changes only the support limits (`FE\InboxView.tsx:174-185`; `ROOT\README.md:280-281`).
- **Models:** the guide notes that Gemini works only for the buying agent (`FE\guide.ts:542-546`).
- **What is real:** with a sandbox the buying agent makes a real sandbox payout, while the support agent creates sandbox orders and its disputes and invoices stay simulated (`FE\RealTest.tsx:251-258`).

## Key files (absolute)

- `.\frontend\src\App.tsx`
- `.\frontend\src\route.ts`
- `.\frontend\src\Sidebar.tsx`
- `.\frontend\src\guide.ts`
- `.\frontend\src\lib.ts`
- `.\frontend\src\RunFocus.tsx`
- `.\frontend\src\DecisionPanel.tsx`
- `.\frontend\src\RunDetail.tsx`
- `.\frontend\src\ToolkitRunDetail.tsx`
- `.\frontend\src\InboxView.tsx`
- `.\frontend\src\RunsView.tsx`
- `.\frontend\src\RulesView.tsx`
- `.\frontend\src\RoutingEditor.tsx`
- `.\frontend\src\i18n\pt-BR.ts`
- `.\frontend\src\index.css`
- `.\frontend\src\App.css`
- `.\backend\app\main.py`
- `.\README.md`
- `.\docs\backlog.md`
- `.\docs\especificacao-v2.md`
- `.\design\versao-b-guiado.html`

## Inferred or not verified (part 1)

- Nothing was run: every statement about what a user sees or what happens on click is derived from reading code, not from observing the app in a browser.
- The count of about 90 stale translation keys comes from a substring-matching script over component and backend source; it excluded about 41 keys judged to be generated at run time by reading them, and it under-counts short keys such as Home and Approvals (those two and Simulated payments were confirmed absent by a separate grep).
- The claim that Decide gets a check mark on runs that never stopped is deduced from the index comparison in App.tsx:213-218.
- The claim that the dossier endpoint is fetched twice and signals appear twice when the dossier is open is deduced from two independent effects (DecisionPanel.tsx:84-94 and Dossier.tsx:49-58).
- The claim that clicking Test connection does not turn the top bar green is deduced from App loading setup only once at mount; a page reload after the backend restart would change the bar.
- That English users see the word mandate in rule messages and in the audit log assumes English text is shown untranslated, which is how i18n/index.ts:160 behaves.
- The NotImplementedError at backend/app/planner.py:84 looks like a base-class method meant to be overridden; the subclasses were not read.
- Grouping screens into design generations is my reading of class usage and commit subjects; no document in the repo states it.
- pt-BR.ts was read in full only for lines 1-135 and 1472-1657; the middle was sampled with targeted searches. es.ts was not read; its parity with pt-BR is asserted by i18n.test.ts:85-88, which I did not run.
- The backend was read only for the route list in main.py, lines 196-325 and 478-527 of that file, and targeted searches in catalog.py, routing.py, setup.py, toolkit/demo.py and policy/engine.py.
- design/versao-a-foco.html, base.css and base.js were not opened; only the first 60 lines of versao-b-guiado.html were read.
- nginx.conf and docker-compose.yml were not read, so the /api prefix handling is verified only for the Vite dev proxy.
- The working tree looked clean (git status --short printed no file entries), but a shell wrapper altered some command output, so treat that as unconfirmed.
- The statement that all 50 commits fall on 2026-10-05 and 2026-10-06 rests on the 30 most recent frontend commits listed plus the first commit date; the full list of dates was not printed.

---

# Part 2. Visual sources of truth

# MandatePay AI console: visual sources of truth and how consistently they are applied (read-only fact map)

**Paths.** ROOT = `.`. Below, `src/` means `ROOT\frontend\src\` and `design/` means `ROOT\design\`. Main files:
- `.\frontend\src\index.css` (415 lines, the only stylesheet imported)
- `.\frontend\src\App.css` (184 lines, not imported)
- `.\frontend\src\ui.tsx` (shared primitives)
- `.\frontend\src\App.tsx`, `...\Sidebar.tsx` (shell)
- `.\frontend\index.html`
- `.\design\base.css`, `...\versao-a-foco.html`, `...\versao-b-guiado.html`
- Screenshots: `..\*.png`

**Commands cited.**
- [G1] PowerShell: `git --no-pager log --format="%h|%ad|%s" --date=iso-strict -- frontend/src design`
- [G2] PowerShell: `git --no-pager show --stat=200 --format="%h %ad %s" <sha> -- frontend/src design frontend/index.html`
- [G3] PowerShell: `git --no-pager show -s --format="%h %ad%n%B" --date=iso-strict <sha>`
- [T1] Bash in `frontend/src`: `cat *.tsx | tr -s ' "\`'\''{}$?,;<>=\t\r' '\n' | sed -E 's/^([a-z0-9-]+(\[[a-z=]+\])?:)+//' | grep -E '<class regex>' | sort | uniq -c | sort -rn`
- [T2] Bash in `frontend/src`: `LC_ALL=C grep -ohE '[a-zA-Z0-9:/_.-]+-\[[^] ]+\]' *.tsx | sort | uniq -c | sort -rn`
- [P1] PowerShell in `frontend/src`: `Get-ChildItem -Filter *.tsx | Select-String -Pattern '<regex>' -AllMatches -CaseSensitive | % { $_.Matches.Count } | Measure-Object -Sum` (independent cross-check of the main counts)
- [R] the ripgrep-based Grep tool with the stated pattern over `frontend/src`

Scope: 31 `.tsx` files, 880 `className=` attributes [P1]. Working tree clean, branch `main`, HEAD `25e9292` (PowerShell `git status --short`, `git branch -a`).

## 1. Token inventory

**`src/index.css` `@theme` block (lines 3-31) defines only three kinds of token:**
- Fonts: `--font-sans` Figtree (line 4), `--font-display` Instrument Serif (line 7), `--font-mono` JetBrains Mono (line 8). Comment at lines 5-6: "a serif for the moments, a sans to work in, a mono for records".
- 16 colours (lines 11-26): paper `#f5f7fa`, sheet `#ffffff`, ink `#001435`, muted `#545d68`, line `#dbdfe5`, brand `#0070e0`, brand-deep `#003087`, brand-soft `#e6f0fb`, gold `#ffc439`, gold-deep `#f2b50f`, mint `#0a7b4f`, mint-soft `#e3f4ea`, hold `#8a5a00`, hold-soft `#fff3d1`, stop `#c5221f`, stop-soft `#fce8e6`.
- 2 easings (lines 29-30): `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`.

**Not defined as tokens anywhere in the block (lines 3-31):** radii, spacing, shadows, font sizes, line heights, breakpoints, motion durations, z-index.

**Non-token rules in `index.css`:**
- Base: `scroll-behavior: smooth` (33-35), body (42-44), focus ring 2px brand, offset 2px (46-49).
- Type classes: `.display` serif, weight 400, line-height 1.04, `em` italic brand (52-62); `.title` weight 800, -0.035em, `em` brand non-italic (65-74); `.eyebrow` 0.75rem / 700 / uppercase / 0.09em (76-85); `.figure` weight 800, tabular numerals (87-92).
- 24 motion/utility classes (95-345): `.screen .medal .view .pop .side .tab-line .lift .drawer-veil .drawer .scroll-thin .pressable .enter .enter-slip .rise .hold-dot .meter-fill .track-fill .station .station-text .segment .segment-on .station-stop .station-live .start-here`.
- 10 keyframes: `screen-in` 98, `medal-in` 107, `view-in` 118, `pop-in` 128, `veil-in` 163, `drawer-in` 168, `hold-ping` 246, `station-stop` 305, `start-here` 336, `fade-in` 349.
- One literal colour outside the token block: `box-shadow: 0 14px 30px -22px rgb(0 48 135 / 0.55)` (153).
- Durations are literals, 17 distinct values: 150, 160, 200, 220, 240, 260, 280, 300, 360, 380, 400, 420, 460, 560, 600 ms, 1.4 s, 1.8 s (lines 96-394). Stagger steps 40 ms (198), 90 ms (221), 170 ms (271-303), 140 ms under reduced motion (384, 394).

**`src/App.css` (184 lines):** `.counter` (1-18), `.hero` with `.base/.framework/.vite` (20-57), `#center` (59-71), `#next-steps` (73-96, 107-154), `#docs` (98-105), `#spacer` (156-162), `.ticks` (164-184). It uses px sizes (16px at lines 2 and 120; radius 5px line 4, 6px line 121), six `@media (max-width: 1024px)` blocks (67, 81, 92, 101, 139, 159), and seven custom properties that are defined nowhere in `index.css` or `App.css`: `--accent` (5), `--accent-bg` (6), `--accent-border` (12), `--border` (75), `--text-h` (119), `--social-bg` (122), `--shadow` (131). It is not imported: the only CSS import is `src/main.tsx:3` (`import './index.css'`) [R `App\.css|index\.css`].

**`frontend/index.html`:** one Google Fonts link (line 9) loading Figtree 400/500/600/700/800, Instrument Serif regular + italic, JetBrains Mono 400/500, `display=swap`. `lang="en"` (line 2), viewport meta (line 5). No favicon link, no `theme-color`, no `color-scheme` (whole file, lines 1-18).

## 2. How styling is actually applied in `src/*.tsx`

**Inline styles.** `style={{` occurs 5 times in 4 files [R, P1]: `InboxView.tsx:309`, `TaskLauncher.tsx:80`, `RunDetail.tsx:161`, `RunDetail.tsx:219` (all set the `--i` stagger variable) and `ui.tsx:81` (`transform: scaleX(ratio)`). One more route the grep misses: `Landing.tsx:100` returns `style: { '--i': i }` and is spread at `Landing.tsx:130, 136, 141, 153`.

**Hard-coded colours.**
- `.tsx`/`.ts`: 0 hex, 0 hsl, 0 oklch; 6 `rgb(` [R `#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(`; P1], all inside arbitrary shadow utilities and all the same `rgb(0 48 135 / a)`: `Landing.tsx:238`, `LearnView.tsx:76`, `LearnView.tsx:206`, `RunDetail.tsx:291`, `ToolkitRunDetail.tsx:212`, `ui.tsx:185`.
- `.css` outside the token block: 1 (`index.css:153`). `App.css` has no literal colours.
- Every colour utility resolves to a token name or white/transparent; no default Tailwind palette (gray/slate/etc.) is used [T1 over `*.tsx *.ts`]: muted 176, line 74, ink 64, brand-deep 62, brand 36, sheet 33, stop 32, white 27, paper 25, mint 23, hold 20, brand-soft 17, stop-soft 15, mint-soft 11, gold-deep 7, hold-soft 6, gold 6, transparent 3.
- `white` and the `sheet` token are the same value (`index.css:12`) but both are used: `bg-white` 6 times, `bg-sheet` 33 [T1]. Form inputs use `bg-white` at `CaseBuilder.tsx:7`, `RoutingEditor.tsx:8`, `RulesView.tsx:204`, `MandatesView.tsx:181`, `WhatIf.tsx:34`, `SignIn.tsx:57`, and `bg-sheet` at `RunsView.tsx:217`, `LangSwitch.tsx:14`, `Decide.tsx:53`.
- 12 distinct opacity-modified colours [T1]: `bg-line/45`, `/60`, `/70`, `bg-stop-soft/60`, `bg-ink/45`, `bg-white/15`, `/25`, `text-white/75`, `border-stop/40`, `/45`, `/50`, `border-mint/50`.

**Arbitrary values.** 85 bracketed class tokens [T2, P1 agree]. Eight are `aria-[current=...]` variants and one is a regex literal, leaving **76 arbitrary-value utilities, 50 distinct**:
- `max-w-[Nch]`: 15 distinct widths (14, 16, 20, 22, 42, 44, 48, 52, 56, 60, 62, 65, 70, 75, 80ch), 30 uses.
- `text-[...]`: 11 distinct, 13 uses (listed below).
- `grid-cols-[...]`: 10 distinct, 16 uses.
- `shadow-[...]`: 5 distinct, 6 uses.
- `size-[18px]` 4, `rounded-[10px]` 1, `rounded-t-[28px]` 1, `border-[1.5px]` 1, `border-l-[3px]` 1, `lg:w-[4.5rem]` 1, `max-h-[90vh]` 1, `backdrop-blur-[3px]` 1.
- There is no `text-[13px]`-style px font size; arbitrary font sizes are `clamp()` or rem.
- Top files by bracket tokens [T2 per file]: LearnView 11, Sidebar 10, InboxView 7, RunFocus 6, RunDetail 6, Landing 6, RulesView 5, ui 4, ToolkitRunDetail 4, TestView 4.

**Font sizes: 19 distinct values in TSX, none tokenised.**
- 8 named steps [T1, P1]: `text-sm` 161 (one is `lg:text-sm`), `text-xs` 69, `text-lg` 13, `text-xl` 7, `text-5xl` 7, `text-base` 5, `text-2xl` 5, `text-4xl` 3. `text-3xl` is unused.
- 11 arbitrary [R `text-\[[^\] ]+\]`]: `clamp(1.6rem,2.6vw,2.1rem)` x3 (`InboxView.tsx:212`, `RulesView.tsx:53`, `SetupView.tsx:57`); `clamp(2rem,4.2vw,3.25rem)` `TestView.tsx:60`; `clamp(2.2rem,4.6vw,3.25rem)` `LearnView.tsx:106`; `clamp(2.2rem,5vw,3.75rem)` `RunFocus.tsx:198`; `clamp(2.6rem,6vw,4.75rem)` `RunFocus.tsx:260`; `clamp(2.75rem,5vw,4rem)` and `clamp(3.5rem,10vw,6.5rem)` `DecisionPanel.tsx:123`; `clamp(2.75rem,6.4vw,5rem)` `Intro.tsx:37`; `clamp(3rem,6.2vw,4.75rem)` `Landing.tsx:131`; `0.7rem` `Sidebar.tsx:95`; `0.65rem` `Sidebar.tsx:103`.
- Files with the most distinct sizes [T1 per file]: RunFocus 8, Sidebar 6, Landing 6, LearnView 5, InboxView 5.

**Border radius: 8 distinct in TSX, none tokenised** [T1, P1]: `rounded-full` 40, `rounded-xl` 29, `rounded-2xl` 24, `rounded-lg` 15, `rounded-3xl` 6 (`LearnView.tsx:101`, `RealTest.tsx:201`, `Landing.tsx:185`, `Landing.tsx:238`, `TaskLauncher.tsx:83`, `ui.tsx:178`), `rounded-md` 1 (`App.tsx:180`), `rounded-[10px]` 1 (`Sidebar.tsx:77`), `rounded-t-[28px]` 1 (`ui.tsx:135`). CSS adds `0.9rem` (`index.css:331`).

**Shadows: 7 distinct values, none tokenised.** 8 utility uses [T1, P1]: `shadow-lg` x2 (`ui.tsx:157`, `RoutingEditor.tsx:584`); `0_16px_40px_-20px .35` x2 (`RunDetail.tsx:291`, `ToolkitRunDetail.tsx:212`); `0_30px_60px_-30px .35` (`Landing.tsx:238`); `0_18px_40px_-28px .5` (`LearnView.tsx:206`); `0_8px_24px_-18px .6` (`LearnView.tsx:76`); `0_2px_10px_-4px .35` (`ui.tsx:185`); plus `.lift:hover` in CSS (`index.css:153`).

**Other tallies** [T1]: weights `font-semibold` 110, `font-medium` 22, `font-bold` 22, `font-extrabold` 12, `font-normal` 4. Spacing uses the default Tailwind scale with 20 distinct padding steps (most used: 3 x79, 5 x57, 2 x41, 4 x40), 12 gap steps, 13 `mt-` steps. `className=` per file: RoutingEditor 100, RunDetail 78, LearnView 58, ToolkitRunDetail 46, Landing 46, MandatesView 41, InboxView 38, RunsView 37 (`grep -c 'className=' *.tsx`).

## 3. Shared primitives

**`src/ui.tsx` exports 9 things:** `Pill` (12-20; tones neutral/ok/hold/stop, lines 5-10), `Button` (29-40; variants primary/approve/danger/quiet, lines 22-27; one size, `px-4 py-2 text-sm`), `Sheet` (42-44; `rounded-2xl border border-line bg-sheet`), `short()` (46-48), `Meter` (51-85), `Glyph` (95-107), `Drawer` (110-142), `Hint` (145-163), `Segmented` (166-193). It has no input, select, textarea, field, table, text-link, icon-button, tabs-with-underline, count badge, page header or code-block primitive.

**Usage** [P1; per-file loop `grep -o '<Tag\b' file | wc -l`]:

| Primitive | Uses | Hand-built equivalent |
|---|---|---|
| `<Button>` | 43 | raw `<button>`: 35, of which 32 are outside `ui.tsx`, in 15 files |
| `<Sheet>` | 19 | at least 12 hand-built bordered cards (below) |
| `<Pill>` | 17 | at least 9 hand-built pills/badges (below) |
| `<Hint>` 5, `<Glyph>` 4, `<Drawer>` 3, `<Segmented>` 3, `<Meter>` 2 | | |
| none | | `<input>` 37, `<select>` 12, `<textarea>` 3, `<details>` 14, `<table>` 3 |

23 of 29 component files import `./ui`; `App.tsx`, `Sidebar.tsx`, `SignIn.tsx`, `LangSwitch.tsx`, `RoutePanel.tsx`, `TaskParts.tsx` do not [R `^import .* from '\./`].

**The same control built several ways:**
- **Text input: 5 local `const input` strings plus 6 one-offs.** `CaseBuilder.tsx:7` (`px-3 py-2 text-sm`), `RoutingEditor.tsx:8` (`px-2.5 py-1.5 text-sm`), `RulesView.tsx:204` and `MandatesView.tsx:181` (`px-3 py-2`, no `text-sm`), `WhatIf.tsx:34` (`w-32`); one-offs `Decide.tsx:82` (no background), `RunsView.tsx:217` (pill, `bg-sheet`), `SignIn.tsx:57` (pill, `bg-white`, `w-36`), `RealTest.tsx:224` (`rounded-2xl bg-paper`), `LangSwitch.tsx:14` and `Decide.tsx:53` (pill selects).
- **Tabs / selection: 6 looks.** `Segmented` pill track with shadow (`ui.tsx:178-185`); underline tabs (`InboxView.tsx:239-252`); small pill filter tabs (`RunsView.tsx:195-202`); side nav `rounded-xl bg-brand-soft` (`Sidebar.tsx:95`); guide topic nav `rounded-2xl bg-sheet` + shadow (`LearnView.tsx:76`); step crumbs (`App.tsx:225-227`). Reject-reason chips use `aria-pressed` (`Decide.tsx:66-71`).
- **Primary button re-implemented:** `SignIn.tsx:61` repeats the `Button` primary classes; `LearnView.tsx:265` is a `<label>` with the `quiet` classes; `Landing.tsx:147` is an `<a>` styled as a ghost button.
- **Button size is set ad hoc through `className`:** `px-6 py-3 text-base` (`Landing.tsx:142, 193`), `px-6 py-3` (`RunFocus.tsx:272, 276`; `Intro.tsx:81`), `px-7 py-3.5 text-base` (`RunFocus.tsx:284`), `px-8 py-3.5 text-base` (`Intro.tsx:87`), `px-6 py-2.5` (`Decide.tsx:106`), `py-1.5` (`RunsView.tsx:189, 242`; `InboxView.tsx:299`).
- **Text links: two opposite colour conventions.** `text-brand hover:text-brand-deep` (`App.tsx:356`, `RunsView.tsx:222, 229`, `LearnView.tsx:195`) versus `text-brand-deep hover:text-brand` (`RunFocus.tsx:294`, `TestView.tsx:117, 123`, `DecisionPanel.tsx:173`, `LearnView.tsx:95`); a third, `text-muted hover:text-ink` (`RunFocus.tsx:230`).
- **Pills/badges outside `Pill`:** `AuditView.tsx:13`, `LearnView.tsx:109`, `RunFocus.tsx:93, 102`, `Intro.tsx:69`, `RoutingEditor.tsx:624`, count badges `Sidebar.tsx:103, 114` and `InboxView.tsx:257`.
- **Cards outside `Sheet`:** same classes hand-written on `<details>` (`RunDetail.tsx:66`, `ToolkitRunDetail.tsx:127`, `MandatesView.tsx:116`), on slips (`RunDetail.tsx:291, 350, 380`; `ToolkitRunDetail.tsx:212`) and on a list (`InboxView.tsx:304`); `rounded-3xl` cards (`RealTest.tsx:201`, `Landing.tsx:238`, `LearnView.tsx:101`, `TaskLauncher.tsx:83`); `rounded-xl` boxes (`Dossier.tsx:69`, `RunDetail.tsx:321`).
- **Brand mark: 3 sizes and radii.** `size-7 rounded-lg` (`Landing.tsx:110`), `size-8 rounded-[10px]` (`Sidebar.tsx:77`), `size-6 rounded-md` (`App.tsx:180`).
- **Money amount: 4 treatments.** `.figure` + clamp (`DecisionPanel.tsx:123`; `InboxView.tsx:232, 325`); `text-5xl font-extrabold tracking-tight` (`RunDetail.tsx:300, 356, 389`; `Landing.tsx:243`); `text-4xl ...` (`ToolkitRunDetail.tsx:225`); `text-2xl ...` (`SelfTest.tsx:164`).
- **The approval decision exists as two components.** `DecisionPanel` (centred, "The agent stopped", `DecisionPanel.tsx:112-168`) is used by the inbox (`InboxView.tsx:357-370`) and the guided run (`RunFocus.tsx:220`). `ApprovalSlip` (yellow header band, "The agent is frozen on this payment", `RunDetail.tsx:288-341`) still renders with its own approve/reject buttons whenever `RunDetail` gets the default `decide = true` (`RunDetail.tsx:34`), which is how Activity calls it (`RunsView.tsx:282-288`).
- **Duplicate constants:** `AGENTS` at `TaskLauncher.tsx:31-40` and `RealTest.tsx:9`.

## 4. Prototypes versus implementation

Prototype B (`design/versao-b-guiado.html`) is the "guided" one named in commit `59cc52c` [G3]. Both prototypes share `design/base.css`.

**Tokens (prototype `base.css:3-12` versus `src/index.css:4-30`):**

| Role | Prototype | Implementation |
|---|---|---|
| paper | `#f4f6f9` | `#f5f7fa` |
| ink | `#0b1b33` | `#001435` |
| muted | `#5d6878` | `#545d68` |
| faint | `#8b95a3` | no token |
| line | `#e4e8ee` | `#dbdfe5` |
| soft / brand-soft | `#e8f1fc` | `#e6f0fb` |
| gold-deep | `#eeb20e` | `#f2b50f` |
| gold-soft / hold-soft | `#fff6dc` | `#fff3d1` |
| stop-soft | `#fdeceb` | `#fce8e6` |
| amber / hold | `#8a5a00` | `#8a5a00` (renamed) |
| brand, deep, gold, mint, mint-soft, stop | same | same |
| easings, three font families | same | same |
| `--shadow`, `--lift` (lines 11-12) | two shadow tokens | no shadow token; 7 ad hoc shadows (section 2) |

**Components:**
- Button: prototype 700 weight, 15px, `13px 24px`, 1.5px borders, inset shadow on approve (`base.css:36-42`); implementation 600, 14px, `px-4 py-2`, 1px borders, no inset (`ui.tsx:22-37`).
- Card: prototype radius 22px + shadow, no border (`base.css:53`); `Sheet` is 16px radius + 1px border, no shadow (`ui.tsx:43`).
- Pill: prototype 700 weight, `4px 11px` (`base.css:45`); `Pill` is 600, `px-2.5 py-0.5` (`ui.tsx:15`). Neutral pill text is muted in the prototype (`base.css:47`), ink in code (`ui.tsx:6`).
- Eyebrow colour: faint `#8b95a3` (`base.css:25`) versus muted (`index.css:84`). Focus ring offset 3px + radius (`base.css:19`) versus 2px (`index.css:48`).
- Display size: one rule `clamp(42px, 6.4vw, 78px)` for every guided screen (`versao-b-guiado.html:29`); code has 6 different display clamps (section 2).
- Watch screen: prototype enlarges the track to 60px rings and a 3px rail (`versao-b-guiado.html:38-39`); code reuses the 40px `Pipeline` everywhere (`RunDetail.tsx:173`, `RunFocus.tsx:199-201`).
- Task tiles: prototype 3 columns, radius 22px, hover -4px (`versao-b-guiado.html:31-34`); code 2/4 columns, `rounded-3xl`, `border-[1.5px]`, hover -2px (`TaskLauncher.tsx:73, 83`; `index.css:151-152`).
- Prototype-only patterns with no counterpart found in code: toast (`base.css:147`; R `toast` in `src/*.tsx` returns nothing), toggle switch (`base.css:117-119`; R `role="switch"` returns nothing; code uses native checkboxes at `MandatesView.tsx:254`, `RoutingEditor.tsx:133, 184`), `.mono` class (`base.css:27`).
- Reduced motion: prototype switches everything off with one blanket rule (`base.css:150`); code handles it class by class and keeps fades (`index.css:354-415`).

**Layout:**
- Prototype B: sticky top bar with logo, a centred 4-step path and 3 corner icon buttons for history, rules, setup (`versao-b-guiado.html:13-22, 61-70`); white page (`:12`); full-screen centred steps (`:26-27`); sub-screens replace the stage behind a "back to the guide" button (`:21-22, 55, 64, 225-233`) in a 760px column (`base.css:94`). No sidebar, no inbox.
- Current code: left sidebar with six sections, Inbox / Test / Activity / Rules / Setup / Guide (`Sidebar.tsx:16-23`), bottom bar below `lg` (`Sidebar.tsx:69`); an always-on environment strip (`App.tsx:172-199`); the console opens on the inbox (`App.tsx:261-275`); the 4-step path shows only for `test` and `run` (`App.tsx:33, 162, 201-249`); list + detail screens up to `max-w-7xl` (`App.tsx:277`, `InboxView.tsx:206, 291`, `RunsView.tsx:181`). The guided full-screen style survives in `Intro.tsx:35`, `TestView.tsx:56`, `RunFocus.tsx:195, 218, 253`.
- Prototype A's "one focus card + pill tab bar" (`versao-a-foco.html:13-24`) was not chosen, but two of its ideas are in the code: a pill tab control (`ui.tsx:166-193`) and a list of what is waiting.

**Leftovers from earlier layouts still in the code:**
- `App.css`, unchanged since the first commit [G2: only `265e26e` touches it], not imported (section 6).
- `RunsView` keeps an `'approvals'` mode (`RunsView.tsx:19-20, 109, 117-127, 139-145, 162-178, 186, 236-249, 262`) but its only caller passes `mode="activity"` (`App.tsx:288`) [R `mode=|'approvals'`]. The "Approvals" tab came from commit `a8af01c`.
- An older heading style, `text-2xl font-extrabold tracking-tight text-brand-deep`, remains at `AuditView.tsx:10` and `RunsView.tsx:166`.
- The slip-style cards from the pre-prototype console (`ApprovalSlip`, `BlockedCard`, `ReceiptCard`, `DiffTable`: `RunDetail.tsx:202-411`) render beside the newer guided components; they match what the old screenshots show (section 10).
- Old addresses are remapped: `inbox`, `approvals`, `history` (`route.ts:26, 37`).
- The pipeline key is still `'firewall'` while its label is now "Rules" (`lib.ts:217, 244`); `Landing.tsx:237` still says "firewall". The last station is "Payment" for one agent and "PayPal" for the other (`lib.ts:262, 309`).
- `.track-fill` is defined but unused (`index.css:259`).
- Unreferenced assets: `src/assets/hero.png`, `react.svg`, `vite.svg`, `public/icons.svg`, and `public/favicon.svg` is not linked [R `hero\.png|react\.svg|vite\.svg|icons\.svg|favicon|rel="icon"` returns nothing].

## 5. Redesign history

32 commits touch `frontend/src` or `design` (61 in the repo): 1 on 2026-10-05, 31 on 2026-10-06. First `265e26e` 2026-10-05 19:37, last `25e9292` 2026-10-06 22:43 (-03:00), about 27 hours; the 31 commits of 10-06 span 11:07 to 22:43 [G1; `git rev-list --count HEAD`]. All in order, with the ones that rebuilt, reorganised or restyled the console marked (S = layout/navigation, V = visual restyle, M = motion pass, P = prototypes; unmarked = feature work):

| # | Commit, time | Subject | Mark |
|---|---|---|---|
| 1 | `265e26e` 10-05 19:37 | MVP ... UI | first version |
| 2 | `bce6327` 11:07 | motion pass following emilkowalski/skills | M |
| 3 | `24f61e5` 11:16 | run pipeline, outcome cards, budget meters | V |
| 4 | `71ade33` 11:25 | PayPal-inspired design tokens (blues, gold, pill buttons, Figtree) | V (palette and font replaced) |
| 5 | `fc894c9` 11:31 | start page with animated firewall walkthrough | S (new entry page) |
| 6 | `331b5ca` 11:38 | fixed-height console with scrolling panes; master-detail runs | S |
| 7-10 | `811c7f5`, `e6f58d6`, `bcd49fa`, `3c50383` | split-purchase rule; payouts; sign-in and what-if; support agent | |
| 11 | `a8af01c` 14:35 | console reorganised around Home, Approvals, Activity and Rules | S |
| 12-15 | `f77ff77`, `e7ad6df`, `5739bfb`, `800898e` | recipient tracing; proof download; pt-BR/es; translator bound | |
| 16 | `3405992` 16:38 | Rebuild the console around one path: rules, task, decision, result | S |
| 17-21 | `d7ecb02`, `e2505f0`, `4987761`, `bb6b4ae`, `84c1e5d` | dossier, setup page, first-visit guide; case builder; routes and rule editor; search/export | |
| 22 | `e9e09a2` 18:18 | Three layout prototypes to choose a direction from | P |
| 23 | `bb1fc3e` 18:30 | Full prototypes of the two chosen layouts ... and a type system | P |
| 24 | `59cc52c` 18:52 | Rebuild the console as the guided layout chosen from the prototypes | S + V (serif added) |
| 25 | `9a20bf6` 19:21 | Address-based navigation ... and a guide | S |
| 26 | `d4eeb7e` 19:35 | Declutter the console: one subject per screen | V |
| 27 | `b4dedbb` 21:50 | Budget as sentences, shorter task details | V |
| 28 | `4cabc3e` 22:11 | The console opens on an inbox, with testing as one of its sections | S (sidebar replaces corner icons) |
| 29 | `1d7853e` 22:29 | Count how often each rule is used | |
| 30 | `6281d59` 22:35 | Collapsible side bar, a sans title for working screens, and motion between views | V + M |
| 31 | `3b55808` 22:39 | Open the dossier in place in the inbox | V |
| 32 | `25e9292` 22:43 | Draw a task's path in order ... keep fades under reduced motion | M |

Countable from this: the top-level layout or navigation model changed 5 times after the first version (`331b5ca`, `a8af01c`, `3405992`, `59cc52c`, `4cabc3e`), two of them titled "Rebuild" and one "reorganised"; the palette and font were replaced once (`71ade33`) and the type system once more (`59cc52c`, adjusted in `6281d59`); there were 3 motion passes. The layout chosen from the prototypes at 18:52 was replaced as the opening screen 3 h 19 min later (22:11). Files created then removed along the way: `Stepper.tsx` and `Welcome.tsx` (deleted in `59cc52c`), `HomeView.tsx` (renamed `TestView.tsx` in `4cabc3e`), and three first-round prototypes including a "four-lane board" (deleted in `bb1fc3e`) (PowerShell `git log --diff-filter=DR --name-status -- frontend/src design`; [G3] for `e9e09a2`).

## 6. Dead CSS

Method: exhaustive, not a sample. Every custom class in `index.css` (28) and every selector in `App.css` (13) was searched as a whole class token in `src/*.tsx` and `src/*.ts` (Bash loop `grep -ohE "(^|[\"'\` {])NAME([\"'\` }]|$)"`), and ambiguous words (`screen`, `view`, `side`, `title`, `pop`, `station`) were confirmed by reading the matching `className` lines [R].

- `index.css`: 27 of 28 classes are referenced. **`.track-fill` (`index.css:259`, again at 405) has 0 references.** Single-use classes: `.medal` (`RunFocus.tsx:256`), `.tab-line` (`InboxView.tsx:252`), `.lift` and `.start-here` (`TaskLauncher.tsx:83`), `.side` (`Sidebar.tsx:69`). The `font-display` utility that `--font-display` generates is never used in TSX; the serif is applied only through `.display` [R `font-display`].
- `App.css`: **the whole file (184 lines) is dead.** It is not imported (`main.tsx:3` is the only CSS import); none of `.counter .hero .framework .vite #center #next-steps #docs #spacer .ticks .logo .icon .button-icon` appears as a class or id in any `.tsx` (the only hits for `base` and `center` are inside `text-base`, `items-center`); and its seven custom properties are undefined (section 1).

## 7. Typography

**Families:** Figtree (sans, default on `body`, `index.css:43`), Instrument Serif (`.display` only, `index.css:52-58`), JetBrains Mono (`font-mono`).

**Where the serif is applied (10 places):** `Landing.tsx:131, 160, 187`; `Intro.tsx:37`; `TestView.tsx:60`; `RunFocus.tsx:198, 260`; `LearnView.tsx:106`; and two drawer headings, `RealTest.tsx:112`, `MandatesView.tsx:204`. The stated rule is at `index.css:63-64` (serif for "the welcome, a test, how a task ended").

**Where the sans `.title` is applied (4 places):** `InboxView.tsx:212`, `RulesView.tsx:53`, `SetupView.tsx:57`, `RunsView.tsx:185`.

**Neither class:** `AuditView.tsx:10` and `RunsView.tsx:166` (older extrabold navy style); the remaining h2/h3 use plain `font-bold` or `font-semibold`.

**Emphasis differs by class:** `.display em` is italic blue (`index.css:59-62`), `.title em` is upright blue (`index.css:71-74`), and `Landing.tsx:134` does it a third way with `text-brand italic` on a `span`.

**Heading scale (26 headings: 12 h1, 8 h2, 6 h3)** [R `<h[1-6]\b`]:
- h1 uses 9 different sizes: the 7 clamps in section 2, `text-2xl` (`AuditView.tsx:10`, `RunsView.tsx:166`) and `text-xl` (`RunsView.tsx:185`).
- h2: `text-5xl` (`Landing.tsx:160, 187`), `text-4xl` (`RealTest.tsx:112`, `MandatesView.tsx:204`), `text-xl` (`LearnView.tsx:116`), `text-lg` (`SetupView.tsx:203`), unsized (`LearnView.tsx:264`, `RulesView.tsx:132`).
- h3: `text-xl` (`Landing.tsx:223`), `text-lg` (`MandatesView.tsx:60`), unsized `font-semibold` (`SelfTest.tsx:57`, `RunDetail.tsx:72, 97`, `ToolkitRunDetail.tsx:89`).

**Mono:** `font-mono` is used 5 times (`MandatesView.tsx:107`, `RunFocus.tsx:107`, `LearnView.tsx:226, 278`, `TaskParts.tsx:25`). Hashes and signatures, the "records" in the token comment, are set in the sans: `AuditView.tsx:47-48`, `RunDetail.tsx:86, 408`.

**Small text:** `text-xs` 69 uses; the bottom-bar labels are `0.7rem` and the badge `0.65rem` (`Sidebar.tsx:95, 103`).

## 8. Theme and responsiveness

**Theme:** light only. No `dark:` class (0, [P1]), and no `prefers-color-scheme`, `color-scheme`, `data-theme` or custom variant in `src`, `index.html` or `vite.config.ts` [R]. Dark surfaces are one-offs: `bg-ink` code blocks (`LearnView.tsx:226`, `RoutingEditor.tsx:561`, `SetupView.tsx:145, 163`), the tooltip (`ui.tsx:157`), the navy band (`Landing.tsx:185`).

**Breakpoints:** Tailwind defaults (none declared in `index.css:3-31`). Variant counts [T1, P1]: `lg:` 46, `sm:` 38, `md:` 2 (`Landing.tsx:161`, `RealTest.tsx:50`), `xl:` 1 (`RunDetail.tsx:70`), `max-lg:` 2 (`Sidebar.tsx:69`). Sidebar alone has 23 of the 89. Thirteen `.tsx` files have no responsive variant, among them `RunFocus`, `DecisionPanel`, `Decide`, `SetupView`, `TestView`, `ToolkitRunDetail`, `WhatIf`, `AuditView`, `SignIn`.

**Small-screen shell:** `flex h-screen flex-col ... lg:flex-row` (`App.tsx:167`; `h-screen`, no `dvh` unit anywhere [R `dvh|svh`]). Below `lg` the sidebar moves to the bottom (`Sidebar.tsx:69`) with six items (`Sidebar.tsx:87`); the brand button and the collapse toggle are hidden (`Sidebar.tsx:75, 123`) and a small mark appears in the status strip instead (`App.tsx:177-183`).

**Fixed dimensions that do not adapt below their breakpoint:**
- `grid-cols-4` pipeline at every width (`RunDetail.tsx:154`).
- `grid-cols-[8rem_1fr_auto]` (`RoutingEditor.tsx:433`) and `grid-cols-2` (`RoutingEditor.tsx:485`), unprefixed.
- Tooltip `w-60`, absolutely centred on its trigger (`ui.tsx:157`).
- `w-36` input in the top strip (`SignIn.tsx:57`); `w-32` inputs (`WhatIf.tsx:34`).
- Stats row `flex gap-7` with no wrap (`InboxView.tsx:229`).
- Tables without a horizontal scroll wrapper: `RunDetail.tsx:207`, `WhatIf.tsx:78` (the audit table has one, `AuditView.tsx:25`).
- `pr-24` on a code block (`LearnView.tsx:226`); `whitespace-nowrap` on every `Pill` (`ui.tsx:15`).
- Fixed side columns apply only from `lg`: `24rem` (`InboxView.tsx:291`), `22rem` (`RunsView.tsx:181`), `17rem` (`LearnView.tsx:63`); sidebar `lg:w-56` / `lg:w-[4.5rem]` (`Sidebar.tsx:69`).

## 9. Motion

**Where it is defined:** almost all in `index.css:94-345` as named classes (section 1). TSX adds six Tailwind transition utilities with their own durations: `App.tsx:210, 225` (300 ms), `Landing.tsx:272` and `DecisionPanel.tsx:179` (200 ms), `ui.tsx:15, 157` (150 ms) [R `transition-[a-z]+|duration-\d+`]. No animation library is installed (`frontend/package.json` dependencies: tailwind, lucide-react, react, react-dom).

**Timed sequences in JS:** the guided run stages a fixed 1100 ms + 1500 ms opening before showing the real state (`RunFocus.tsx:53-60, 144-145`); the landing card loops forever at 1100 / 1100 / 2600 ms with no pause control (`Landing.tsx:72, 87-98`); one smooth scroll (`DecisionPanel.tsx:76`).

**Entrances rely on `@starting-style`** (`index.css:200, 210, 223, 274, 284, 297`).

**`prefers-reduced-motion` is handled in CSS** at `index.css:36-40` (scroll) and `index.css:354-415`, which replaces movement with fades for `.enter .enter-slip .rise .screen .view .pop .medal .drawer .drawer-veil .station .station-text .segment`, stops the pulses (`.hold-dot`, `.station-live`, `.start-here`, `.station-stop`) and removes transitions on `.meter-fill .track-fill .side .lift .pressable`.

**Not covered by that block:** the six Tailwind transition utilities above (one is a rotation, `DecisionPanel.tsx:179`), `.tab-line` (`index.css:139-143`), and all JS timing; there is no `matchMedia` or `prefers-reduced-motion` check in any `.ts`/`.tsx` [R `matchMedia|prefers-reduced-motion`].

## 10. Screenshots

Thirteen PNGs, written between 2026-10-05 19:30 and 2026-10-06 14:34 (PowerShell `Get-ChildItem ... | Sort LastWriteTime`). **All predate the prototypes (18:18) and the two later rebuilds, so none shows the current interface** (sidebar, inbox, status strip, serif headlines: `Sidebar.tsx:16-23`, `App.tsx:167-199`). Twelve were opened; `ui-brand2.png` was not.

**Design A, green and cream (first commit look):**
- `approval.png` (10-05 19:30): grey-green page, near-white cards with thin borders and small corners, a grotesque sans. Header has a black wordmark with a tagline, centred tabs Runs / Mandates / Audit log (active tab is a dark filled pill) and "Payments via mock" + "Audit log intact" on the right. Left column: "Give the agent a task" with a select, four task cards, a textarea and a runs list. Right: title card, a tan-headed approval slip with a large `$240.00`, a red-outlined "Reject payment" and a dark-green rectangular "Approve payment", a three-column comparison table, then "What happened" and "Firewall rules" cards. Dense, two columns, many boxes.
- `injection.png` (10-05 19:30): same shell; a blocked run with a pink banner, timeline and rule list with red crosses, amber hands and green ticks.
- `motion-check.png` (10-06 11:07): same as `approval.png` with a dot before the slip heading.
- `ui-blocked.png` (11:15): same shell plus a four-station pipeline (Agent, Firewall, You, Payment) with red connectors, a red-bordered "Blocked before any money moved" card with a struck-through `$499.00`, and green budget bars in the left panel.
- `ui-paid.png` (11:15): Audit log tab; one full-width six-column table, hashes in the sans face, tight rows.

**Design B, PayPal blue and gold, same three-tab shell:**
- `ui-brand.png` (11:24): the `ui-blocked` screen re-skinned: blue two-tone wordmark, light-blue active tab with a gold count, navy pipeline station, white cards with larger corners on cool grey, blue budget bars. Words run together in this capture.
- `console-layout.png` (11:37): left column is now a budget card and a "Runs" card with a blue "New task" button, filter chips and a scrolling list; right pane has the pipeline, a pale-yellow approval slip with pill-shaped red-outline Reject and gold Approve, the comparison table and two lower cards. Very dense.
- `toolkit-approval.png` (14:21): same shell for the support agent: a message card showing injected text, a slip "Accept a dispute claim and refund the customer" `$185.00`, key-value facts, and a card of nested bordered rows.

**Design C, blue and gold with a five-item top nav:**
- `ui-home.png` (14:34): Home / Approvals 24 / Activity / Rules / Audit log with an underline on the active item, "PayPal Sandbox" chip on the right. A dashboard: heading "Your agents, your rules", a "24 actions are on hold" card with a gold button, a budget card (one red bar), a "Give an agent something to do" card with a segmented control, four tiles and a text field, then "Latest activity".
- `ui-approvals.png` (14:34): same nav; a "Waiting for you (24)" list on the left and the same slip and cards as `toolkit-approval.png` on the right.

**Landing (blue and gold):**
- `landing.png`, `landing2.png` (11:31): white page, wordmark and an outlined "Open the console" pill, a heavy navy sans headline (second line bright blue in `landing2`), grey paragraph, gold pill button, a story card with amount, pipeline and note; a grey "How it works" band with three steps; a navy rounded band with a gold button.

**Same or different:** A is a different design from everything else (colour, font, button shape). B, C and the landing share one palette, font and pill buttons but are three different shells. The current code is a fourth shell with a serif added.

**Where the code contradicts the screenshots:**
- Landing headline is now serif with an italic blue second line (`Landing.tsx:129-135`), headings are serif (`Landing.tsx:160, 187`), the header has a shield mark and language switch (`Landing.tsx:110-121`), step one is "You set the rules" (`Landing.tsx:165`), the band says "Eight ready-made tasks" (`Landing.tsx:189`; screenshot: "Four").
- Top tab navigation, the "Give the agent a task" panel, the Home dashboard and the "Audit log intact" indicator no longer exist; none of those strings is in `src` [R on the quoted strings returns nothing].
- The pipeline station is labelled "Rules", not "Firewall" (`lib.ts:244`).
- Still present from the screenshots: the pipeline (`RunDetail.tsx:152-188`), the yellow approval slip, blocked card, comparison table and receipt (`RunDetail.tsx:202-411`), the audit table (`AuditView.tsx:26-52`), budget meters (`ui.tsx:51-85`).

## Tooling notes for whoever runs the audit (from this session, not from the repo)
- The Bash tool here runs through an `rtk` wrapper that truncates git output (commit subjects cut, 50-line cap: Bash reported 50 commits where `git rev-list --count HEAD` gives 61). Git was run through PowerShell instead.
- GNU grep 3.0 in Git Bash rejects `[^]]` and `-P` in this locale; `[^] ]` with `LC_ALL=C` works.
- MCP servers that need authorisation before use and cannot be authorised from a non-interactive session: context7, figma, sentry, and the design/engineering connectors (asana, atlassian, intercom, linear, notion, slack, datadog, pagerduty). The owner has to authorise them in an interactive session (`/mcp`) or in claude.ai connector settings.
- The github MCP server is configured but failed to connect (HTTP 400, "Authorization header is badly formatted").
- Browser tooling (chrome-devtools and playwright MCP servers) is listed as available. Nothing was run in a browser for this map.
- The repo root has no `openspec/` folder and no design-system document; the only design sources are `src/index.css`, `design/` and `CLAUDE.md:10` ("tokens in `src/index.css`") (`ls -la` on ROOT and `docs/`).

## Inferred or not verified (part 2)

- Nothing was run in a browser and no server was started: every statement about what a screen shows at runtime (for example that Activity renders ApprovalSlip with working approve/reject buttons, or how the layout behaves on a narrow screen) is read from code, not observed.
- That App.css is the Vite + React starter stylesheet is inferred from its selectors (.hero, .vite, .framework, #next-steps) and from it being added in the first commit and never modified.
- The pixel/rem equivalents implied for Tailwind utilities (rounded-lg, text-sm, the sm/lg breakpoints) come from Tailwind's defaults as I know them, not from a file in the repo.
- Matching screenshots to commits is inferred from file modification times against commit times and from the look matching the tokens in 265e26e:frontend/src/index.css; the old code was not run.
- ui-brand2.png was not opened; it is assumed to belong with ui-brand.png because of its name and timestamp (11:25).
- The navigation models at commits 3405992 and 59cc52c are described from their commit messages only; the code at those commits was not read and no screenshot of them exists.
- The count of five layout/navigation changes and the S/V/M labels in the history table are my classification of commit subjects, bodies and diff stats.
- Class counts come from tokenising className strings; classes assembled by string concatenation could be slightly miscounted. The main counts were cross-checked with a second method (PowerShell Select-String) and agreed.
- The per-colour tally was run over .tsx and .ts files together, while most other tallies are .tsx only.
- Whether reduced-motion users are actually affected by the uncovered items (Tailwind transition utilities, scrollIntoView smooth, timed sequences) depends on browser behaviour and was not tested.
- That pre blocks without font-mono still render in JetBrains Mono through Tailwind's base styles is assumed, not verified.
- The odd text spacing visible in approval.png (space before punctuation) and ui-brand.png (words run together) is reported as seen; its cause (font loading at capture time or real rendering) is unknown.
- favicon.svg and icons.svg in frontend/public are reported as unreferenced because index.html and src do not mention them; whether a browser or the nginx config serves the favicon anyway was not tested.
- The count of at least 12 hand-built cards and at least 9 hand-built pills is from targeted greps and reading, so more may exist.
- frontend/public/guide images, design/base.js internals and the built frontend/dist folder were not examined; dist may be stale.
- MCP server availability and the rtk wrapper are observations about this session's environment, not facts about the repository, and may differ in another window.
