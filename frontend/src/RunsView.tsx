import { Check, CircleDot, Hand, Play, ShieldX, X } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { api } from './api'
import { clock, describeEvent, isFresh, money, spendDiff, STATUS, type Tone } from './lib'
import type { AuditEvent, Catalog, Mandate, Run } from './types'
import { Button, Pill, Sheet, short } from './ui'

interface Props {
  runs: Run[]
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  onError: (message: string) => void
}

export function RunsView({ runs, events, mandates, catalog, onError }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const active = mandates.filter((m) => !m.revoked)
  const [mandateId, setMandateId] = useState('')
  const [task, setTask] = useState('')
  const mandate = active.find((m) => m.id === mandateId) ?? active[0]
  const selected = runs.find((r) => r.id === selectedId) ?? runs[0]

  async function start(taskText: string, scenario: string | null) {
    if (!mandate) return
    try {
      const run = await api.startRun({ task: taskText, mandate_id: mandate.id, scenario })
      setSelectedId(run.id)
      setTask('')
    } catch (e) {
      onError((e as Error).message)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <div className="space-y-6">
        <Sheet className="p-4">
          <h2 className="font-semibold">Give the agent a task</h2>
          {active.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No active mandate. Create one under Mandates before the agent can spend.
            </p>
          ) : (
            <>
              <label className="mt-3 block text-sm text-muted">
                Spending under
                <select
                  className="mt-1 w-full rounded-md border border-line bg-white px-2 py-1.5 text-ink"
                  value={mandate?.id}
                  onChange={(e) => setMandateId(e.target.value)}
                >
                  {active.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <ul className="mt-3 space-y-2">
                {catalog?.scenarios.map((s) => (
                  <li key={s.id}>
                    <button
                      onClick={() => start(s.task, s.id)}
                      className="pressable flex w-full items-start gap-3 rounded-md border border-line bg-white p-3 text-left hover:border-mint"
                    >
                      <Play className="mt-0.5 size-4 shrink-0 text-mint" aria-hidden />
                      <span>
                        <span className="block text-sm font-semibold">{s.label}</span>
                        <span className="block text-sm text-muted">{s.task}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <form
                className="mt-4 border-t border-line pt-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (task.trim()) start(task.trim(), null)
                }}
              >
                <label className="block text-sm text-muted" htmlFor="task">
                  Or write your own task for the local model
                </label>
                <textarea
                  id="task"
                  rows={2}
                  value={task}
                  onChange={(e) => setTask(e.target.value)}
                  placeholder="Buy a 2 hour GPU burst on CloudHost"
                  className="mt-1 w-full rounded-md border border-line bg-white px-2 py-1.5 text-sm"
                />
                <Button type="submit" disabled={!task.trim()} className="mt-2 w-full">
                  Send task to agent
                </Button>
              </form>
            </>
          )}
        </Sheet>

        <Sheet>
          <h2 className="border-b border-line px-4 py-3 font-semibold">Runs</h2>
          {runs.length === 0 ? (
            <p className="p-4 text-sm text-muted">Nothing yet. Pick a task above to start one.</p>
          ) : (
            <ul className="divide-y divide-line">
              {runs.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => setSelectedId(r.id)}
                    aria-current={r.id === selected?.id}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-paper/60 aria-[current=true]:bg-mint-soft/50"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{r.task}</span>
                      <span className="text-xs text-muted">
                        {clock(r.created_at)}
                        {r.intent && `, ${money(r.intent.amount, r.intent.currency)}`}
                      </span>
                    </span>
                    <Pill tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Pill>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      </div>

      {selected ? (
        <RunDetail
          run={selected}
          events={events.filter((e) => e.run_id === selected.id)}
          mandate={mandates.find((m) => m.id === selected.mandate_id)}
          onError={onError}
        />
      ) : (
        <Sheet className="grid place-items-center p-12 text-center text-muted">
          <p className="max-w-sm">
            Every payment the agent attempts shows up here: what it asked for, which rules it hit,
            and who let the money through.
          </p>
        </Sheet>
      )}
    </div>
  )
}

function RunDetail({
  run,
  events,
  mandate,
  onError,
}: {
  run: Run
  events: AuditEvent[]
  mandate?: Mandate
  onError: (message: string) => void
}) {
  const failed = run.decision?.rules.filter((r) => r.outcome !== 'ALLOW') ?? []
  const passed = run.decision?.rules.filter((r) => r.outcome === 'ALLOW') ?? []

  return (
    <div className="space-y-6">
      <Sheet className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="max-w-[40ch] text-xl font-semibold text-balance">{run.task}</h2>
          <Pill tone={STATUS[run.status].tone}>{STATUS[run.status].label}</Pill>
        </div>
        {run.reason && run.status !== 'paid' && (
          <p className="mt-3 flex gap-2 rounded-md bg-stop-soft p-3 text-sm text-stop">
            <ShieldX className="mt-0.5 size-4 shrink-0" aria-hidden />
            {run.reason}
          </p>
        )}
      </Sheet>

      {run.status === 'awaiting_approval' && run.intent && run.decision && mandate && (
        <ApprovalSlip run={run} mandate={mandate} onError={onError} />
      )}

      {run.receipt && (
        <Sheet className={`p-5 ${isFresh(run.receipt.issued_at) ? 'enter-slip' : ''}`}>
          <h3 className="font-semibold">Receipt</h3>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
            <dt className="text-muted">Amount</dt>
            <dd className="font-semibold">{money(run.receipt.amount, run.receipt.currency)}</dd>
            <dt className="text-muted">Paid to</dt>
            <dd>{run.receipt.payee}</dd>
            <dt className="text-muted">Provider reference</dt>
            <dd>
              {run.receipt.provider} {run.receipt.provider_payment_id} (
              {run.receipt.provider_status})
            </dd>
            <dt className="text-muted">Authorized by</dt>
            <dd>{run.receipt.authorized_by}</dd>
            <dt className="text-muted">Signature</dt>
            <dd className="break-all">{short(run.receipt.signature, 32)}</dd>
          </dl>
        </Sheet>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Sheet className="p-5">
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
        </Sheet>

        {run.decision && (
          <Sheet className="p-5">
            <h3 className="font-semibold">Firewall rules</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[...failed, ...passed].map((r) => (
                <li key={r.rule} className="grid grid-cols-[1.25rem_1fr] gap-3">
                  <Dot tone={r.outcome === 'ALLOW' ? 'ok' : r.outcome === 'REVIEW' ? 'hold' : 'stop'} />
                  <span className={r.outcome === 'ALLOW' ? 'text-muted' : 'font-medium'}>
                    {r.message}
                  </span>
                </li>
              ))}
            </ul>
          </Sheet>
        )}
      </div>
    </div>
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

function ApprovalSlip({
  run,
  mandate,
  onError,
}: {
  run: Run
  mandate: Mandate
  onError: (message: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const intent = run.intent!
  const rows = spendDiff(intent, run.decision!, mandate)
  // Animate only when the request arrives while you watch, not when browsing back to it.
  const [fresh] = useState(() => isFresh(run.decision!.decided_at, 5000))

  async function decide(approved: boolean) {
    setBusy(true)
    try {
      await api.resolve(run.id, approved)
    } catch (e) {
      onError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <section
      aria-label="Payment waiting for approval"
      className={`overflow-hidden rounded-lg border-2 border-hold bg-sheet ${fresh ? 'enter-slip' : ''}`}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 bg-hold-soft px-5 py-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-hold">
            <span className="hold-dot" aria-hidden />
            The agent is frozen on this payment
          </p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight">
            {money(intent.amount, intent.currency)}
          </p>
          <p className="text-sm">
            {intent.description}, to {intent.payee ?? intent.merchant_id}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="danger" disabled={busy} onClick={() => decide(false)}>
            <X className="size-4" aria-hidden /> Reject payment
          </Button>
          <Button variant="primary" disabled={busy} onClick={() => decide(true)}>
            <Check className="size-4" aria-hidden /> Approve payment
          </Button>
        </div>
      </div>
      <div className="slip-edge bg-hold-soft" />
      <div className="px-5 py-4">
        <p className="text-sm text-muted">Agent's reason: {intent.justification}</p>
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-1.5 font-medium">Limit</th>
              <th className="py-1.5 font-medium">Agent asked for</th>
              <th className="py-1.5 font-medium">Mandate allows</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.label}
                style={{ '--i': i + 2 } as CSSProperties}
                className={`border-t border-line ${r.ok ? '' : 'bg-stop-soft/60'} ${fresh ? 'enter' : ''}`}
              >
                <td className="py-1.5 pr-3">{r.label}</td>
                <td className={`py-1.5 pr-3 ${r.ok ? '' : 'font-semibold text-stop'}`}>
                  {r.requested}
                </td>
                <td className="py-1.5">{r.allowed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
