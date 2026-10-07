import { History } from 'lucide-react'
import { useRuns } from '@/data/queries'
import { t } from '@/i18n'
import { Async, Card, EmptyState, Page, PageHeader } from '@/ui'
import { RequestRow } from '../request/RequestRow'

/** Every request, newest first. */
export function HistoryPage() {
  const runs = useRuns()
  return (
    <Page>
      <PageHeader title={t('history.title')} lead={t('history.lead')} />
      <Card className="px-5 py-2 sm:px-6">
        <Async
          query={runs}
          empty={
            <EmptyState icon={<History className="size-5" aria-hidden />} title={t('history.empty.title')}>
              {t('history.empty.body')}
            </EmptyState>
          }
        >
          {(all) => (
            <ul className="divide-y divide-line">
              {all.map((run) => (
                <li key={run.id}>
                  <RequestRow run={run} section="history" />
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Card>
    </Page>
  )
}
