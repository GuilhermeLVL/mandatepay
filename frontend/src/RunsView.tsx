import {
  ArrowLeft,
  Ban,
  Check,
  Download,
  Hand,
  Loader,
  ScrollText,
  Waypoints,
  type LucideIcon,
} from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { agentName } from './agents'
import { AnalysisView } from './AnalysisView'
import { Chain } from './Chain'
import { download } from './api'
import { agentId, requestAmount, requestTitle, statusOf, when, type Tone } from './lib'
import { RequestDetail } from './RequestDetail'
import { RunDetail } from './RunDetail'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import { Trace } from './TraceView'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Glyph, Input, PageHeader, Sheet, Tabs, TextLink } from './ui'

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
  onBack: () => void
  onOpenAudit: () => void
  // Show the way this request went through the graph of the harness.
  onFollow: (id: string) => void
  onError: (message: string) => void
}

// A filter holds the rows whose label says the same: a yes the agent then could not carry out
// is a failure, and a no is a no whoever said it.
const undone = (r: Run) => r.outcome?.executed === false
const FILTERS = {
  All: () => true,
  Waiting: (r: Run) => r.status === 'awaiting_approval',
  Completed: (r: Run) => (r.status === 'paid' || r.status === 'completed') && !undone(r),
  'Not allowed': (r: Run) => r.status === 'denied',
  Failed: (r: Run) => r.status === 'failed' || undone(r),
} satisfies Record<string, (r: Run) => boolean>
type Filter = keyof typeof FILTERS

const MARK: Record<Tone, [LucideIcon, 'brand' | 'mint' | 'gold' | 'stop']> = {
  neutral: [Loader, 'brand'],
  ok: [Check, 'mint'],
  hold: [Hand, 'gold'],
  stop: [Ban, 'stop'],
}

const ANALYSIS = 'analysis'

/** One request in the history: how it stands, what was asked, by which agent, and how much. */
function RunRow({
  run,
  title,
  onClick,
}: {
  run: Run
  // The name of the example it came from, when it is one.
  title?: string
  onClick: () => void
}) {
  const status = statusOf(run)
  const [Icon, tone] = MARK[status.tone]
  return (
    <button
      onClick={onClick}
      className="pressable row flex w-full items-center gap-3 rounded-2xl bg-sheet px-4 py-3.5 text-left sm:gap-4 sm:px-5"
    >
      <Glyph tone={tone}>
        <Icon className="size-4.5" aria-hidden />
      </Glyph>
      <span className="min-w-0 flex-1">
        {/* On a phone the request takes two lines instead of being cut after a word or two. */}
        <span className="line-clamp-2 sm:line-clamp-1">
          <strong className="font-bold">{status.label}</strong>
          <span className="text-muted"> · </span>
          {requestTitle(run)}
        </span>
        {/* The time comes first on a phone, where a long agent name would push it out. */}
        <span className="flex gap-1 text-sm text-muted max-sm:flex-row-reverse max-sm:justify-end">
          <span className="min-w-0 truncate">
            <span translate="no">{agentName(agentId(run))}</span>
            {title && <> · {title}</>}
          </span>
          <span aria-hidden>·</span>
          <span translate="no" className="shrink-0">
            {when(run.created_at)}
          </span>
        </span>
      </span>
      <span translate="no" className="figure shrink-0 max-sm:text-sm">
        {requestAmount(run) ?? ''}
      </span>
    </button>
  )
}

/** Everything the agents asked for, newest first; a request opens on a page of its own. */
export function RunsView({
  runs,
  events,
  mandates,
  catalog,
  toolkit,
  selectedId,
  onSelect,
  onDecide,
  onBack,
  onOpenAudit,
  onFollow,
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
    [r.task, r.id, r.counterparty, r.decided_by, r.intent?.merchant_id, r.approval?.approver, r.agent]
      .filter(Boolean)
      .some((text) => String(text).toLowerCase().includes(wanted))
  const visible = runs.filter(FILTERS[filter]).filter(matches)
  // The analysis is a view of the history with an address of its own.
  const analysing = selectedId === ANALYSIS
  const selected = runs.find((r) => r.id === selectedId)

  if (selected) {
    return (
      <div className="mx-auto w-full max-w-4xl pt-3 pb-16">
        <TextLink onClick={onBack} className="mb-4 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> Back to the history
        </TextLink>
        {selected.kind === 'request' ? (
          <RequestDetail
            key={selected.id}
            run={selected}
            onDecide={() => onDecide(selected.id)}
            onError={onError}
          />
        ) : selected.kind === 'toolkit' ? (
          <ToolkitRunDetail
            key={selected.id}
            run={selected}
            events={events.filter((e) => e.run_id === selected.id)}
            risk={toolkit?.risk ?? {}}
            onDecide={() => onDecide(selected.id)}
            onError={onError}
          />
        ) : (
          <RunDetail
            key={selected.id}
            run={selected}
            events={events.filter((e) => e.run_id === selected.id)}
            mandate={mandates.find((m) => m.id === selected.mandate_id)}
            merchants={catalog?.merchants ?? []}
            onDecide={() => onDecide(selected.id)}
            onError={onError}
          />
        )}
        <Sheet className="mt-6 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-ink">Step by step</h2>
            <TextLink onClick={() => onFollow(selected.id)} className="text-sm">
              <Waypoints className="size-4" aria-hidden /> See it in the Lab
            </TextLink>
          </div>
          <p className="mt-1 mb-4 max-w-prose text-sm text-muted">
            What came in, what the rules and people did, and what went out, with the time between
            one step and the next.
          </p>
          <Trace run={selected} events={events} />
          <div className="mt-5 empty:hidden">
            <Chain run={selected} runs={runs} onOpen={onSelect} />
          </div>
        </Sheet>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl pt-3 pb-16">
      <PageHeader
        title="History"
        lead="Everything your agents asked for, and what happened to each request."
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <TextLink onClick={onOpenAudit}>
            <ScrollText className="size-4" aria-hidden /> Audit log
          </TextLink>
          <TextLink
            onClick={() =>
              download('/export/runs.csv', 'mandatepay-runs.csv').catch((e: Error) =>
                onError(e.message),
              )
            }
          >
            <Download className="size-4" aria-hidden /> Export as CSV
          </TextLink>
        </div>
      </PageHeader>

      <div className="mt-4">
        <Tabs
          label="History"
          value={analysing ? 'analysis' : 'requests'}
          onChange={(next) => (next === 'analysis' ? onSelect(ANALYSIS) : onBack())}
          options={[
            { id: 'requests', label: 'Requests' },
            { id: 'analysis', label: 'Analysis' },
          ]}
        />
      </div>

      {analysing ? (
        <div className="mt-5">
          <AnalysisView runs={runs} events={events} mandates={mandates} onSelect={onSelect} />
        </div>
      ) : (
        <>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Tabs
            look="pill"
            label="Filter"
            value={filter}
            onChange={setFilter}
            options={(Object.keys(FILTERS) as Filter[]).map((id) => ({ id, label: id }))}
          />
          <Input
            type="search"
            aria-label="Search the history"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by request, customer, merchant or person"
            className="ml-auto max-w-xs"
          />
        </div>

        {visible.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-sheet p-5 text-sm text-muted">
            {runs.length === 0 ? 'No requests yet.' : 'Nothing matches this filter.'}
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {visible.map((r, i) => (
              <li key={r.id} className="enter" style={{ '--i': Math.min(i, 10) } as CSSProperties}>
                <RunRow run={r} title={names[r.scenario ?? '']} onClick={() => onSelect(r.id)} />
              </li>
            ))}
          </ul>
        )}
        </>
      )}
    </div>
  )
}
