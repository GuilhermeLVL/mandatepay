import { Banknote, Bot, Check, CircleDot, Hand, Minus, ShieldCheck, UserRound, X } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Decide } from './Decide'
import { Dossier } from './Dossier'
import { ProofButton } from './ProofButton'
import { Message, Stopped } from './TaskParts'
import { useTurn } from './useTurn'
import {
  clock,
  describeEvent,
  isFresh,
  money,
  pipeline,
  spendDiff,
  STATUS,
  type DiffRow,
  type Station,
  type StationState,
  type Tone,
} from './lib'
import type { AuditEvent, Mandate, Merchant, Run } from './types'
import { Pill, Sheet, short } from './ui'

interface Props {
  run: Run
  events: AuditEvent[]
  mandate?: Mandate
  merchants: Merchant[]
  // False where the decision is taken on the screen behind, so it is not offered twice.
  decide?: boolean
  onError: (message: string) => void
}

export function RunDetail({ run, events, mandate, merchants, decide = true, onError }: Props) {
  const failed = run.decision?.rules.filter((r) => r.outcome !== 'ALLOW') ?? []
  const passed = run.decision?.rules.filter((r) => r.outcome === 'ALLOW') ?? []
  const registeredPayee = merchants.find((m) => m.id === run.intent?.merchant_id)?.payee
  const rows =
    run.intent && run.decision && mandate
      ? spendDiff(run.intent, run.decision, mandate, registeredPayee)
      : []

  return (
    <div className="space-y-6">
      <Sheet className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow">Task handed to the buying agent</p>
          <div className="flex items-center gap-2">
            <Pill tone={STATUS[run.status].tone}>{STATUS[run.status].label}</Pill>
            {run.status !== 'running' && <ProofButton runId={run.id} onError={onError} />}
          </div>
        </div>
        <Message text={run.task} />
        <Pipeline stations={pipeline(run)} />
        {run.status === 'failed' && run.reason && <Stopped reason={run.reason} />}
      </Sheet>

      {run.status === 'awaiting_approval' && run.intent && run.decision && (
        <ApprovalSlip run={run} rows={rows} decide={decide} onError={onError} />
      )}

      {run.status === 'denied' && run.intent && <BlockedCard run={run} rows={rows} />}

      {run.receipt && <ReceiptCard run={run} />}

      <details className="rounded-2xl border border-line bg-sheet">
        <summary className="cursor-pointer px-5 py-4 font-semibold text-brand-deep">
          Step by step: what happened and every rule checked
        </summary>
      <div className="grid gap-6 border-t border-line p-5 xl:grid-cols-2">
        <div>
          <h3 className="font-semibold">What happened</h3>
          <ol className="mt-4 space-y-4">
            {events.map((e) => {
              const d = describeEvent(e)
              return (
                <li
                  key={e.seq}
                  className={`grid grid-cols-[1.25rem_1fr] gap-3 ${isFresh(e.ts) ? 'enter' : ''}`}
                >
                  <Dot tone={d.tone} />
                  <div>
                    <p className="text-sm font-medium">{d.title}</p>
                    {d.detail && <p className="text-sm text-muted">{d.detail}</p>}
                    <p className="text-xs text-muted">
                      {clock(e.ts)}, entry {e.seq}, {short(e.hash)}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        {run.decision && (
          <div>
            <h3 className="font-semibold">
              Rules checked
            </h3>
            {failed.length > 0 && (
              <ul className="mt-4 space-y-2.5 text-sm">
                {failed.map((r) => (
                  <li key={r.rule} className="grid grid-cols-[1.25rem_1fr] gap-3">
                    <Dot tone={r.outcome === 'REVIEW' ? 'hold' : 'stop'} />
                    <span className="font-medium">{r.message}</span>
                  </li>
                ))}
              </ul>
            )}
            <details className="group mt-4 text-sm" open={failed.length === 0}>
              <summary className="cursor-pointer font-semibold text-brand-deep">
                {failed.length === 0 ? 'Every rule passed' : `${passed.length} rules passed`}
              </summary>
              <ul className="mt-3 space-y-2.5">
                {passed.map((r) => (
                  <li key={r.rule} className="grid grid-cols-[1.25rem_1fr] gap-3">
                    <Dot tone="ok" />
                    <span className="text-muted">{r.message}</span>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        )}
      </div>
      </details>
    </div>
  )
}

const STATION_ICON = { agent: Bot, firewall: ShieldCheck, human: UserRound, payment: Banknote }

const STATION_STYLE: Record<StationState, string> = {
  idle: 'border-line bg-sheet text-line',
  active: 'border-brand bg-sheet text-brand station-live',
  done: 'border-brand-deep bg-brand-deep text-white',
  hold: 'border-gold-deep bg-gold text-ink station-live',
  stop: 'border-stop bg-stop text-white',
  skipped: 'border-dashed border-line bg-sheet text-muted',
}

// The line into a station takes the colour of what happened there.
const SEGMENT: Partial<Record<StationState, string>> = {
  active: 'bg-brand',
  done: 'bg-brand-deep',
  skipped: 'bg-brand-deep',
  hold: 'bg-gold-deep',
  stop: 'bg-stop',
}

/** The four stops between the agent's idea and money leaving the account. */
export function Pipeline({ stations }: { stations: Station[] }) {
  return (
    <ol className="relative mt-6 grid grid-cols-4">
      {stations.map((s, i) => {
        const Icon = s.state === 'skipped' ? Minus : STATION_ICON[s.key]
        const next = stations[i + 1]
        return (
          <li
            key={s.key}
            style={{ '--i': i } as CSSProperties}
            className="relative flex flex-col items-center px-1 text-center"
          >
            {/* From the centre of this station to the centre of the next. */}
            {next && (
              <span aria-hidden className="absolute top-5 left-1/2 h-0.5 w-full bg-line">
                <span
                  className={`segment block h-full ${next.state === 'idle' ? '' : `segment-on ${SEGMENT[next.state]}`}`}
                />
              </span>
            )}
            <span
              className={`station relative z-10 grid size-10 place-items-center rounded-full border-2 ${STATION_STYLE[s.state]} ${s.state === 'stop' ? 'station-stop' : ''}`}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="station-text mt-2 text-sm font-semibold">{s.label}</span>
            <span
              className={`station-text text-xs ${s.state === 'stop' ? 'font-semibold text-stop' : s.state === 'hold' ? 'font-semibold text-hold' : 'text-muted'}`}
            >
              {s.note}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

const DOT: Record<Tone, string> = {
  neutral: 'text-muted',
  ok: 'text-mint',
  hold: 'text-hold',
  stop: 'text-stop',
}

function Dot({ tone }: { tone: Tone }) {
  const Icon = { neutral: CircleDot, ok: Check, hold: Hand, stop: X }[tone]
  return <Icon className={`mt-0.5 size-4 ${DOT[tone]}`} aria-hidden />
}

function DiffTable({ rows, fresh }: { rows: DiffRow[]; fresh: boolean }) {
  // What went over a limit is the point; the limits that held are one click away.
  const broken = rows.filter((r) => !r.ok)
  const held = rows.filter((r) => r.ok)
  const table = (list: DiffRow[], animate: boolean) => (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-muted">
          <th className="py-1.5 pl-2 font-medium">Limit</th>
          <th className="py-1.5 font-medium">Agent asked for</th>
          <th className="py-1.5 font-medium">You allow</th>
        </tr>
      </thead>
      <tbody>
        {list.map((r, i) => (
          <tr
            key={r.label}
            style={{ '--i': i + 2 } as CSSProperties}
            className={`border-t border-line ${r.ok ? '' : 'bg-stop-soft/60'} ${animate ? 'enter' : ''}`}
          >
            <td className="py-1.5 pr-3 pl-2">{r.label}</td>
            <td className={`py-1.5 pr-3 break-all ${r.ok ? '' : 'font-semibold text-stop'}`}>
              {r.requested}
            </td>
            <td className="py-1.5 pr-2 break-all">{r.allowed}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
  if (broken.length === 0) return table(rows, fresh)
  return (
    <div>
      {table(broken, fresh)}
      {held.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-semibold text-brand-deep">
            {held.length === 1 ? '1 other limit was respected' : `${held.length} other limits were respected`}
          </summary>
          <div className="mt-2">{table(held, false)}</div>
        </details>
      )}
    </div>
  )
}

/**
 * The agent's own explanation. A hijacked agent writes a convincing one, so it is kept
 * closed and labelled, below the facts that come from the mandate and the registry.
 */
function AgentWords({ text }: { text: string }) {
  if (!text) return null
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer font-semibold text-muted">
        What the agent says about it (unverified)
      </summary>
      <p className="mt-2 rounded-xl border border-dashed border-line bg-paper px-3 py-2 text-muted">
        "{text}"
      </p>
      <p className="mt-1.5 text-xs text-muted">
        Written by the AI. It can repeat instructions hidden in a web page, so decide from the
        table above.
      </p>
    </details>
  )
}

function ApprovalSlip({
  run,
  rows,
  decide,
  onError,
}: {
  run: Run
  rows: DiffRow[]
  decide: boolean
  onError: (message: string) => void
}) {
  const intent = run.intent!
  // Animate only when the request arrives while you watch, not when browsing back to it.
  const [fresh] = useState(() => isFresh(run.decision!.decided_at, 5000))
  const route = run.routing?.route ?? []
  const approved = (run.approvals ?? []).filter((a) => a.approved).map((a) => a.approver)
  const { approvers } = useTurn(route, approved)

  return (
    <section
      aria-label="Payment waiting for approval"
      className={`overflow-hidden rounded-2xl border bg-sheet ${decide ? 'border-gold-deep shadow-[0_16px_40px_-20px_rgb(0_48_135/0.35)]' : 'border-line'} ${fresh ? 'enter-slip' : ''}`}
    >
      {decide && (
      <div className="flex flex-wrap items-end justify-between gap-4 bg-hold-soft px-5 py-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-hold">
            <span className="hold-dot" aria-hidden />
            The agent is frozen on this payment
          </p>
          <p className="mt-1 text-5xl font-extrabold tracking-tight">
            {money(intent.amount, intent.currency)}
          </p>
          <p className="text-sm">
            {intent.description}, to {intent.payee ?? intent.merchant_id}
          </p>
        </div>
        {decide && (
          <Decide
            key={approved.length}
            runId={run.id}
            approveLabel="Approve payment"
            rejectLabel="Reject payment"
            approvers={approvers}
            onError={onError}
          />
        )}
      </div>
      )}
      <div className="space-y-4 px-5 py-4 text-sm">
        {run.routing?.rule && (
          <p className="rounded-xl border border-line p-3">
            By the rule <span className="font-semibold">{run.routing.rule.name}</span>
            {route.map((s) => (
              <span key={s.group} className="ml-2 font-semibold" translate="no">
                {s.group} ×{s.approvals}
              </span>
            ))}
            {approved.length > 0 && (
              <span className="ml-2 text-muted" translate="no">
                ({approved.join(', ')})
              </span>
            )}
          </p>
        )}
        <Dossier runId={run.id} currency={intent.currency} />
        <DiffTable rows={rows} fresh={fresh} />
        <AgentWords text={intent.justification} />
      </div>
    </section>
  )
}

function BlockedCard({ run, rows }: { run: Run; rows: DiffRow[] }) {
  const intent = run.intent!
  const [fresh] = useState(() => isFresh(run.decision?.decided_at, 5000))
  const rejected = run.approval?.approved === false
  return (
    <section
      aria-label="Blocked payment"
      className={`overflow-hidden rounded-2xl border border-stop/50 bg-sheet ${fresh ? 'enter-slip' : ''}`}
    >
      <div className="bg-stop-soft px-5 py-4">
        <p className="text-sm font-semibold text-stop">
          {rejected ? 'You rejected this payment' : 'Blocked before any money moved'}
        </p>
        <p className="mt-1 text-5xl font-extrabold tracking-tight text-stop line-through decoration-2">
          {money(intent.amount, intent.currency)}
        </p>
        <p className="text-sm">
          {intent.description}, to {intent.payee ?? intent.merchant_id}
        </p>
        {run.reason && <p className="mt-3 max-w-[75ch] text-sm font-medium">{run.reason}</p>}
      </div>
      {rows.length > 0 && (
        <div className="px-5 py-4">
          <DiffTable rows={rows} fresh={fresh} />
          <AgentWords text={intent.justification} />
        </div>
      )}
    </section>
  )
}

function ReceiptCard({ run }: { run: Run }) {
  const receipt = run.receipt!
  const byPolicy = receipt.authorized_by === 'policy'
  return (
    <section
      aria-label="Receipt"
      className={`overflow-hidden rounded-2xl border border-mint/50 bg-sheet ${isFresh(receipt.issued_at) ? 'enter-slip' : ''}`}
    >
      <div className="bg-mint-soft px-5 py-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-mint">
          <Check className="size-4" aria-hidden />
          {byPolicy
            ? 'Paid automatically, inside your budget'
            : `Paid after approval by ${receipt.authorized_by.replace('human:', '')}`}
        </p>
        <p className="mt-1 text-5xl font-extrabold tracking-tight">
          {money(receipt.amount, receipt.currency)}
        </p>
        <p className="text-sm">to {receipt.payee}</p>
        {receipt.delivered_to && (
          <p className="mt-1 text-xs text-muted">
            Sandbox: this merchant has no PayPal account, so the money was delivered to the test
            account {receipt.delivered_to}.
          </p>
        )}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 px-5 py-4 text-sm">
        <dt className="text-muted">Provider reference</dt>
        <dd>
          {receipt.provider} {receipt.provider_payment_id} ({receipt.provider_status})
        </dd>
        <dt className="text-muted">Issued</dt>
        <dd>{clock(receipt.issued_at)}</dd>
        <dt className="text-muted">Signature</dt>
        <dd className="break-all">{short(receipt.signature, 32)}</dd>
      </dl>
    </section>
  )
}
