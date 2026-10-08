import { useQuery } from '@tanstack/react-query'
import { Check, RefreshCw, Scale, X } from 'lucide-react'
import { api } from '@/core/api'
import type { Run } from '@/core/types'
import { keys } from '@/data/queries'
import { t, tr, type Key } from '@/i18n'
import { Button, Fact, Facts, Money, Mono, Note, Table, Td, Th, Time } from '@/ui'

const ROW: Record<string, Key> = {
  amount: 'provider.row.amount',
  currency: 'provider.row.currency',
  receiver: 'provider.row.receiver',
  status: 'provider.row.status',
  reference: 'provider.row.reference',
}

/** Whether the provider's side of one line agrees with what was approved here. */
function Agrees({ match }: { match: boolean | null }) {
  const look = 'inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap'
  if (match === true)
    return (
      <span className={`${look} text-mint`}>
        <Check className="size-3.5" aria-hidden /> {t('provider.agrees')}
      </span>
    )
  if (match === false)
    return (
      <span className={`${look} text-stop`}>
        <X className="size-3.5" aria-hidden /> {t('provider.differs')}
      </span>
    )
  return <span className={`${look} text-muted`}>{t('provider.notYet')}</span>
}

/**
 * What the payment provider itself recorded for this payment, read when asked and set beside
 * what the agent asked for and what was approved here. The numbers on the page are this
 * server's; this is the other side of them.
 */
export function ProviderRecord({ run }: { run: Run }) {
  const receipt = run.receipt!
  const paypal = receipt.provider === 'paypal'
  // Read only when asked: for a real payment it is a call to PayPal.
  const query = useQuery({
    queryKey: keys.providerRecord(run.id),
    queryFn: () => api.providerRecord(run.id),
    enabled: false,
    retry: false,
  })

  if (!query.data) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-prose text-sm text-muted">{t(paypal ? 'provider.lead.paypal' : 'provider.lead.simulated')}</p>
          <Button loading={query.isFetching} onClick={() => query.refetch()}>
            <Scale className="size-4" aria-hidden />
            {t(paypal ? 'provider.check.paypal' : 'provider.check.simulated')}
          </Button>
        </div>
        {query.error && <Note tone="stop">{tr(query.error.message)}</Note>}
      </div>
    )
  }

  const { record, check, matches } = query.data
  const pending = check.some((row) => row.match === null && row.what !== 'reference')
  const currency = check.find((r) => r.what === 'currency')
  const cell = (what: string, value: string | null, cur: string | null | undefined) =>
    value == null ? '–' : what === 'amount' ? <Money amount={value} currency={cur ?? receipt.currency} /> : value
  const recorded = t(record.simulated ? 'provider.recorded.simulated' : 'provider.recorded.paypal')

  return (
    <div className="flex flex-col gap-4">
      <Note
        tone={!matches ? 'stop' : pending ? 'hold' : 'ok'}
        live
        action={
          <Button size="sm" variant="ghost" loading={query.isFetching} onClick={() => query.refetch()}>
            <RefreshCw className="size-4" aria-hidden /> {t('provider.again')}
          </Button>
        }
      >
        {t(!matches ? 'provider.verdict.differs' : pending ? 'provider.verdict.pending' : 'provider.verdict.agrees')}
      </Note>
      {record.simulated && <Note tone="hold">{t('provider.simulated')}</Note>}

      <Table label={t('provider.title')}>
        <thead>
          <tr>
            <Th />
            <Th>{t('provider.asked')}</Th>
            <Th>{t('provider.approved')}</Th>
            <Th>{recorded}</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {check.map((row) => (
            <tr key={row.what} className={row.match === false ? 'bg-stop-soft/60' : ''}>
              <Td className="text-muted">{ROW[row.what] ? t(ROW[row.what]) : row.what}</Td>
              <Td translate="no" className="break-all">
                {cell(row.what, row.asked, currency?.asked)}
              </Td>
              <Td translate="no" className="font-semibold break-all">
                {cell(row.what, row.approved, currency?.approved)}
              </Td>
              <Td translate="no" className="font-semibold break-all">
                {cell(row.what, row.recorded, currency?.recorded)}
              </Td>
              <Td className="text-right">
                <Agrees match={row.match} />
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>

      <Facts>
        <Fact label={t(paypal ? 'provider.batch' : 'provider.payment')}>
          <Mono>{record.payment_id}</Mono>
        </Fact>
        {record.item_id && (
          <Fact label={t('provider.item')}>
            <Mono>{record.item_id}</Mono>
          </Fact>
        )}
        {record.transaction_id && (
          <Fact label={t('provider.transaction')}>
            <Mono>{record.transaction_id}</Mono>
          </Fact>
        )}
        {record.fee != null && (
          <Fact label={t('provider.fee')}>
            <Money amount={record.fee} currency={record.currency ?? receipt.currency} />
          </Fact>
        )}
        {record.completed_at && (
          <Fact label={t('provider.processed')}>
            <Time iso={record.completed_at} />
          </Fact>
        )}
        {record.error && (
          <Fact label={t('provider.error')} wide>
            <span translate="no" className="break-all text-stop">
              {record.error}
            </span>
          </Fact>
        )}
        <Fact label={t('provider.readAt')}>
          <Time iso={record.fetched_at} />
        </Fact>
        <Fact label={t('provider.fingerprint')}>
          <Mono>{record.raw_hash}</Mono>
        </Fact>
      </Facts>

      <details className="text-sm">
        <summary className="target cursor-pointer font-semibold text-brand-deep">
          {t(record.simulated ? 'provider.raw.simulated' : 'provider.raw.paypal')}
        </summary>
        <pre translate="no" tabIndex={0} className="scroll-thin mt-2 max-h-80 overflow-auto rounded-sm bg-wash p-3 font-mono text-xs">
          {JSON.stringify(record.raw, null, 2)}
        </pre>
      </details>
    </div>
  )
}
