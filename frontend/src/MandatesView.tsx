import { FilePenLine } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { api } from './api'
import { numberLocale } from './i18n'
import { money } from './lib'
import type { Catalog, Mandate } from './types'
import { Button, Drawer, Hint, Pill, Sheet, short } from './ui'
import { WhatIf } from './WhatIf'

interface Props {
  mandates: Mandate[]
  catalog: Catalog | null
  onChange: () => void
  onError: (message: string) => void
}

const FIELDS = [
  ['auto_approve_below', 'Pay without asking up to', '20'],
  ['max_per_transaction', 'Most for one purchase', '300'],
  ['daily_budget', 'Most in one day', '400'],
  ['total_budget', 'Most in total', '1000'],
] as const

const day = (iso: string) => new Date(iso).toLocaleDateString(numberLocale())

/** The buying agent's budget: the one in force as sentences, and a way to sign a new one. */
export function MandatesView({ mandates, catalog, onChange, onError }: Props) {
  const [signing, setSigning] = useState(false)
  const active = mandates.filter((m) => !m.revoked)
  const past = mandates.filter((m) => m.revoked)
  const shops = (m: Mandate) =>
    m.allowed_merchants
      .map((id) => catalog?.merchants.find((x) => x.id === id)?.name ?? id)
      .join(', ')

  async function revoke(id: string) {
    try {
      await api.revokeMandate(id)
      onChange()
    } catch (err) {
      onError((err as Error).message)
    }
  }

  return (
    <div className="space-y-4">
      {active.length === 0 && (
        <Sheet className="p-6 text-center">
          <p className="font-semibold text-ink">The buying agent has no budget, so it cannot pay.</p>
          <Button variant="primary" className="mt-4" onClick={() => setSigning(true)}>
            <FilePenLine className="size-4" aria-hidden /> Sign a budget
          </Button>
        </Sheet>
      )}

      {active.map((m) => (
        <Sheet key={m.id} className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 translate="no" className="text-lg font-semibold text-ink">
                {m.name}
              </h3>
              <p className="flex items-center gap-1.5 text-sm text-muted">
                Signed budget, valid until {day(m.expires_at)}
                <Hint>
                  A budget is signed when it is created, so nobody can change its limits later
                  without it showing. To change one, revoke it and sign a new one.
                </Hint>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setSigning(true)}>
                <FilePenLine className="size-4" aria-hidden /> Sign a new budget
              </Button>
              <Button variant="danger" onClick={() => revoke(m.id)}>
                Revoke
              </Button>
            </div>
          </div>

          <ul className="mt-5 space-y-2 text-lg">
            <Line>
              Pays on its own up to <Value>{money(m.auto_approve_below, m.currency)}</Value>. Above
              that, it asks you.
            </Line>
            <Line>
              Never more than <Value>{money(m.max_per_transaction, m.currency)}</Value> in one
              purchase.
            </Line>
            <Line>
              At most <Value>{money(m.daily_budget, m.currency)}</Value> a day and{' '}
              <Value>{money(m.total_budget, m.currency)}</Value> in total.
            </Line>
            <Line>
              Pays without review only <Value>{shops(m) || 'no shop'}</Value>. Any other shop
              stops and asks.
            </Line>
          </ul>

          <WhatIf mandate={m} onError={onError} />
          <details className="mt-3 text-sm text-muted">
            <summary className="cursor-pointer font-semibold text-brand-deep">
              Technical details
            </summary>
            <p className="mt-2">
              Signature{' '}
              <span translate="no" className="font-mono text-xs">
                {short(m.signature, 24)}
              </span>
            </p>
          </details>
        </Sheet>
      ))}

      {past.length > 0 && (
        <details className="rounded-2xl border border-line bg-sheet px-5 py-3 text-sm">
          <summary className="cursor-pointer font-semibold text-brand-deep">
            Earlier budgets, no longer in force
          </summary>
          <ul className="mt-3 divide-y divide-line">
            {past.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-2">
                <span translate="no" className="font-semibold text-ink">
                  {m.name}
                </span>
                <span className="text-muted">
                  {money(m.total_budget, m.currency)}, {day(m.created_at)}
                </span>
                <span className="ml-auto">
                  <Pill tone="stop">Revoked</Pill>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {signing && (
        <Drawer label="Sign a new budget" onClose={() => setSigning(false)}>
          <SignForm
            catalog={catalog}
            replaces={active.length > 0}
            onSigned={() => {
              setSigning(false)
              onChange()
            }}
            onError={onError}
          />
        </Drawer>
      )}
    </div>
  )
}

function Line({ children }: { children: ReactNode }) {
  return <li className="max-w-prose text-ink">{children}</li>
}

function Value({ children }: { children: ReactNode }) {
  return <strong className="font-extrabold text-brand-deep">{children}</strong>
}

function SignForm({
  catalog,
  replaces,
  onSigned,
  onError,
}: {
  catalog: Catalog | null
  // There is a budget in force, which stays until it is revoked.
  replaces: boolean
  onSigned: () => void
  onError: (message: string) => void
}) {
  const [name, setName] = useState('')
  const [limits, setLimits] = useState<Record<string, string>>(
    Object.fromEntries(FIELDS.map(([key, , initial]) => [key, initial])),
  )
  const [merchants, setMerchants] = useState<string[]>([])
  const [days, setDays] = useState('30')
  const input = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink'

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
      onSigned()
    } catch (err) {
      onError((err as Error).message)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <p className="eyebrow">Buying agent</p>
      <h2 className="display mt-2 text-display">
        Sign a <em>new budget.</em>
      </h2>
      {replaces && (
        <p className="mt-2 text-sm text-muted">
          The budget in force keeps working until you revoke it.
        </p>
      )}
      <form onSubmit={submit} className="mt-4 grid gap-4 rounded-2xl bg-sheet p-5 text-sm sm:grid-cols-2">
        <label className="block text-muted sm:col-span-2">
          Name
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Cloud and data, October"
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
        <fieldset className="sm:col-span-2">
          <legend className="text-muted">Shops it can pay without review</legend>
          <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
            {catalog?.merchants.map((m) => (
              <label key={m.id} className="flex items-center gap-2 text-ink">
                <input
                  type="checkbox"
                  checked={merchants.includes(m.id)}
                  onChange={(e) =>
                    setMerchants(
                      e.target.checked ? [...merchants, m.id] : merchants.filter((x) => x !== m.id),
                    )
                  }
                />
                <span translate="no">{m.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" variant="primary" className="sm:col-span-2">
          Sign budget
        </Button>
      </form>
    </div>
  )
}
