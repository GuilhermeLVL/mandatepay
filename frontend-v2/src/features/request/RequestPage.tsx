import { FileCheck2, SearchX } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { narrate, related, statusOf } from '@/core/lib'
import type { Run } from '@/core/types'
import { eventsOf, useEvents } from '@/data/live'
import { useRuns } from '@/data/queries'
import { t, tr } from '@/i18n'
import { link } from '@/shell/route'
import {
  Async,
  Button,
  Card,
  EmptyState,
  Fact,
  Facts,
  Money,
  Mono,
  Note,
  Page,
  PageHeader,
  Section,
  Skeleton,
  Status,
  Time,
} from '@/ui'
import { FlowMap } from '../rules/FlowMap'
import { agentOf, amountOf, currencyOf, partyOf, titleOf, turnOf } from './model'
import { Progress } from './Progress'
import { useProof } from './proof'
import { ProviderRecord } from './ProviderRecord'
import { RequestRecord } from './RequestRecord'
import { RequestRow } from './RequestRow'
import { Timeline } from './Timeline'
import { useMine } from './turn'

/**
 * One request and everything about it: how it stands, what is on record, what PayPal says,
 * and every step. The same page for every agent, and the same whether the request is still
 * running or ended last month. It is read-only: a waiting request is answered under Decide.
 */
export function RequestPage({ id, toPath = false }: { id: string; toPath?: boolean }) {
  const runs = useRuns()
  const back = { ...link('history'), label: t('nav.history') }
  return (
    <Async
      query={runs}
      loading={
        <Page>
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-48" />
        </Page>
      }
    >
      {(all) => {
        const run = all.find((r) => r.id === id)
        return run ? (
          <Found run={run} runs={all} toPath={toPath} />
        ) : (
          <Page>
            <PageHeader title={t('request.missing.title')} back={back} />
            <Card>
              <EmptyState icon={<SearchX className="size-5" aria-hidden />} title={t('request.missing.title')}>
                {t('request.missing.body')}
              </EmptyState>
            </Card>
          </Page>
        )
      }}
    </Async>
  )
}

function Found({ run, runs, toPath }: { run: Run; runs: Run[]; toPath: boolean }) {
  const allEvents = useEvents()
  const events = eventsOf(allEvents, run.id)
  const mine = useMine()
  const [busy, download] = useProof(run.id)
  const status = statusOf(run)
  const amount = amountOf(run)
  const party = partyOf(run)
  const waiting = run.status === 'awaiting_approval'
  const working = run.status === 'running' || run.status === 'resuming'
  const story = narrate(run)
  const turn = turnOf(run)
  const { before, after } = related(run, runs)
  // A link to the way a request took lands on that part of the page.
  const path = useRef<HTMLElement>(null)
  useEffect(() => {
    if (toPath) path.current?.scrollIntoView()
  }, [toPath])

  return (
    <Page>
      <PageHeader
        back={{ ...link('history'), label: t('nav.history') }}
        title={<span className="wrap-anywhere">{tr(titleOf(run))}</span>}
        lead={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Status tone={status.tone}>{tr(status.label)}</Status>
            <span>
              {t('request.from', { agent: agentOf(run) })} · <Time iso={run.created_at} />
            </span>
          </span>
        }
      >
        {!working && (
          <Button loading={busy} onClick={download} title={t('request.proof.hint')}>
            <FileCheck2 className="size-4" aria-hidden /> {t('request.proof')}
          </Button>
        )}
      </PageHeader>

      <Card className="flex flex-col gap-6 px-5 py-6 sm:px-8">
        <Progress run={run} events={events} />

        {/* Said again when the request moves on while you watch. */}
        <div key={run.status} className="arrive">
          {waiting ? (
            <Note
              tone="hold"
              live
              title={t('request.waiting')}
              action={
                mine(run) && (
                  <a
                    {...link('decide', run.id)}
                    className="target pressable inline-flex items-center rounded-md border border-brand-deep bg-brand-deep px-4 py-2 text-sm font-bold text-white hover:bg-ink"
                  >
                    {t('request.decide')}
                  </a>
                )
              }
            >
              {mine(run) ? t('request.waiting.you') : turn ? t('request.waiting.group', { group: turn }) : null}
            </Note>
          ) : run.kind === 'request' && !working ? (
            <Note tone={status.tone} live>
              {t('request.outside')}
            </Note>
          ) : (
            <Note tone={story.tone} live>
              {tr(story.text)}
            </Note>
          )}
        </div>

        {(amount != null || party) && (
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-muted">
            {amount != null && (
              <Money
                wrap
                amount={amount}
                currency={currencyOf(run)}
                className={`figure text-display ${run.status === 'denied' ? 'text-muted line-through decoration-2' : 'text-ink'}`}
              />
            )}
            {party && (
              <span className="min-w-0">
                {t('decide.to')}{' '}
                <span translate="no" className="font-semibold break-all text-ink">
                  {party}
                </span>
              </span>
            )}
          </p>
        )}

        {run.reason && run.status !== 'completed' && run.status !== 'paid' && !waiting && (
          <p className="max-w-prose text-sm wrap-anywhere">{tr(run.reason)}</p>
        )}

        {run.receipt && <Receipt run={run} />}
      </Card>

      <Card className="px-5 py-6 sm:px-8">
        <Section title={t('request.record')} lead={t('request.record.lead')}>
          <RequestRecord run={run} />
        </Section>
      </Card>

      {run.receipt && (
        <Card className="px-5 py-6 sm:px-8">
          <Section title={t('provider.title')}>
            {/* A new payment starts with the comparison closed. */}
            <ProviderRecord key={run.receipt.provider_payment_id} run={run} />
          </Section>
        </Card>
      )}

      <Card className="px-5 py-6 sm:px-8">
        <Section title={t('timeline.title')} lead={t('timeline.lead')}>
          <Timeline run={run} events={events} />
        </Section>
      </Card>

      <Card ref={path} className="px-5 py-6 sm:px-8">
        <Section title={t('request.path')} lead={t('request.path.lead')}>
          <FlowMap runs={runs} events={allEvents} run={run} />
        </Section>
      </Card>

      {(before.length > 0 || after.length > 0) && (
        <Card className="px-5 py-6 sm:px-8">
          <Section title={t('request.connected')} lead={t('request.connected.lead')}>
            <ul className="divide-y divide-line">
              {[...before, ...after].map((r) => (
                <li key={r.id}>
                  <p className="pt-3 text-xs font-semibold text-muted">
                    {t(
                      before.includes(r)
                        ? run.rerun_of === r.id
                          ? 'request.connected.from'
                          : 'request.connected.after'
                        : r.rerun_of === run.id
                          ? 'request.connected.as'
                          : 'request.connected.then',
                    )}
                  </p>
                  <RequestRow run={r} section="history" />
                </li>
              ))}
            </ul>
          </Section>
        </Card>
      )}
    </Page>
  )
}

/** What this server wrote down about a payment it made. */
function Receipt({ run }: { run: Run }) {
  const receipt = run.receipt!
  const byPolicy = receipt.authorized_by === 'policy'
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-5">
      <Facts>
        <Fact label={t('receipt.authorized')}>
          {byPolicy ? (
            t('receipt.authorized.rules')
          ) : (
            <>
              {t('receipt.authorized.person')}{' '}
              <span translate="no" className="font-semibold">
                {receipt.authorized_by.replace(/^(human|key):/, '')}
              </span>
            </>
          )}
        </Fact>
        <Fact label={t('receipt.paidTo')}>
          <span translate="no" className="break-all">
            {receipt.payee}
          </span>
        </Fact>
        <Fact label={t('receipt.reference')}>
          <span translate="no" className="break-all">
            {receipt.provider} {receipt.provider_payment_id} ({receipt.provider_status})
          </span>
        </Fact>
        <Fact label={t('receipt.issued')}>
          <Time iso={receipt.issued_at} />
        </Fact>
        {receipt.signature && (
          <Fact label={t('receipt.signature')} wide>
            <Mono>{receipt.signature}</Mono>
          </Fact>
        )}
      </Facts>
      {receipt.delivered_to && (
        <p className="max-w-prose text-xs text-muted">{t('receipt.delivered', { account: receipt.delivered_to })}</p>
      )}
    </div>
  )
}
