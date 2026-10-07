import { ChevronDown, FileSearch, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import { Decide } from './Decide'
import { SIGNALS } from './Dossier'
import { money, runTitle, toolLabel } from './lib'
import { RunDetail } from './RunDetail'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Drawer, Hint } from './ui'
import { useTurn } from './useTurn'

const SHOWN = 3

interface Props {
  run: Run
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  // Smaller type, for the panel beside the inbox list.
  compact?: boolean
  // Open the dossier in place, under the decision, instead of in a sheet over the screen.
  inline?: boolean
  onError: (message: string) => void
}

type Behind = Omit<Props, 'compact' | 'inline'>

/** Everything behind a task: the message, the facts, the dossier, the log and the proof. */
function TaskDetail({ run, events, mandates, catalog, toolkit, onError }: Behind) {
  return run.kind === 'toolkit' ? (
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
  )
}

/** The same, one step away in a sheet, for a task that has the whole screen. */
export function TaskSheet({ onClose, ...task }: Behind & { onClose: () => void }) {
  return (
    <Drawer label="Everything about this task" onClose={onClose}>
      <TaskDetail {...task} />
    </Drawer>
  )
}

/** A request that is waiting: how much, what, why it stopped, and the answer. */
export function DecisionPanel({
  run,
  events,
  mandates,
  catalog,
  toolkit,
  compact,
  inline,
  onError,
}: Props) {
  const [open, setOpen] = useState(false)
  const below = useRef<HTMLDivElement>(null)
  // Opening the dossier in place brings it into view; the decision stays just above it.
  useEffect(() => {
    if (inline && open) below.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [inline, open])
  const support = run.kind === 'toolkit'
  const route = (support ? run.current?.routing?.route : run.routing?.route) ?? []
  const approved = (run.approvals ?? []).filter((a) => a.approved).map((a) => a.approver)
  const { turn, approvers } = useTurn(route, approved)

  // Signs in the message itself belong next to the reasons, not a click away.
  const [signals, setSignals] = useState<string[]>([])
  useEffect(() => {
    let current = true
    api.dossier(run.id).then(
      (d) => current && setSignals((d.signals ?? []).filter((s) => SIGNALS[s]?.warn)),
      () => {},
    )
    return () => {
      current = false
    }
  }, [run.id])

  const what = support
    ? run.current
      ? toolLabel(run.current.tool)
      : runTitle(run)
    : (run.intent?.description ?? runTitle(run))
  const amount = support ? (run.current?.facts.amount ?? run.amount) : run.intent?.amount
  const currency = run.intent?.currency ?? run.current?.facts.currency ?? 'USD'
  const to = support ? (run.current?.routing?.subject ?? run.counterparty) : run.intent?.payee
  const reasons = support
    ? (run.current?.routing?.reasons ?? run.current?.decision.reasons ?? [])
    : (run.decision?.rules.filter((r) => r.outcome !== 'ALLOW').map((r) => r.message) ?? [])
  const slots = route.reduce((n, s) => n + s.approvals, 0)
  // The reasons that matter most, a few at a time; the rest are in the dossier.
  const why = [...reasons, ...signals.map((s) => SIGNALS[s].text)]

  return (
    <div className="flex w-full flex-col items-center text-center">
      <p className="eyebrow text-hold">
        <span className="hold-dot" aria-hidden /> The agent stopped
        {slots > 1 && (
          <span>
            · approval {approved.length + 1} of {slots}
          </span>
        )}
      </p>
      {amount != null && (
        <p
          className={`figure mt-4 ${compact ? 'text-[clamp(2.75rem,5vw,4rem)]' : 'text-[clamp(3.5rem,10vw,6.5rem)]'}`}
        >
          {money(amount, currency)}
        </p>
      )}
      <p className={`mt-3 max-w-[44ch] text-muted ${compact ? '' : 'text-lg'}`}>
        {what}
        {to && (
          <>
            , to <span translate="no">{to}</span>
          </>
        )}
      </p>

      <ul className={`w-full max-w-xl space-y-2 text-left ${compact ? 'mt-6' : 'mt-8'}`}>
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

      <div className={`[&>div]:items-center ${compact ? 'mt-6' : 'mt-8'}`}>
        <Decide
          key={approved.length}
          runId={run.id}
          approveLabel={support ? 'Approve' : 'Approve payment'}
          rejectLabel={support ? 'Reject' : 'Reject payment'}
          approvers={approvers}
          onError={onError}
        />
      </div>
      <p className="mt-6 flex items-center gap-1.5">
        <button
          onClick={() => setOpen(inline ? !open : true)}
          aria-expanded={inline ? open : undefined}
          className="flex items-center gap-2 font-semibold text-brand-deep hover:text-brand"
        >
          <FileSearch className="size-4" aria-hidden />
          {inline && open ? 'Hide the dossier' : 'See the full dossier'}
          {inline && (
            <ChevronDown
              className={`size-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
              aria-hidden
            />
          )}
        </button>
        <Hint>
          What is on record about this customer and this action: past requests, what PayPal says,
          and signs that the message was written to steer the agent.
        </Hint>
      </p>
      {open && !inline && (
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
      {open && inline && (
        <div ref={below} className="view mt-8 w-full scroll-mt-4 border-t border-line pt-6 text-left">
          <TaskDetail
            run={run}
            events={events}
            mandates={mandates}
            catalog={catalog}
            toolkit={toolkit}
            onError={onError}
          />
        </div>
      )}
    </div>
  )
}
