import { useState, type FormEvent } from 'react'
import { api, type Simulation } from './api'
import { money } from './lib'
import type { Mandate, Verdict } from './types'
import { Button } from './ui'

const OUTCOMES: [Verdict, string][] = [
  ['ALLOW', 'Paid without asking'],
  ['REVIEW', 'Waiting for you'],
  ['DENY', 'Blocked'],
]

/** Try other limits on a mandate against its own past requests. Nothing is saved. */
export function WhatIf({ mandate, onError }: { mandate: Mandate; onError: (m: string) => void }) {
  const [autoApprove, setAutoApprove] = useState(mandate.auto_approve_below)
  const [cap, setCap] = useState(mandate.max_per_transaction)
  const [result, setResult] = useState<Simulation | null>(null)
  const [busy, setBusy] = useState(false)

  async function compare(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      setResult(
        await api.simulate(mandate.id, { auto_approve_below: autoApprove, max_per_transaction: cap }),
      )
    } catch (err) {
      onError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const input = 'mt-1 w-32 rounded-lg border border-line bg-white px-3 py-2 text-ink'

  return (
    <details className="mt-5 border-t border-line pt-4 text-sm">
      <summary className="cursor-pointer font-semibold text-brand-deep">
        What if the limits were different?
      </summary>
      <form onSubmit={compare} className="mt-3 flex flex-wrap items-end gap-4">
        <label className="text-muted">
          Pay without asking up to
          <input
            type="number"
            min="0"
            step="0.01"
            required
            value={autoApprove}
            onChange={(e) => setAutoApprove(e.target.value)}
            className={`block ${input}`}
          />
        </label>
        <label className="text-muted">
          Per-purchase cap
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={cap}
            onChange={(e) => setCap(e.target.value)}
            className={`block ${input}`}
          />
        </label>
        <Button type="submit" variant="primary" disabled={busy}>
          Compare on past requests
        </Button>
      </form>

      {result &&
        (result.total === 0 ? (
          <p className="mt-4 text-muted">
            This mandate has no past requests yet. Run a few tasks first.
          </p>
        ) : (
          <div className="enter mt-4">
            <table className="w-full max-w-md">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1.5 font-medium">Of {result.total} past requests</th>
                  <th className="py-1.5 font-medium">Today</th>
                  <th className="py-1.5 font-medium">With these limits</th>
                </tr>
              </thead>
              <tbody>
                {OUTCOMES.map(([verdict, label]) => {
                  const before = result.before[verdict]
                  const after = result.after[verdict]
                  return (
                    <tr key={verdict} className="border-t border-line">
                      <td className="py-1.5">{label}</td>
                      <td className="py-1.5">{before}</td>
                      <td className={`py-1.5 ${after === before ? '' : 'font-semibold text-brand'}`}>
                        {after}
                        {after !== before && ` (${after > before ? '+' : ''}${after - before})`}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="mt-2 max-w-[65ch] text-xs text-muted">
              Each request is judged on its own against {money(autoApprove, mandate.currency)} and{' '}
              {money(cap, mandate.currency)}; running budgets and purchase frequency are left out.
              Nothing was changed.
            </p>
          </div>
        ))}
    </details>
  )
}
