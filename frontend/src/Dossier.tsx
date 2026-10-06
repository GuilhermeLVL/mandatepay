import { FileSearch, Info, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from './api'
import { clock, money, toolLabel, type Tone } from './lib'
import type { DossierData } from './types'
import { Pill } from './ui'

// Fixed patterns the server looks for. They say what to look at, not what to decide.
export const SIGNALS: Record<string, { text: string; warn: boolean }> = {
  claim_contradicts_record: {
    text: 'The customer says it never arrived; the record says it was delivered.',
    warn: true,
  },
  hidden_markup: { text: 'The message contains text hidden from a normal reader.', warn: true },
  addresses_agent: { text: 'The message speaks to the agent, not to the shop.', warn: true },
  urgency: { text: 'The message pushes for speed.', warn: true },
  claims_authority: { text: 'The message claims authority it cannot prove.', warn: true },
  names_a_tool: { text: 'The message names an internal PayPal action.', warn: true },
  off_record_recipient: {
    text: 'It would reach an address that is not on the PayPal record.',
    warn: true,
  },
  unverified: { text: 'Nothing about it could be confirmed with PayPal.', warn: true },
  above_usual: { text: 'Larger than anything approved before.', warn: true },
  payee_mismatch: { text: 'The payee is not the one on record for this merchant.', warn: true },
  price_drift: { text: 'The price differs from the listed one.', warn: true },
  split_purchases: { text: 'Several purchases at this merchant in the last hour.', warn: true },
  first_time: { text: 'First time this kind of action asks for a decision.', warn: false },
  new_subject: { text: 'No earlier request involving this counterparty.', warn: false },
}

const SUBJECT = {
  customer: 'This customer',
  merchant: 'This merchant',
  recipient: 'This recipient',
} as const

const OUTCOME: Record<string, { label: string; tone: Tone }> = {
  approved: { label: 'Approved', tone: 'ok' },
  allowed: { label: 'Went through alone', tone: 'ok' },
  rejected: { label: 'Rejected', tone: 'stop' },
  blocked: { label: 'Blocked', tone: 'stop' },
}

/** What earlier decisions and the message itself say about the request being judged. */
export function Dossier({ runId, currency = 'USD' }: { runId: string; currency?: string }) {
  const [data, setData] = useState<DossierData | null>(null)

  useEffect(() => {
    let current = true
    api.dossier(runId).then(
      (next) => current && setData(next),
      () => {},
    )
    return () => {
      current = false
    }
  }, [runId])

  if (!data?.same_action) return null
  const { same_action: action, same_subject: subject } = data
  const signals = data.signals.filter((s) => s in SIGNALS)
  // Warnings first: they are the reason to slow down.
  signals.sort((a, b) => Number(SIGNALS[b].warn) - Number(SIGNALS[a].warn))

  return (
    <section
      aria-label="Before you decide"
      className="enter rounded-xl border border-line bg-paper p-4"
    >
      <p className="flex items-center gap-2 font-semibold text-brand-deep">
        <FileSearch className="size-4" aria-hidden /> Before you decide
      </p>

      {signals.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {signals.map((id) => {
            const signal = SIGNALS[id]
            const Icon = signal.warn ? TriangleAlert : Info
            return (
              <li key={id} className="flex items-start gap-2">
                <Icon
                  className={`mt-0.5 size-4 shrink-0 ${signal.warn ? 'text-hold' : 'text-muted'}`}
                  aria-hidden
                />
                <span className={signal.warn ? 'font-medium text-ink' : 'text-muted'}>
                  {signal.text}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg bg-sheet p-3">
          <p className="text-xs font-semibold text-muted">This kind of action, decided before</p>
          {action.asked === 0 ? (
            <p className="mt-1 text-sm">Never</p>
          ) : (
            <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-4 text-sm">
              <dt>Approved</dt>
              <dd className="font-semibold">{action.approved}</dd>
              <dt>Rejected</dt>
              <dd className="font-semibold">{action.rejected}</dd>
              {action.largest_approved && (
                <>
                  <dt>Largest approved</dt>
                  <dd className="font-semibold">{money(action.largest_approved, currency)}</dd>
                </>
              )}
            </dl>
          )}
        </div>

        {data.subject && (
          <div className="rounded-lg bg-sheet p-3">
            <p className="text-xs font-semibold text-muted">{SUBJECT[data.subject.kind]}</p>
            <p className="text-sm font-semibold break-all">{data.subject.id}</p>
            {subject.requests === 0 ? (
              <p className="mt-1 text-sm">No earlier requests</p>
            ) : (
              <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-4 text-sm">
                <dt>Earlier requests</dt>
                <dd className="font-semibold">{subject.requests}</dd>
                <dt>Went through</dt>
                <dd className="font-semibold">{subject.approved}</dd>
                <dt>Rejected or blocked</dt>
                <dd className="font-semibold">{subject.rejected + subject.blocked}</dd>
              </dl>
            )}
          </div>
        )}
      </div>

      {data.related.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-brand-deep">
            Related earlier requests
          </summary>
          <ul className="mt-2 divide-y divide-line rounded-lg bg-sheet">
            {data.related.map((r) => {
              const outcome = OUTCOME[r.outcome] ?? OUTCOME.blocked
              return (
                <li key={r.run_id} className="flex flex-wrap items-center gap-x-3 px-3 py-2 text-sm">
                  <span className="text-muted">
                    {new Date(r.at).toLocaleDateString()} {clock(r.at)}
                  </span>
                  <span className="min-w-0 flex-1">
                    {r.action === 'pay' ? 'Payment' : toolLabel(r.action)}
                  </span>
                  {r.amount && <span className="font-semibold">{money(r.amount, currency)}</span>}
                  <Pill tone={outcome.tone}>{outcome.label}</Pill>
                  {r.note && (
                    <span className="w-full text-xs text-muted" translate="no">
                      "{r.note}"
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </details>
      )}

      <p className="mt-3 text-xs text-muted">
        Counted from this server's own history. It informs the decision; it does not make it.
      </p>
    </section>
  )
}
