import {
  ArrowRight,
  Banknote,
  Bot,
  Check,
  FileSearch,
  Hand,
  LayoutGrid,
  List,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from './api'
import { Decide } from './Decide'
import { SIGNALS } from './Dossier'
import {
  money,
  narrate,
  pipeline,
  provenance,
  runTitle,
  toolkitPipeline,
  toolLabel,
  type Station,
} from './lib'
import type { Navigate } from './route'
import { Pipeline, RunDetail } from './RunDetail'
import type { AgentKind } from './TaskLauncher'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Drawer, Hint } from './ui'
import { useTurn } from './useTurn'

interface Props {
  run: Run | undefined
  // Started just now: its path is played out. Anything else opens as it stands.
  fresh: boolean
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  // Other tasks waiting for a decision, the longest wait first.
  waiting: string[]
  onStart: (kind: AgentKind, task: string, scenario: string | null) => void
  onGo: Navigate
  // Which step of the guide is on screen, which can trail the run itself by a moment.
  onStep: (step: 1 | 2 | 3) => void
  onError: (message: string) => void
}

// The path is the point of the guide, so it is shown even when the server answers at once:
// the agent asks, then the rules check, then whatever really happened.
const OPENING: [Station['state'], Station['state'], string, number][] = [
  ['active', 'idle', 'The agent is putting the request together…', 1100],
  ['done', 'active', 'The rules are checking it. No AI takes part in this.', 1500],
]

const SHOWN = 3

// How a task ended, in a headline: the plain part, then the words that carry it.
const HEADLINE = {
  alone: ['Done,', 'on its own.'],
  approved: ['Done,', 'with approval.'],
  blocked: ['Blocked by', 'the rules.'],
  refused: ['The answer', 'was no.'],
  failed: ['It did', 'not finish.'],
} as const

// Who wrote the request, and what of it reached PayPal.
const WROTE = {
  script: 'Request written by a script',
  hand: 'Request built by hand',
  model: 'Request written by a real model',
} as const
const REACHED = {
  sandbox: 'Sent to the PayPal Sandbox',
  simulated: 'Simulated PayPal data',
  none: 'Nothing was sent to PayPal',
} as const

/** Where a run is in the guide: watching it, deciding on it, or looking at how it ended. */
export function runStep(run: Run | undefined): 1 | 2 | 3 {
  if (!run || run.status === 'running' || run.status === 'resuming') return 1
  return run.status === 'awaiting_approval' ? 2 : 3
}

/** One task, one full screen at a time: watch it travel, decide if it stops, see how it ended. */
export function RunFocus({
  run,
  fresh,
  events,
  mandates,
  catalog,
  toolkit,
  waiting,
  onStart,
  onGo,
  onStep,
  onError,
}: Props) {
  // Everything behind the screen (facts, dossier, log, proof) is one step away, in a sheet.
  const [open, setOpen] = useState(false)
  const support = run?.kind === 'toolkit'
  const route = (support ? run?.current?.routing?.route : run?.routing?.route) ?? []
  const approved = (run?.approvals ?? []).filter((a) => a.approved).map((a) => a.approver)
  const { turn, approvers } = useTurn(run?.status === 'awaiting_approval' ? route : [], approved)

  // How far the opening has played for this run: 0 and 1 are staged, 2 is the run as it is.
  const runId = run?.id
  const [act, setAct] = useState(fresh ? 0 : 2)
  // The parent remounts this component for each run, so the opening starts from the top.
  useEffect(() => {
    if (!fresh) return
    const first = window.setTimeout(() => setAct(1), OPENING[0][3])
    const second = window.setTimeout(() => setAct(2), OPENING[0][3] + OPENING[1][3])
    return () => {
      window.clearTimeout(first)
      window.clearTimeout(second)
    }
  }, [runId, fresh])

  const real = runStep(run)
  const step = act < 2 ? 1 : real
  useEffect(() => onStep(step), [step, onStep])

  // Signs in the message itself belong next to the reasons, not a click away.
  const [signals, setSignals] = useState<string[]>([])
  useEffect(() => {
    if (real !== 2 || !runId) return
    let current = true
    api.dossier(runId).then(
      (d) => current && setSignals((d.signals ?? []).filter((s) => SIGNALS[s]?.warn)),
      () => {},
    )
    return () => {
      current = false
    }
  }, [real, runId])

  if (!run) {
    return (
      <section className="screen grid min-h-full place-items-center text-lg text-muted">
        Handing the task to the agent.
      </section>
    )
  }

  const story = narrate(run)
  const origin = provenance(run, toolkit?.source ?? '')
  const reviewed = events.some((e) => e.type === 'tool_call_reviewed' && e.payload.approved)
  const actual = support ? toolkitPipeline(run, reviewed) : pipeline(run)
  const stations =
    act < 2
      ? actual.map((s, i) => ({ ...s, state: OPENING[act][i] ?? 'idle', note: '' }) as Station)
      : actual
  const what = support && run.current ? toolLabel(run.current.tool) : runTitle(run)
  const amount = support
    ? (run.current?.facts.amount ?? run.amount)
    : (run.intent?.amount ?? run.receipt?.amount)
  const currency = run.intent?.currency ?? run.current?.facts.currency ?? 'USD'
  const to = support ? (run.current?.routing?.subject ?? run.counterparty) : run.intent?.payee
  const reasons = support
    ? (run.current?.routing?.reasons ?? run.current?.decision.reasons ?? [])
    : (run.decision?.rules.filter((r) => r.outcome !== 'ALLOW').map((r) => r.message) ?? [])
  const slots = route.reduce((n, s) => n + s.approvals, 0)
  // The reasons that matter most, a few at a time; the rest are in the dossier.
  const why = [...reasons, ...signals.map((s) => SIGNALS[s].text)]

  // What to try after this one: the next ready-made task, across both agents.
  const all = [
    ...(catalog?.scenarios ?? []).map((s) => ({ ...s, kind: 'buyer' as AgentKind })),
    ...(toolkit?.scenarios ?? []).map((s) => ({ ...s, kind: 'merchant' as AgentKind })),
  ]
  const next = run.scenario ? all[all.findIndex((s) => s.id === run.scenario) + 1] : undefined
  // A ready-made task goes by its name, which reads better than the text handed to the agent.
  const title = all.find((s) => s.id === run.scenario)?.label ?? runTitle(run)

  const sheet = open && (
    <Drawer label="Everything about this task" onClose={() => setOpen(false)}>
      {support ? (
        <ToolkitRunDetail
          run={run}
          events={events}
          risk={toolkit?.risk ?? {}}
          decide={false}
          onError={onError}
        />
      ) : (
        <RunDetail
          run={run}
          events={events}
          mandate={mandates.find((m) => m.id === run.mandate_id)}
          merchants={catalog?.merchants ?? []}
          decide={false}
          onError={onError}
        />
      )}
    </Drawer>
  )

  if (step === 1) {
    const live = stations.find((s) => s.state === 'active' || s.state === 'hold')
    return (
      <section
        key="watch"
        className="screen mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center px-5 py-12 text-center"
      >
        <p className="eyebrow">{support ? 'Support agent' : 'Buying agent'}</p>
        <h1 className="display mt-4 max-w-[20ch] text-[clamp(2.2rem,5vw,3.75rem)]">
          {title}
        </h1>
        <div className="mt-12 w-full max-w-2xl">
          <Pipeline stations={stations} />
        </div>
        <p className="mt-10 min-h-8 text-xl font-semibold" role="status">
          {act < 2 ? OPENING[act][2] : (live?.note ?? story.text)}
        </p>
        {origin.agent === 'model' && (
          <p className="mt-2 text-sm text-muted">
            A real model is reading the request, so this can take a few seconds.
          </p>
        )}
      </section>
    )
  }

  if (step === 2) {
    return (
      <section
        key="decide"
        className="screen mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-5 py-12 text-center"
      >
        <p className="eyebrow text-hold">
          <span className="hold-dot" aria-hidden /> The agent stopped
          {slots > 1 && (
            <span>
              · approval {approved.length + 1} of {slots}
            </span>
          )}
        </p>
        {amount != null && (
          <p className="figure mt-4 text-[clamp(3.5rem,10vw,6.5rem)]">{money(amount, currency)}</p>
        )}
        <p className="mt-3 max-w-[44ch] text-lg text-muted">
          {what}
          {to && (
            <>
              , to <span translate="no">{to}</span>
            </>
          )}
        </p>

        <ul className="mt-8 w-full space-y-2 text-left">
          {why.slice(0, SHOWN).map((reason) => (
            <li key={reason} className="enter flex gap-3 rounded-2xl bg-hold-soft px-4 py-3">
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-hold" aria-hidden />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
        {why.length > SHOWN && (
          <button
            onClick={() => setOpen(true)}
            className="mt-3 text-sm font-semibold text-hold hover:underline"
          >
            +{why.length - SHOWN} more in the dossier
          </button>
        )}
        {turn && (
          <p className="mt-5 text-sm font-semibold text-hold">
            This step is for the group <span translate="no">{turn}</span>
          </p>
        )}

        <div className="mt-8 [&>div]:items-center">
          <Decide
            key={approved.length}
            runId={run.id}
            approveLabel={support ? 'Approve' : 'Approve payment'}
            rejectLabel={support ? 'Reject' : 'Reject payment'}
            approvers={approvers}
            onError={onError}
          />
        </div>
        <button
          onClick={() => setOpen(true)}
          className="mt-6 flex items-center gap-2 font-semibold text-brand-deep hover:text-brand"
        >
          <FileSearch className="size-4" aria-hidden /> See the full dossier
        </button>
        <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold text-muted">
          <button onClick={() => onGo('home')} className="flex items-center gap-1.5 hover:text-ink">
            <LayoutGrid className="size-4" aria-hidden /> Decide later
          </button>
          {waiting.length > 0 && (
            <button
              onClick={() => onGo('approvals')}
              className="flex items-center gap-1.5 hover:text-ink"
            >
              <List className="size-4" aria-hidden /> See everything that is waiting
            </button>
          )}
        </div>
        {sheet}
      </section>
    )
  }

  const good = story.tone === 'ok'
  const byPerson = support ? reviewed : Boolean(run.approval?.approved)
  const refused = run.approval?.approved === false || run.reason?.startsWith('Rejected by')
  const ending = good ? (byPerson ? 'approved' : 'alone') : run.status === 'failed' ? 'failed' : refused ? 'refused' : 'blocked'
  return (
    <section
      key="result"
      className="screen mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center px-5 py-12 text-center"
    >
      <span
        className={`medal mb-7 grid size-24 place-items-center rounded-full text-5xl ${good ? 'bg-mint-soft text-mint' : 'bg-stop-soft text-stop'}`}
      >
        {good ? <Check aria-hidden /> : <X aria-hidden />}
      </span>
      <h1 className="display max-w-[16ch] text-[clamp(2.6rem,6vw,4.75rem)]">
        {HEADLINE[ending][0]} <em>{HEADLINE[ending][1]}</em>
      </h1>
      <p className="mt-4 max-w-[52ch] text-lg text-muted">
        {!good && run.reason ? run.reason : story.text}
      </p>
      <p className="mt-2 max-w-[60ch] text-sm text-muted">
        {title.replace(/\.$/, '')}
        {amount != null && <> · {money(amount, currency)}</>}
      </p>
      <ul className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm">
        <li className="flex items-center gap-2 rounded-full bg-paper px-3.5 py-1.5">
          <Bot className="size-4 text-muted" aria-hidden />
          {WROTE[origin.agent]}
          <Hint>
            Whoever writes the request, the same rules judge it. A script only makes the example
            end the same way every time.
          </Hint>
        </li>
        <li
          className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 ${origin.paypal === 'sandbox' ? 'bg-mint-soft text-mint' : 'bg-paper'}`}
        >
          <Banknote className="size-4" aria-hidden />
          {REACHED[origin.paypal]}
          {origin.reference && (
            <span translate="no" className="font-mono text-xs">
              {origin.reference}
            </span>
          )}
          <Hint>
            A sandbox call is a real request to PayPal's servers with test money. Simulated means
            it never left this server.
          </Hint>
        </li>
      </ul>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button className="px-6 py-3" onClick={() => setOpen(true)}>
          <FileSearch className="size-4" aria-hidden /> See what happened and the proof
        </Button>
        {waiting.length > 0 && (
          <Button
            variant="approve"
            className="px-6 py-3"
            onClick={() => onGo('run', waiting[0])}
          >
            <Hand className="size-4" aria-hidden /> Next decision
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        )}
        {next && (
          <Button
            variant="primary"
            className="px-7 py-3.5 text-base"
            onClick={() => onStart(next.kind, next.task, next.id)}
          >
            Next: <span className="font-semibold">{next.label}</span>
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        )}
      </div>
      <button
        onClick={() => onGo('home')}
        className="mt-6 flex items-center gap-2 font-semibold text-brand-deep hover:text-brand"
      >
        <LayoutGrid className="size-4" aria-hidden /> Choose another
      </button>
      {sheet}
    </section>
  )
}
