import { Download, History, SearchX } from 'lucide-react'
import { useState } from 'react'
import { download } from '@/core/api'
import type { Run } from '@/core/types'
import { useEvents } from '@/data/live'
import { useMandates, useRuns } from '@/data/queries'
import { numberLocale, t, type Key } from '@/i18n'
import { navigate } from '@/shell/route'
import { Async, Button, Card, EmptyState, Filter, Input, Page, PageHeader, Tabs, toast } from '@/ui'
import { RequestRow } from '../request/RequestRow'
import { Insights } from './Insights'
import { LogView } from './LogView'

export type HistoryView = 'requests' | 'insights' | 'log'

// A filter holds the rows whose label says the same: a yes the agent then could not carry out
// is a failure, and a no is a no whoever said it.
const undone = (r: Run) => r.outcome?.executed === false
const FILTERS = {
  all: () => true,
  waiting: (r: Run) => r.status === 'awaiting_approval',
  completed: (r: Run) => (r.status === 'paid' || r.status === 'completed') && !undone(r),
  refused: (r: Run) => r.status === 'denied',
  failed: (r: Run) => r.status === 'failed' || undone(r),
} satisfies Record<string, (r: Run) => boolean>
type FilterId = keyof typeof FILTERS

const FILTER_LABEL: Record<FilterId, Key> = {
  all: 'history.filter.all',
  waiting: 'history.filter.waiting',
  completed: 'history.filter.completed',
  refused: 'history.filter.refused',
  failed: 'history.filter.failed',
}

const PAGE = 50

/** The day a request was made, as a heading: today, yesterday, or the date. */
function dayOf(iso: string, now = new Date()): string {
  const at = new Date(iso)
  const days = Math.round(
    (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() -
      new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime()) /
      86_400_000,
  )
  if (days === 0) return t('history.today')
  if (days === 1) return t('history.yesterday')
  const year = at.getFullYear() === now.getFullYear() ? {} : ({ year: 'numeric' } as const)
  return at.toLocaleDateString(numberLocale(), { weekday: 'long', day: 'numeric', month: 'long', ...year })
}

function Requests({ runs }: { runs: Run[] }) {
  const [filter, setFilter] = useState<FilterId>('all')
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(PAGE)
  const wanted = query.trim().toLowerCase()
  const matches = (r: Run) =>
    !wanted ||
    [r.task, r.summary, r.id, r.counterparty, r.decided_by, r.intent?.merchant_id, r.intent?.description, r.approval?.approver, r.agent]
      .filter(Boolean)
      .some((text) => String(text).toLowerCase().includes(wanted))
  const found = runs.filter(matches)
  const visible = found.filter(FILTERS[filter])

  // One heading per day, in the order the requests come: newest first.
  const days: { day: string; runs: Run[] }[] = []
  for (const run of visible.slice(0, shown)) {
    const day = dayOf(run.created_at)
    if (days.at(-1)?.day === day) days.at(-1)!.runs.push(run)
    else days.push({ day, runs: [run] })
  }

  if (runs.length === 0) {
    return (
      <Card>
        <EmptyState icon={<History className="size-5" aria-hidden />} title={t('history.empty.title')}>
          {t('history.empty.body')}
        </EmptyState>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Filter
          label={t('history.filter')}
          value={filter}
          onChange={(next) => {
            setFilter(next)
            setShown(PAGE)
          }}
          options={(Object.keys(FILTERS) as FilterId[]).map((id) => ({
            id,
            label: t(FILTER_LABEL[id]),
            count: found.filter(FILTERS[id]).length,
          }))}
        />
        <Input
          type="search"
          aria-label={t('history.search')}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setShown(PAGE)
          }}
          placeholder={t('history.search.placeholder')}
          className="ml-auto w-full sm:max-w-xs"
        />
      </div>

      {visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={<SearchX className="size-5" aria-hidden />}
            title={t('history.none.title')}
            action={
              <Button
                onClick={() => {
                  setFilter('all')
                  setQuery('')
                }}
              >
                {t('history.none.clear')}
              </Button>
            }
          >
            {t('history.none.body')}
          </EmptyState>
        </Card>
      ) : (
        <Card className="px-5 py-2 sm:px-6">
          {days.map(({ day, runs: ofDay }) => (
            <section key={day} aria-label={day}>
              <h2 className="pt-4 pb-1 text-xs font-bold text-muted first-letter:uppercase">{day}</h2>
              <ul className="divide-y divide-line">
                {ofDay.map((run) => (
                  <li key={run.id}>
                    <RequestRow run={run} section="history" />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 text-sm text-muted">
            <span>{t('log.showing', { shown: Math.min(shown, visible.length), total: visible.length })}</span>
            {shown < visible.length && <Button onClick={() => setShown(shown + PAGE)}>{t('log.more')}</Button>}
          </div>
        </Card>
      )}
    </div>
  )
}

/** Every request, what the history adds up to, and the signed log behind both. */
export function HistoryPage({ view }: { view: HistoryView }) {
  const runs = useRuns()
  const events = useEvents()
  const mandates = useMandates().data ?? []
  const [exporting, setExporting] = useState(false)

  async function exportCsv() {
    setExporting(true)
    try {
      await download('/export/runs.csv', 'mandatepay-requests.csv')
    } catch (problem) {
      toast.error(problem)
    } finally {
      setExporting(false)
    }
  }

  return (
    <Page>
      <PageHeader title={t('history.title')} lead={t('history.lead')}>
        <Button loading={exporting} onClick={exportCsv}>
          <Download className="size-4" aria-hidden /> {t('history.export')}
        </Button>
      </PageHeader>
      <Tabs
        label={t('history.title')}
        value={view}
        onChange={(next) => navigate('history', next === 'requests' ? null : next)}
        items={[
          { id: 'requests', label: t('history.tab.requests'), count: runs.data?.length },
          { id: 'insights', label: t('history.tab.insights') },
          { id: 'log', label: t('history.tab.log') },
        ]}
      >
        {view === 'log' ? (
          <LogView events={events} />
        ) : (
          <Async query={runs}>
            {(all) => (view === 'insights' ? <Insights runs={all} events={events} mandates={mandates} /> : <Requests runs={all} />)}
          </Async>
        )}
      </Tabs>
    </Page>
  )
}
