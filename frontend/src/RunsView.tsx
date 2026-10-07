import { Download, Headset, Plus, ScrollText, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { clock, money, runTitle, STATUS } from './lib'
import { RunDetail } from './RunDetail'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Pill, Sheet } from './ui'

interface Props {
  runs: Run[]
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  selectedId: string | null
  onSelect: (id: string) => void
  onNewTask: () => void
  onOpenAudit: () => void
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
  onClick,
}: {
  run: Run
  // The name of the ready-made task, when it is one.
  title?: string
  current?: boolean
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
          {amount && `, ${amount}`}
        </span>
      </span>
      <Pill tone={STATUS[run.status].tone}>{STATUS[run.status].label}</Pill>
    </button>
  )
}

/** Master-detail over runs: a list on the left, the selected one on the right. */
export function RunsView({
  runs,
  events,
  mandates,
  catalog,
  toolkit,
  selectedId,
  onSelect,
  onNewTask,
  onOpenAudit,
  onError,
}: Props) {
  const [filter, setFilter] = useState<Filter>('All')
  // A ready-made task goes by its name, which reads better than the text handed to the agent.
  const names: Record<string, string> = Object.fromEntries(
    [...(catalog?.scenarios ?? []), ...(toolkit?.scenarios ?? [])].map((s) => [s.id, s.label]),
  )
  const [query, setQuery] = useState('')
  const wanted = query.trim().toLowerCase()
  const matches = (r: Run) =>
    !wanted ||
    [r.task, r.id, r.counterparty, r.decided_by, r.intent?.merchant_id, r.approval?.approver]
      .filter(Boolean)
      .some((text) => String(text).toLowerCase().includes(wanted))
  const visible = runs.filter(FILTERS[filter]).filter(matches)
  const selected = visible.find((r) => r.id === selectedId) ?? visible[0]

  return (
    <div className="grid gap-6 lg:h-full lg:grid-cols-[22rem_1fr]">
      <aside className="flex min-h-0 flex-col pt-6 lg:pb-6">
        <Sheet className="flex max-h-96 min-h-0 flex-col overflow-hidden lg:max-h-none lg:flex-1">
          <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-4 pb-3">
            <h1 className="title text-xl text-ink">Activity</h1>
            <Button variant="primary" className="py-1.5" onClick={onNewTask}>
              <Plus className="size-4" aria-hidden /> New test
            </Button>
          </div>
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
