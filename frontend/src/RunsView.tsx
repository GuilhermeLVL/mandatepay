import { Download, Headset, Plus, ScrollText, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { requestAmount, requestTitle, statusOf, when } from './lib'
import { RunDetail } from './RunDetail'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Input, Pill, Sheet, Tabs, TextLink } from './ui'

interface Props {
  runs: Run[]
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  selectedId: string | null
  onSelect: (id: string) => void
  // Open a waiting request where it gets its answer.
  onDecide: (id: string) => void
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

/** One line of the list: which agent, what it asked for, when, and how it stands. */
export function RunRow({
  run,
  title,
  current = false,
  onClick,
}: {
  run: Run
  // The name of the example it came from, when it is one.
  title?: string
  current?: boolean
  onClick: () => void
}) {
  const Icon = run.kind === 'toolkit' ? Headset : ShoppingCart
  const amount = requestAmount(run)
  return (
    <button
      onClick={onClick}
      aria-current={current}
      className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-paper aria-[current=true]:bg-brand-soft"
    >
      <Icon className="size-4 shrink-0 text-muted" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{requestTitle(run)}</span>
        {title && <span className="block truncate text-xs text-muted">{title}</span>}
        <span className="text-xs text-muted">
          {run.kind === 'toolkit' ? 'Support agent' : 'Buying agent'},{' '}
          <span translate="no">{when(run.created_at)}</span>
          {amount && `, ${amount}`}
        </span>
      </span>
      <Pill tone={statusOf(run).tone}>{statusOf(run).label}</Pill>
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
  onDecide,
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
            <h1 className="title text-lg text-ink">Activity</h1>
            <Button variant="primary" onClick={onNewTask}>
              <Plus className="size-4" aria-hidden /> New test
            </Button>
          </div>
          <div className="px-4 pb-3">
            <Tabs
              look="pill"
              label="Filter"
              value={filter}
              onChange={setFilter}
              options={(Object.keys(FILTERS) as Filter[]).map((id) => ({ id, label: id }))}
            />
          </div>
          <div className="mx-4 mb-3 shrink-0 space-y-2">
            <Input
              type="search"
              aria-label="Search the activity"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by request, customer, merchant or person"
            />
            <div className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-xs font-semibold">
              <TextLink onClick={onOpenAudit}>
                <ScrollText className="size-3.5" aria-hidden /> Open the tamper-evident audit log
              </TextLink>
              <TextLink href="/api/export/runs.csv" download>
                <Download className="size-3.5" aria-hidden /> Export as CSV
              </TextLink>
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
            onDecide={() => onDecide(selected.id)}
            onError={onError}
          />
        ) : selected ? (
          <RunDetail
            key={selected.id}
            run={selected}
            events={events.filter((e) => e.run_id === selected.id)}
            mandate={mandates.find((m) => m.id === selected.mandate_id)}
            merchants={catalog?.merchants ?? []}
            onDecide={() => onDecide(selected.id)}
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
