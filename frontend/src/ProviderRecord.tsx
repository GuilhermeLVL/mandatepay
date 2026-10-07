import { Check, ChevronDown, CircleAlert, Clock, RefreshCw, Scale, X } from 'lucide-react'
import { useState } from 'react'
import { api, type ProviderCheck } from './api'
import { clock, money, when } from './lib'
import type { Run } from './types'
import { Button, short, TextLink } from './ui'

const ROW: Record<string, string> = {
  amount: 'Amount',
  currency: 'Currency',
  receiver: 'Who received',
  status: 'Status',
  reference: 'Our reference',
}

/** Whether the provider's side of one line agrees with what was approved here. */
function Verdict({ match }: { match: boolean | null }) {
  const look = 'inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap'
  if (match === true)
    return (
      <span className={`${look} text-mint`}>
        <Check className="size-3.5" aria-hidden /> Agrees
      </span>
    )
  if (match === false)
    return (
      <span className={`${look} text-stop`}>
        <X className="size-3.5" aria-hidden /> Differs
      </span>
    )
  return <span className={`${look} text-muted`}>Not there yet</span>
}

/**
 * What the payment provider itself recorded for this payment, read when asked and set beside
 * what the agent asked for and what was approved here. The numbers on the page are this
 * server's; this is the other side of them.
 */
export function ProviderRecord({ run }: { run: Run }) {
  const receipt = run.receipt!
  const paypal = receipt.provider === 'paypal'
  const [seen, setSeen] = useState<ProviderCheck | null>(null)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [raw, setRaw] = useState(false)

  async function read() {
    setBusy(true)
    setProblem('')
    try {
      setSeen(await api.providerRecord(run.id))
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (!seen)
    return (
      <div className="border-t border-line px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-prose text-sm text-muted">
            {paypal
              ? 'These are the numbers this server wrote down. Read what PayPal itself recorded and compare.'
              : 'These are the numbers this server wrote down. In simulated mode there is no PayPal record; you can see the comparison with a made-up one.'}
          </p>
          <Button variant="soft" disabled={busy} onClick={read}>
            <Scale className="size-4" aria-hidden />
            {paypal ? 'Check against PayPal' : 'See the comparison'}
          </Button>
        </div>
        {problem && (
          <p role="alert" className="mt-3 text-sm font-semibold text-stop">
            {problem}
          </p>
        )}
      </div>
    )

  const { record, check, matches } = seen
  const pending = check.some((row) => row.match === null && row.what !== 'reference')
  const cell = (what: string, value: string | null, currency: string | null) =>
    value == null ? '–' : what === 'amount' ? money(value, currency ?? receipt.currency) : value
  const ids: [string, string | null][] = [
    [paypal ? 'PayPal batch' : 'Payment', record.payment_id],
    ['PayPal item', record.item_id],
    ['PayPal transaction', record.transaction_id],
  ]

  return (
    <div className="enter border-t border-line px-5 py-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p
          className={`flex items-center gap-2 text-sm font-semibold ${matches ? (pending ? 'text-hold' : 'text-mint') : 'text-stop'}`}
        >
          {matches ? (
            pending ? (
              <Clock className="size-4 shrink-0" aria-hidden />
            ) : (
              <Check className="size-4 shrink-0" aria-hidden />
            )
          ) : (
            <CircleAlert className="size-4 shrink-0" aria-hidden />
          )}
          {!matches
            ? 'What was recorded differs from what was approved here.'
            : pending
              ? 'Nothing differs so far. The payment is still being processed, so part of the record is not there yet.'
              : 'What was recorded agrees with what was approved here.'}
        </p>
        <TextLink onClick={read} disabled={busy} className="text-sm">
          <RefreshCw className="size-4" aria-hidden /> Read again
        </TextLink>
      </div>

      {record.simulated && (
        <p className="mt-3 rounded-lg bg-hold-soft px-3 py-2 text-sm text-hold">
          Simulated mode: this record was made up by the test server, not read from PayPal. Connect
          PayPal to read the real one.
        </p>
      )}

      {/* On a phone three columns do not fit: each line is its own small block instead. */}
      <ul className="mt-4 divide-y divide-line text-sm sm:hidden">
        {check.map((row) => {
          const currency = check.find((r) => r.what === 'currency')
          const sides: [string, string | null, string | null][] = [
            ['The agent asked', row.asked, currency?.asked ?? null],
            ['Approved here', row.approved, currency?.approved ?? null],
            [record.simulated ? 'Recorded (simulated)' : 'Recorded by PayPal', row.recorded, currency?.recorded ?? null],
          ]
          return (
            <li key={row.what} className={`py-2.5 ${row.match === false ? 'bg-stop-soft/60' : ''}`}>
              <p className="flex items-center justify-between gap-2 font-semibold">
                {ROW[row.what] ?? row.what}
                <Verdict match={row.match} />
              </p>
              <dl className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5">
                {sides.map(([label, value, cur]) => (
                  <div key={label} className="contents">
                    <dt className="text-muted">{label}</dt>
                    <dd translate="no" className="text-right [overflow-wrap:anywhere]">
                      {cell(row.what, value, cur)}
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          )
        })}
      </ul>

      <div className="mt-4 max-sm:hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-xs text-muted">
              <th className="py-1.5 pr-3 font-semibold" />
              <th className="py-1.5 pr-3 font-semibold">The agent asked</th>
              <th className="py-1.5 pr-3 font-semibold">Approved here</th>
              <th className="py-1.5 pr-3 font-semibold">{record.simulated ? 'Recorded (simulated)' : 'Recorded by PayPal'}</th>
              <th className="py-1.5 font-semibold" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {check.map((row) => {
              const currency = check.find((r) => r.what === 'currency')
              return (
                <tr key={row.what} className={row.match === false ? 'bg-stop-soft/60' : ''}>
                  <th scope="row" className="py-2 pr-3 font-normal text-muted">
                    {ROW[row.what] ?? row.what}
                  </th>
                  <td translate="no" className="py-2 pr-3 [overflow-wrap:anywhere]">
                    {cell(row.what, row.asked, currency?.asked ?? null)}
                  </td>
                  <td translate="no" className="py-2 pr-3 font-semibold [overflow-wrap:anywhere]">
                    {cell(row.what, row.approved, currency?.approved ?? null)}
                  </td>
                  <td translate="no" className="py-2 pr-3 font-semibold [overflow-wrap:anywhere]">
                    {cell(row.what, row.recorded, currency?.recorded ?? null)}
                  </td>
                  <td className="py-2 text-right">
                    <Verdict match={row.match} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[11rem_minmax(0,1fr)]">
        {ids
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd translate="no" className="font-mono text-xs [overflow-wrap:anywhere]">
                {value}
              </dd>
            </div>
          ))}
        {record.fee != null && (
          <>
            <dt className="text-muted">Fee charged</dt>
            <dd translate="no">{money(record.fee, record.currency ?? receipt.currency)}</dd>
          </>
        )}
        {record.completed_at && (
          <>
            <dt className="text-muted">Processed</dt>
            <dd translate="no">{when(record.completed_at)}</dd>
          </>
        )}
        {record.error && (
          <>
            <dt className="text-muted">Error</dt>
            <dd translate="no" className="text-stop [overflow-wrap:anywhere]">
              {record.error}
            </dd>
          </>
        )}
        <dt className="text-muted">Read at</dt>
        <dd translate="no">{clock(record.fetched_at)}</dd>
        <dt className="text-muted">Fingerprint of the answer</dt>
        <dd translate="no" title={record.raw_hash} className="font-mono text-xs">
          {short(record.raw_hash, 24)}
        </dd>
      </dl>

      <TextLink onClick={() => setRaw(!raw)} aria-expanded={raw} className="mt-4 text-sm">
        {record.simulated ? 'The record as it is' : 'The answer of PayPal as it came'}
        <ChevronDown className={`size-4 transition-transform duration-150 ${raw ? 'rotate-180' : ''}`} aria-hidden />
      </TextLink>
      {raw && (
        <pre className="scroll-thin mt-2 max-h-80 overflow-auto rounded-lg bg-paper p-3 text-xs">
          {JSON.stringify(record.raw, null, 2)}
        </pre>
      )}
      {problem && (
        <p role="alert" className="mt-3 text-sm font-semibold text-stop">
          {problem}
        </p>
      )}
    </div>
  )
}
