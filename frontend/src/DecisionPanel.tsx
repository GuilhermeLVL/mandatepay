import {
  Bot,
  ChevronDown,
  Copy,
  FileSearch,
  Headset,
  ShoppingCart,
  TriangleAlert,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { agentName, registeredAgents } from './agents'
import { api } from './api'
import { Decide } from './Decide'
import { SIGNALS } from './Dossier'
import {
  money,
  requestParty,
  requestReasons,
  requestTitle,
  routeOf,
  sameAmountBefore,
  when,
} from './lib'
import { RequestDetail } from './RequestDetail'
import { RunDetail } from './RunDetail'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Drawer, Hint, Sheet, TextLink } from './ui'
import { useTurn } from './useTurn'

const SHOWN = 3

interface Props {
  run: Run
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  // Open the dossier in place, under the decision, instead of in a sheet over the screen.
  inline?: boolean
  onDone?: (approved: boolean) => void
  onError: (message: string) => void
}

type Behind = Omit<Props, 'inline' | 'onDone'>

/** Everything behind a task: the message, the facts, the dossier, the log and the proof. */
function TaskDetail({ run, events, mandates, catalog, toolkit, onError }: Behind) {
  return run.kind === 'request' ? (
    <RequestDetail run={run} onError={onError} />
  ) : run.kind === 'toolkit' ? (
    <ToolkitRunDetail
      run={run}
      events={events}
      risk={toolkit?.risk ?? {}}
      onError={onError}
    />
  ) : (
    <RunDetail
      run={run}
      events={events}
      mandate={mandates.find((m) => m.id === run.mandate_id)}
      merchants={catalog?.merchants ?? []}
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
  inline,
  onDone,
  onError,
}: Props) {
  const [open, setOpen] = useState(false)
  const below = useRef<HTMLDivElement>(null)
  // Opening the dossier in place brings it into view; the decision stays just above it.
  useEffect(() => {
    if (inline && open) below.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [inline, open])
  const support = run.kind === 'toolkit'
  const asked = run.kind === 'request'
  const route = routeOf(run)
  const approved = (run.approvals ?? []).filter((a) => a.approved).map((a) => a.approver)
  const { turn, approvers } = useTurn(route, approved)

  // The groups there are, for handing the step to another one.
  const [groups, setGroups] = useState<string[]>([])
  useEffect(() => {
    api.routing().then(
      (doc) => setGroups(doc.groups.map((g) => g.name)),
      () => {},
    )
  }, [])
  // Signs in the message itself belong next to the reasons, not a click away.
  const [signals, setSignals] = useState<string[]>([])
  // The same amount, already let through for the same party: the look of a duplicate.
  const [twin, setTwin] = useState<{ at: string } | null>(null)
  useEffect(() => {
    let current = true
    api.dossier(run.id).then(
      (d) => {
        if (!current) return
        setSignals((d.signals ?? []).filter((s) => SIGNALS[s]?.warn))
        setTwin(
          sameAmountBefore(d.related ?? [], run.id, run.intent?.amount ?? run.current?.facts.amount ?? run.amount),
        )
      },
      () => {},
    )
    return () => {
      current = false
    }
  }, [run.id, run.intent?.amount, run.current?.facts.amount, run.amount])

  const what = requestTitle(run)
  const amount = asked
    ? run.amount
    : support
      ? (run.current?.facts.amount ?? run.amount)
      : run.intent?.amount
  const currency = run.currency ?? run.intent?.currency ?? run.current?.facts.currency ?? 'USD'
  const to = requestParty(run)
  const reasons = asked
    ? requestReasons(run)
    : support
    ? (run.current?.routing?.reasons ?? run.current?.decision.reasons ?? [])
    : (run.decision?.rules.filter((r) => r.outcome !== 'ALLOW').map((r) => r.message) ?? [])
  const slots = route.reduce((n, s) => n + s.approvals, 0)
  // The reasons that matter most, a few at a time; the rest are in the dossier.
  const why = [...reasons, ...signals.map((s) => SIGNALS[s].text)]

  const Agent = asked ? Bot : support ? Headset : ShoppingCart

  return (
    <Sheet className="deal w-full overflow-hidden text-left">
      <div className="px-6 pt-7 pb-6 sm:px-8">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-muted">
          <Agent className="size-4" aria-hidden />
          {asked ? (
            <>
              <span translate="no">{agentName(run.agent ?? '')}</span> asks to
            </>
          ) : support ? (
            'The support agent wants'
          ) : (
            'The buying agent wants'
          )}
          {slots > 1 && (
            <span className="text-hold">
              · approval {approved.length + 1} of {slots}
            </span>
          )}
        </p>
        <h1 className="title mt-2.5 text-title">{what}</h1>
        {(amount != null || to) && (
          <p className="mt-2 text-muted">
            {amount != null && (
              <strong translate="no" className="figure text-xl text-ink">
                {money(amount, currency)}
              </strong>
            )}
            {to && (
              <>
                {' '}
                to <span translate="no">{to}</span>
              </>
            )}
          </p>
        )}
      </div>

      <div className="grid gap-x-4 gap-y-2 border-t border-line px-6 py-5 sm:grid-cols-[9rem_1fr] sm:px-8">
        <h2 className="pt-0.5 text-sm font-bold text-muted">Why it stopped</h2>
        <div>
          <ul className="space-y-2">
            {twin && (
              <li className="enter flex gap-2.5 text-stop">
                <Copy className="mt-1 size-4 shrink-0" aria-hidden />
                <span>
                  The same amount was already approved before,{' '}
                  <span translate="no">{when(twin.at)}</span>. Check that it is not a duplicate.
                </span>
              </li>
            )}
            {why.slice(0, SHOWN).map((reason) => (
              <li key={reason} className="enter flex gap-2.5">
                <TriangleAlert className="mt-1 size-4 shrink-0 text-hold" aria-hidden />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
          {why.length > SHOWN && (
            <TextLink onClick={() => setOpen(true)} className="mt-2 text-sm">
              +{why.length - SHOWN} more in the dossier
            </TextLink>
          )}
          {turn && (
            <p className="mt-3 text-sm font-semibold text-hold">
              This step is for the group <span translate="no">{turn}</span>
            </p>
          )}
          <p className="mt-3 flex items-center gap-1.5 text-sm">
            <TextLink onClick={() => setOpen(inline ? !open : true)} aria-expanded={inline ? open : undefined}>
              <FileSearch className="size-4" aria-hidden />
              {inline && open ? 'Hide the dossier' : 'See the full dossier'}
              {inline && (
                <ChevronDown
                  className={`size-4 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
                  aria-hidden
                />
              )}
            </TextLink>
            <Hint>
              What is on record about this customer and this action: past requests, what PayPal says,
              and signs that the message was written to steer the agent.
            </Hint>
          </p>
        </div>
      </div>

      <div className="border-t border-line bg-wash px-6 py-6 sm:px-8">
        <Decide
          // A new turn each time the request is theirs to answer again: after one approval of
          // several, and after it is handed to another group.
          key={`${approved.length}:${routeOf(run).map((s) => s.group).join('>')}`}
          runId={run.id}
          approveLabel={
            <>
              {support || asked ? 'Approve' : 'Approve payment'}
              {amount != null && <span translate="no">{money(amount, currency)}</span>}
            </>
          }
          rejectLabel={support || asked ? 'Reject' : 'Reject payment'}
          outside={asked}
          more={{
            groups: groups.filter((g) => g !== turn),
            asked: asked && amount != null ? { amount: String(amount), currency } : undefined,
            agents: asked ? registeredAgents().map((a) => ({ id: a.id, name: a.name })) : undefined,
            agent: run.agent,
          }}
          effect={
            <>
              {asked ? (
                <>
                  The agent is told it may go ahead: <span translate="no">{what}</span>
                  {amount != null && <strong translate="no"> ({money(amount, currency)})</strong>}
                </>
              ) : support ? (
                <>
                  The agent goes ahead on PayPal: <span>{what}</span>
                  {amount != null && <strong translate="no"> ({money(amount, currency)})</strong>}
                </>
              ) : (
                <>
                  {amount != null && <strong translate="no">{money(amount, currency)} </strong>}
                  is paid through PayPal: <span>{what}</span>
                </>
              )}
              {to && (
                <>
                  , to <strong translate="no">{to}</strong>
                </>
              )}
              .
            </>
          }
          approvers={approvers}
          onDone={onDone}
          onError={onError}
        />
      </div>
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
        <div ref={below} className="view scroll-mt-4 border-t border-line px-6 py-6 sm:px-8">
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
    </Sheet>
  )
}
