import { CircleCheck } from 'lucide-react'
import { useRuns, waitingOf } from '@/data/queries'
import { t } from '@/i18n'
import { Async, Card, EmptyState, Page, PageHeader } from '@/ui'
import { RequestRow } from '../request/RequestRow'

/** What is waiting for a person. */
export function DecidePage() {
  const runs = useRuns()
  return (
    <Page width="narrow">
      <PageHeader title={t('decide.title')} lead={t('decide.lead')} />
      <Card className="px-5 py-2 sm:px-6">
        <Async
          query={runs}
          isEmpty={(all) => waitingOf(all).length === 0}
          empty={
            <EmptyState icon={<CircleCheck className="size-5" aria-hidden />} title={t('decide.empty.title')}>
              {t('decide.empty.body')}
            </EmptyState>
          }
        >
          {(all) => (
            <ul className="divide-y divide-line">
              {waitingOf(all).map((run) => (
                <li key={run.id}>
                  <RequestRow run={run} section="decide" />
                </li>
              ))}
            </ul>
          )}
        </Async>
      </Card>
    </Page>
  )
}
