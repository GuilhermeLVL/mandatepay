import { Download, Headset, History, Plus, ScrollText, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { requestAmount, requestTitle, statusOf, when } from './lib'
import { RunDetail } from './RunDetail'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Input, PageHeader, Pill, Sheet, Tabs, TextLink } from './ui'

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
      className="pressable flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-paper aria-[current=true]:bg-brand-soft"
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
    <div className="flex h-full flex-col pt-7">
      <PageHeader
        eyebrow={
          <>
            <History className="size-3.5" aria-hidden /> Activity
          </>
        }
        title={
          <>
            Everything your agents <em>asked for.</em>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <TextLink onClick={onOpenAudit}>
            <ScrollText className="size-4" aria-hidden /> Audit log
          </TextLink>
          <TextLink href="/api/export/runs.csv" download>
            <Download className="size-4" aria-hidden /> Export as CSV
          </TextLink>
          <Button variant="primary" onClick={onNewTask}>
            <Plus className="size-4" aria-hidden /> New test
          </Button>
        </div>
      </PageHeader>

      <div className="grid min-h-0 flex-1 gap-5 py-5 lg:grid-cols-[24rem_1fr]">
        <aside className="flex min-h-0 flex-col gap-3">
          <Input
            type="search"
            aria-label="Search the activity"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by request, customer, merchant or person"
          />
          <Tabs
            look="pill"
            label="Filter"
            value={filter}
            onChange={setFilter}
            options={(Object.keys(FILTERS) as Filter[]).map((id) => ({ id, label: id }))}
          />
          {visible.length === 0 ? (
            <p className="rounded-2xl border border-line bg-sheet p-5 text-sm text-muted">
              {runs.length === 0 ? 'No activity yet.' : 'Nothing matches this filter.'}
            </p>
          ) : (
            <ul className="scroll-thin max-h-80 min-h-0 flex-1 divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-sheet lg:max-h-none">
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
        </aside>

        <section className="scroll-thin min-h-0 lg:overflow-y-auto lg:pr-1">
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
    </div>
  )
}
