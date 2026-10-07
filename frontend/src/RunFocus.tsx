import {
  ArrowRight,
  Banknote,
  Bot,
  Check,
  FileSearch,
  FlaskConical,
  Hand,
  Inbox,
  X,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { DecisionPanel, TaskSheet } from './DecisionPanel'
import {
  money,
  narrate,
  pipeline,
  provenance,
  runTitle,
  toolkitPipeline,
  type Provenance,
  type Station,
  type StationState,
} from './lib'
import type { Navigate } from './route'
import { Pipeline } from './RunDetail'
import type { AgentKind } from './TaskLauncher'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Hint, PageHeader, Sheet, TextLink } from './ui'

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
  // The opening has been shown once; coming back to this task does not replay it.
  onPlayed: () => void
  onError: (message: string) => void
}

// The path is the point of the guide, so it is shown even when the server answers at once:
// the agent asks, then the rules check, then whatever really happened. Each act sets the first
// two stations; the person and PayPal have not been reached yet.
const OPENING: { stations: [StationState, StationState]; text: string; ms: number }[] = [
  { stations: ['active', 'idle'], text: 'The agent is putting the request together…', ms: 1100 },
  {
    stations: ['done', 'active'],
    text: 'The rules are checking it. No AI takes part in this.',
    ms: 1500,
  },
]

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

/** Who wrote a request and what of it reached PayPal, as two labels. */
export function Origin({ origin }: { origin: Provenance }) {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-2 text-sm">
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
  )
}

/** The frame of a request being followed: where you are, what was asked, and the step on a card. */
function Stage({
  agent,
  title,
  children,
}: {
  agent: string
  title: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto w-full max-w-7xl py-7">
      <PageHeader
        eyebrow={
          <>
            <FlaskConical className="size-3.5" aria-hidden /> Test · {agent}
          </>
        }
        title={title}
      />
      <Sheet className="view mt-5 flex flex-col items-center px-5 py-12 text-center sm:px-10">
        {children}
      </Sheet>
    </div>
  )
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
  onPlayed,
  onError,
}: Props) {
  // Everything behind the screen (facts, dossier, log, proof) is one step away, in a sheet.
  const [open, setOpen] = useState(false)

  // How far the opening has played for this run: 0 and 1 are staged, 2 is the run as it is.
  const runId = run?.id
  const [act, setAct] = useState(fresh ? 0 : 2)
  // The parent remounts this component for each run, so the opening starts from the top.
  useEffect(() => {
    if (!fresh) return
    const first = window.setTimeout(() => setAct(1), OPENING[0].ms)
    const second = window.setTimeout(() => setAct(2), OPENING[0].ms + OPENING[1].ms)
    return () => {
      window.clearTimeout(first)
      window.clearTimeout(second)
    }
  }, [runId, fresh])

  const step = act < 2 ? 1 : runStep(run)
  useEffect(() => onStep(step), [step, onStep])
  const played = act === 2 && fresh && run !== undefined
  useEffect(() => {
    if (played) onPlayed()
  }, [played, onPlayed])

  if (!run) {
    return (
      <section className="screen grid min-h-full place-items-center text-lg text-muted">
        Handing the task to the agent.
      </section>
    )
  }

  const support = run.kind === 'toolkit'
  const story = narrate(run)
  const origin = provenance(run, toolkit?.source ?? '')
  const reviewed = events.some((e) => e.type === 'tool_call_reviewed' && e.payload.approved)
  const actual = support ? toolkitPipeline(run, reviewed) : pipeline(run)
  const stations: Station[] =
    act < 2
      ? actual.map((s, i) => ({ ...s, state: OPENING[act].stations[i] ?? 'idle', note: '' }))
      : actual
  const amount = support
    ? (run.current?.facts.amount ?? run.amount)
    : (run.intent?.amount ?? run.receipt?.amount)
  const currency = run.intent?.currency ?? run.current?.facts.currency ?? 'USD'

  // What to try after this one: the next ready-made task, across both agents.
  const all = [
    ...(catalog?.scenarios ?? []).map((s) => ({ ...s, kind: 'buyer' as AgentKind })),
    ...(toolkit?.scenarios ?? []).map((s) => ({ ...s, kind: 'merchant' as AgentKind })),
  ]
  const next = run.scenario ? all[all.findIndex((s) => s.id === run.scenario) + 1] : undefined
  // A ready-made task goes by its name, which reads better than the text handed to the agent.
  const title = all.find((s) => s.id === run.scenario)?.label ?? runTitle(run)

  if (step === 1) {
    const live = stations.find((s) => s.state === 'active' || s.state === 'hold')
    return (
      <Stage key="watch" agent={support ? 'Support agent' : 'Buying agent'} title={title}>
        <div className="w-full max-w-2xl">
          <Pipeline stations={stations} />
        </div>
        <p className="mt-10 min-h-8 text-lg font-semibold" role="status">
          {act < 2 ? OPENING[act].text : (live?.note ?? story.text)}
        </p>
        {origin.agent === 'model' && (
          <p className="mt-2 text-sm text-muted">
            A real model is reading the request, so this can take a few seconds.
          </p>
        )}
      </Stage>
    )
  }

  if (step === 2) {
    return (
      <Stage key="decide" agent={support ? 'Support agent' : 'Buying agent'} title={title}>
        <div className="w-full max-w-3xl">
        <DecisionPanel
          run={run}
          events={events}
          mandates={mandates}
          catalog={catalog}
          toolkit={toolkit}
          onError={onError}
        />
        </div>
        <TextLink onClick={() => onGo('home')} className="mt-6 text-sm">
          <Inbox className="size-4" aria-hidden /> Decide later, from the inbox
        </TextLink>
      </Stage>
    )
  }

  const good = story.tone === 'ok'
  const byPerson = support ? reviewed : Boolean(run.approval?.approved)
  const refused = run.approval?.approved === false || run.reason?.startsWith('Rejected by')
  const ending = good
    ? byPerson
      ? 'approved'
      : 'alone'
    : run.status === 'failed'
      ? 'failed'
      : refused
        ? 'refused'
        : 'blocked'
  return (
    <Stage key="result" agent={support ? 'Support agent' : 'Buying agent'} title={title}>
      <span
        className={`medal mb-7 grid size-24 place-items-center rounded-full text-figure ${good ? 'bg-mint-soft text-mint' : 'bg-stop-soft text-stop'}`}
      >
        {good ? <Check aria-hidden /> : <X aria-hidden />}
      </span>
      <h1 className="display max-w-[16ch] text-display">
        {HEADLINE[ending][0]} <em>{HEADLINE[ending][1]}</em>
      </h1>
      <p className="mt-4 max-w-prose text-lg text-muted">
        {!good && run.reason ? run.reason : story.text}
      </p>
      <p className="mt-2 mb-6 max-w-prose text-sm text-muted">
        {title.replace(/\.$/, '')}
        {amount != null && <> · {money(amount, currency)}</>}
      </p>
      <Origin origin={origin} />
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {waiting.length > 0 ? (
          <Button variant="primary" size="lg" onClick={() => onGo('home')}>
            <Hand className="size-4" aria-hidden /> Go to what is waiting for you
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        ) : (
          next && (
            <Button
              variant="primary"
              size="lg"
              onClick={() => onStart(next.kind, next.task, next.id)}
            >
              Next: <span className="font-semibold">{next.label}</span>
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          )
        )}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <TextLink onClick={() => setOpen(true)}>
          <FileSearch className="size-4" aria-hidden /> See what happened and the proof
        </TextLink>
        {waiting.length > 0 && next && (
          <TextLink onClick={() => onStart(next.kind, next.task, next.id)}>
            Next: {next.label}
          </TextLink>
        )}
        <TextLink onClick={() => onGo('test')}>
          <FlaskConical className="size-4" aria-hidden /> Run another test
        </TextLink>
      </div>
      {open && (
        <TaskSheet
          run={run}
          events={events}
          mandates={mandates}
          catalog={catalog}
          toolkit={toolkit}
          onClose={() => setOpen(false)}
          onError={onError}
        />
      )}
    </Stage>
  )
}
