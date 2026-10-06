import { useState, type FormEvent } from 'react'
import { numberLocale } from './i18n'
import { api } from './api'
import { money } from './lib'
import type { Catalog, Mandate } from './types'
import { Button, Pill, Sheet, short } from './ui'
import { WhatIf } from './WhatIf'

interface Props {
  mandates: Mandate[]
  catalog: Catalog | null
  onChange: () => void
  onError: (message: string) => void
}

const FIELDS = [
  ['auto_approve_below', 'Pay without asking up to', '20'],
  ['max_per_transaction', 'Per-purchase cap', '300'],
  ['daily_budget', 'Daily budget', '400'],
  ['total_budget', 'Total budget', '1000'],
] as const

export function MandatesView({ mandates, catalog, onChange, onError }: Props) {
  const [name, setName] = useState('')
  const [limits, setLimits] = useState<Record<string, string>>(
    Object.fromEntries(FIELDS.map(([key, , initial]) => [key, initial])),
  )
  const [merchants, setMerchants] = useState<string[]>([])
  const [days, setDays] = useState('30')

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      await api.createMandate({
        name,
        auto_approve_below: limits.auto_approve_below,
        max_per_transaction: limits.max_per_transaction,
        daily_budget: limits.daily_budget,
        total_budget: limits.total_budget,
        allowed_merchants: merchants,
        expires_at: new Date(Date.now() + Number(days) * 86_400_000).toISOString(),
      })
      setName('')
      onChange()
    } catch (err) {
      onError((err as Error).message)
    }
  }

  async function revoke(id: string) {
    try {
      await api.revokeMandate(id)
      onChange()
    } catch (err) {
      onError((err as Error).message)
    }
  }

  const input = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink'

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-4">
        {mandates.map((m) => (
          <Sheet key={m.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">{m.name}</h3>
                <p className="text-sm text-muted">
                  Expires {new Date(m.expires_at).toLocaleDateString(numberLocale())}, signature{' '}
                  {short(m.signature, 16)}
                </p>
              </div>
              {m.revoked ? (
                <Pill tone="stop">Revoked</Pill>
              ) : (
                <Button variant="danger" onClick={() => revoke(m.id)}>
                  Revoke mandate
                </Button>
              )}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              {FIELDS.map(([key, label]) => (
                <div key={key}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-lg font-semibold">{money(m[key], m.currency)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm">
              <span className="text-muted">Can pay without review: </span>
              {m.allowed_merchants.join(', ') || 'no merchant'}
            </p>
            {!m.revoked && <WhatIf mandate={m} onError={onError} />}
          </Sheet>
        ))}
      </div>

      <Sheet className="h-fit p-4">
        <h2 className="font-semibold">New mandate</h2>
        <form onSubmit={submit} className="mt-3 space-y-3 text-sm">
          <label className="block text-muted">
            Name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={input}
            />
          </label>
          {FIELDS.map(([key, label]) => (
            <label key={key} className="block text-muted">
              {label} (USD)
              <input
                required
                type="number"
                min="0"
                step="0.01"
                value={limits[key]}
                onChange={(e) => setLimits({ ...limits, [key]: e.target.value })}
                className={input}
              />
            </label>
          ))}
          <label className="block text-muted">
            Valid for (days)
            <input
              required
              type="number"
              min="1"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className={input}
            />
          </label>
          <fieldset>
            <legend className="text-muted">Merchants it can pay without review</legend>
            {catalog?.merchants.map((m) => (
              <label key={m.id} className="mt-1 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={merchants.includes(m.id)}
                  onChange={(e) =>
                    setMerchants(
                      e.target.checked ? [...merchants, m.id] : merchants.filter((x) => x !== m.id),
                    )
                  }
                />
                {m.name}
              </label>
            ))}
          </fieldset>
          <Button type="submit" variant="primary" className="w-full">
            Sign mandate
          </Button>
        </form>
      </Sheet>
    </div>
  )
}
