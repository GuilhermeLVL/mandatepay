import {
  CircleCheck,
  Download,
  Headset,
  Lightbulb,
  Plus,
  ScrollText,
  ShoppingCart,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from './api'
import { clock, money, runTitle, STATUS } from './lib'
import { RunDetail } from './RunDetail'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type { AuditEvent, Catalog, Insights, Mandate, Run, ToolkitInfo } from './types'
import { Button, Pill, Sheet } from './ui'

interface Props {
  // 'approvals' shows only what waits for a person; 'activity' shows everything, filterable.
  mode: 'approvals' | 'activity'
  runs: Run[]
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  selectedId: string | null
  onSelect: (id: string) => void
  onNewTask: () => void
  onOpenAudit: () => void
  onToolkitChange: (info: ToolkitInfo) => void
  onError: (message: string) => void
}

const FILTERS = {
  All: () => true,
  Waiting: (r: Run) => r.status === 'awaiting_approval',
  Completed: (r: Run) => r.status === 'paid' || r.status === 'completed',
  Blocked: (r: Run) => r.status === 'denied',
  Failed: (r: Run) => r.status === 'failed',
} satisfies Record<string, (r: Run) => boolean>
type Filter = keyof typeof FILTERS

/** One line of a run list: which agent, what it was asked, how it stands. */
export function RunRow({
  run,
  title,
  current = false,
  status = true,
  onClick,
}: {
  run: Run
  // The name of the ready-made task, when it is one.
  title?: string
  current?: boolean
  // Off where every row has the same status, so the title gets the room.
  status?: boolean
  onClick: () => void
}) {
  const Icon = run.kind === 'toolkit' ? Headset : ShoppingCart
  const amount = run.intent
    ? money(run.intent.amount, run.intent.currency)
    : run.current?.facts.amount
      ? money(run.current.facts.amount, run.current.facts.currency ?? 'USD')
      : null
  return (
    <button
      onClick={onClick}
      aria-current={current}
      className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-paper aria-[current=true]:bg-brand-soft"
    >
      <Icon className="size-4 shrink-0 text-muted" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-ink">{title ?? runTitle(run)}</span>
        <span className="text-xs text-muted">
          {run.kind === 'toolkit' ? 'Support agent' : 'Buying agent'}, {clock(run.created_at)}
          {status && amount && `, ${amount}`}
        </span>
      </span>
      {status ? (
        <Pill tone={STATUS[run.status].tone}>{STATUS[run.status].label}</Pill>
      ) : (
        amount && <span className="text-sm font-semibold text-ink">{amount}</span>
      )}
    </button>
  )
}

/** Master-detail over runs: a list on the left, the selected one on the right. */
export function RunsView({
  mode,
  runs,
  events,
  mandates,
  catalog,
  toolkit,
  selectedId,
  onSelect,
  onNewTask,
  onOpenAudit,
  onToolkitChange,
  onError,
}: Props) {
  const [filter, setFilter] = useState<Filter>('All')
  // A ready-made task goes by its name, which reads better than the text handed to the agent.
  const names: Record<string, string> = Object.fromEntries(
    [...(catalog?.scenarios ?? []), ...(toolkit?.scenarios ?? [])].map((s) => [s.id, s.label]),
  )
  const [insights, setInsights] = useState<Insights | null>(null)
  const approvals = mode === 'approvals'
  // Changes whenever a run starts waiting or gets an answer, which is when insights move.
  const waitingKey = runs
    .filter((r) => r.status === 'awaiting_approval')
    .map((r) => r.id)
    .join()
  const rulesKey = JSON.stringify(toolkit?.policy)

  useEffect(() => {
    if (!approvals) return
    let current = true
    api.insights().then(
      (next) => current && setInsights(next),
      () => {},
    )
    return () => {
      current = false
    }
  }, [approvals, waitingKey, rulesKey])

  const score = (r: Run) => insights?.pending[r.id]?.score ?? 0
  // Requests with no deadline sort after every dated one.
  const due = (r: Run) => insights?.pending[r.id]?.answer_due ?? '9999'
  const [query, setQuery] = useState('')
  const wanted = query.trim().toLowerCase()
  const matches = (r: Run) =>
    !wanted ||
    [r.task, r.id, r.counterparty, r.decided_by, r.intent?.merchant_id, r.approval?.approver]
      .filter(Boolean)
      .some((text) => String(text).toLowerCase().includes(wanted))
  const visible = approvals
    ? runs
        .filter((r) => r.status === 'awaiting_approval')
        // PayPal's deadline first, then what stands out most: attention where it matters.
        .sort((a, b) => due(a).localeCompare(due(b)) || score(b) - score(a))
    : runs.filter(FILTERS[filter]).filter(matches)
  const suggestion = approvals ? insights?.suggestions[0] : undefined

  async function applySuggestion() {
    if (!toolkit || !suggestion) return
    try {
      const policy = await api.setToolkitPolicy({
        ...toolkit.policy,
        [suggestion.field]: suggestion.value,
      })
      onToolkitChange({ ...toolkit, policy })
    } catch (e) {
      onError((e as Error).message)
    }
  }
  // Falls back to the first one, so deciding an approval moves straight on to the next.
  const selected = visible.find((r) => r.id === selectedId) ?? visible[0]

  if (approvals && visible.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <CircleCheck className="mx-auto size-10 text-mint" aria-hidden />
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-brand-deep">
          You're all caught up
        </h1>
        <p className="mt-2 text-muted">
          Nothing is waiting for a decision. When an agent tries something outside your rules, it
          stops and shows up here.
        </p>
        <Button variant="primary" className="mt-6" onClick={onNewTask}>
          <Plus className="size-4" aria-hidden /> Try a task
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-6 lg:h-full lg:grid-cols-[22rem_1fr]">
      <aside className="flex min-h-0 flex-col pt-6 lg:pb-6">
        <Sheet className="flex max-h-96 min-h-0 flex-col overflow-hidden lg:max-h-none lg:flex-1">
          <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 pb-3">
            <h1 className="text-lg font-bold text-ink">
              {approvals ? `Waiting for you (${visible.length})` : 'Activity'}
            </h1>
            {!approvals && (
              <Button variant="primary" className="py-1.5" onClick={onNewTask}>
                <Plus className="size-4" aria-hidden /> New test
              </Button>
            )}
          </div>
          {!approvals && (
            <div className="flex shrink-0 gap-1 px-4 pb-3" role="tablist" aria-label="Filter">
              {(Object.keys(FILTERS) as Filter[]).map((f) => (
                <button
                  key={f}
                  role="tab"
                  aria-selected={filter === f}
                  onClick={() => setFilter(f)}
                  className="rounded-full px-3 py-1 text-xs font-semibold text-muted hover:text-brand-deep aria-selected:bg-brand-soft aria-selected:text-brand-deep"
                >
                  {f}
                </button>
              ))}
            </div>
          )}
          {!approvals && (
            <div className="mx-4 mb-3 shrink-0 space-y-2">
              <input
                type="search"
                aria-label="Search the activity"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by task, customer, merchant or person"
                className="w-full rounded-full border border-line bg-sheet px-3 py-1.5 text-sm"
              />
              <div className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs font-semibold">
                <button
                  onClick={onOpenAudit}
                  className="flex items-center gap-1.5 text-brand hover:text-brand-deep"
                >
                  <ScrollText className="size-3.5" aria-hidden /> Open the tamper-evident audit log
                </button>
                <a
                  href="/api/export/runs.csv"
                  download
                  className="flex items-center gap-1.5 text-brand hover:text-brand-deep"
                >
                  <Download className="size-3.5" aria-hidden /> Export as CSV
                </a>
              </div>
            </div>
          )}
          {suggestion && (
            <div className="enter mx-4 mb-3 shrink-0 rounded-xl bg-brand-soft p-3 text-sm">
              <p className="flex gap-2 text-brand-deep">
                <Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden />
                {suggestion.text}
              </p>
              <Button variant="primary" className="mt-2 py-1.5" onClick={applySuggestion}>
                Make it a rule
              </Button>
              <p className="mt-1.5 text-xs text-muted">
                Applies to tasks started from now on. You can change it under Rules.
              </p>
            </div>
          )}
          {visible.length === 0 ? (
            <p className="border-t border-line p-5 text-sm text-muted">
              {runs.length === 0 ? 'No activity yet.' : 'Nothing matches this filter.'}
            </p>
          ) : (
            <ul className="scroll-thin min-h-0 flex-1 divide-y divide-line overflow-y-auto border-t border-line">
              {visible.map((r) => (
                <li key={r.id}>
                  <RunRow
                    run={r}
                    title={names[r.scenario ?? '']}
                    current={r.id === selected?.id}
                    status={!approvals}
                    onClick={() => onSelect(r.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      </aside>

      <section className="scroll-thin min-h-0 pb-6 lg:overflow-y-auto lg:pt-6 lg:pr-1">
        {selected?.kind === 'toolkit' ? (
          <ToolkitRunDetail
            key={selected.id}
            run={selected}
            events={events.filter((e) => e.run_id === selected.id)}
            risk={toolkit?.risk ?? {}}
            onError={onError}
          />
        ) : selected ? (
          <RunDetail
            key={selected.id}
            run={selected}
            events={events.filter((e) => e.run_id === selected.id)}
            mandate={mandates.find((m) => m.id === selected.mandate_id)}
            merchants={catalog?.merchants ?? []}
            onError={onError}
          />
        ) : (
          <Sheet className="grid place-items-center p-12 text-center text-muted">
            <p>Pick something on the left to see what happened.</p>
          </Sheet>
        )}
      </section>
    </div>
  )
}
