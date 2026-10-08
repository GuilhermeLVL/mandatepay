import { FilePenLine } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { api, type Simulation } from '@/core/api'
import { budgetUsage, money } from '@/core/lib'
import type { Mandate, Run, Verdict } from '@/core/types'
import { keys, queryClient, useCatalog, useMandates } from '@/data/queries'
import { numberLocale, tr } from '@/i18n'
import {
  Async,
  Button,
  Checkbox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Field,
  Hint,
  Input,
  Meter,
  Money,
  Mono,
  Section,
  Status,
  Table,
  Td,
  Th,
  toast,
} from '@/ui'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

const FIELDS = [
  ['auto_approve_below', 'Pay without asking up to', '20'],
  ['max_per_transaction', 'Most for one purchase', '300'],
  ['daily_budget', 'Most in one day', '400'],
  ['total_budget', 'Most in total', '1000'],
] as const

const OUTCOMES: [Verdict, string][] = [
  ['ALLOW', 'Paid without asking'],
  ['REVIEW', 'Waiting for you'],
  ['DENY', 'Blocked'],
]

const day = (iso: string) => new Date(iso).toLocaleDateString(numberLocale())
const refresh = () => queryClient.invalidateQueries({ queryKey: keys.mandates })

const Value = ({ children }: { children: ReactNode }) => (
  <strong translate="no" className="font-extrabold text-brand-deep">
    {children}
  </strong>
)

/** Try other limits on a budget against its own past requests. Nothing is saved. */
function WhatIf({ mandate }: { mandate: Mandate }) {
  const [autoApprove, setAutoApprove] = useState(mandate.auto_approve_below)
  const [cap, setCap] = useState(mandate.max_per_transaction)
  const [result, setResult] = useState<Simulation | null>(null)
  const [busy, setBusy] = useState(false)

  async function compare(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      setResult(await api.simulate(mandate.id, { auto_approve_below: autoApprove, max_per_transaction: cap }))
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="text-sm">
      <summary className="target cursor-pointer font-semibold text-brand-deep">
        {tr('What if the limits were different?')}
      </summary>
      <form onSubmit={compare} className="mt-3 flex flex-wrap items-end gap-4">
        <Field label={tr('Pay without asking up to')} className="w-40">
          <Input type="number" min="0" step="0.01" required value={autoApprove} onChange={(e) => setAutoApprove(e.target.value)} />
        </Field>
        <Field label={tr('Per-purchase cap')} className="w-40">
          <Input type="number" min="0.01" step="0.01" required value={cap} onChange={(e) => setCap(e.target.value)} />
        </Field>
        <Button type="submit" loading={busy}>
          {tr('Compare on past requests')}
        </Button>
      </form>
      {result &&
        (result.total === 0 ? (
          <p className="mt-4 text-muted">{tr('This budget has no past requests yet. Run a few tasks first.')}</p>
        ) : (
          <div className="mt-4" aria-live="polite">
            <Table label={tr('What if the limits were different?')} className="max-w-md">
              <thead>
                <tr>
                  <Th>
                    {tr('Past requests')}: <span translate="no">{result.total}</span>
                  </Th>
                  <Th>{tr('Today')}</Th>
                  <Th>{tr('With these limits')}</Th>
                </tr>
              </thead>
              <tbody>
                {OUTCOMES.map(([verdict, label]) => {
                  const before = result.before[verdict]
                  const after = result.after[verdict]
                  return (
                    <tr key={verdict}>
                      <Td>{tr(label)}</Td>
                      <Td className="tabular">{before}</Td>
                      <Td className={after === before ? 'tabular' : 'tabular font-bold text-brand-deep'}>
                        {after}
                        {after !== before && ` (${after > before ? '+' : ''}${after - before})`}
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
            <p className="mt-2 max-w-prose text-xs text-muted">
              {tr('Each request is judged on its own against these two limits; running budgets and purchase frequency are left out. Nothing was changed.')}
            </p>
          </div>
        ))}
    </details>
  )
}

function SignForm({ replaces, onSigned }: { replaces: boolean; onSigned: () => void }) {
  const catalog = useCatalog().data
  const [name, setName] = useState('')
  const [limits, setLimits] = useState<Record<string, string>>(
    Object.fromEntries(FIELDS.map(([key, , initial]) => [key, initial])),
  )
  const [merchants, setMerchants] = useState<string[]>([])
  const [days, setDays] = useState('30')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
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
      await refresh()
      toast.done(tr('Budget signed'))
      onSigned()
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 *:min-w-0 sm:grid-cols-2">
      {replaces && (
        <p className="text-sm text-muted sm:col-span-2">{tr('The budget in force keeps working until you revoke it.')}</p>
      )}
      <Field label={tr('Name')} className="sm:col-span-2">
        <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('Cloud and data, October')} />
      </Field>
      {FIELDS.map(([key, label]) => (
        <Field key={key} label={`${tr(label)} (USD)`}>
          <Input
            required
            type="number"
            min="0"
            step="0.01"
            value={limits[key]}
            onChange={(e) => setLimits({ ...limits, [key]: e.target.value })}
          />
        </Field>
      ))}
      <Field label={tr('Valid for (days)')}>
        <Input required type="number" min="1" value={days} onChange={(e) => setDays(e.target.value)} />
      </Field>
      <fieldset className="sm:col-span-2">
        <legend className="text-sm font-semibold">{tr('Shops it can pay without review')}</legend>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          {catalog?.merchants.map((m) => (
            <Checkbox
              key={m.id}
              checked={merchants.includes(m.id)}
              onChange={(e) => setMerchants(e.target.checked ? [...merchants, m.id] : merchants.filter((x) => x !== m.id))}
            >
              <span translate="no">{m.name}</span>
            </Checkbox>
          ))}
        </div>
      </fieldset>
      <Button type="submit" variant="primary" loading={busy} className="sm:col-span-2">
        {tr('Sign budget')}
      </Button>
    </form>
  )
}

/** The signed budget of the buying agent: how much of it is used, and the document itself. */
export function Budget({ runs }: { runs: Run[] }) {
  const mandates = useMandates()
  const catalog = useCatalog().data
  const [signing, setSigning] = useState(false)
  const [revoking, setRevoking] = useState<Mandate | null>(null)
  const [busy, setBusy] = useState(false)

  const shops = (m: Mandate) =>
    m.allowed_merchants.map((id) => catalog?.merchants.find((x) => x.id === id)?.name ?? id).join(', ')

  async function revoke() {
    if (!revoking) return
    setBusy(true)
    try {
      await api.revokeMandate(revoking.id)
      await refresh()
      toast.done(tr('Budget revoked'))
      setRevoking(null)
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      title={tr('On its own')}
      lead={tr('It can only pay inside a budget you signed. To change it, revoke it and sign a new one.')}
    >
      <Async query={mandates} isEmpty={() => false}>
        {(all) => {
          const active = all.filter((m) => !m.revoked)
          const past = all.filter((m) => m.revoked)
          return (
            <div className="flex flex-col gap-6">
              {active.length === 0 && (
                <EmptyState
                  title={tr('The buying agent has no budget, so it cannot pay.')}
                  action={
                    <Button variant="primary" onClick={() => setSigning(true)}>
                      <FilePenLine className="size-4" aria-hidden /> {tr('Sign a budget')}
                    </Button>
                  }
                />
              )}
              {active.map((m) => {
                const used = budgetUsage(runs, m.id)
                return (
                  <article key={m.id} className="flex flex-col gap-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 translate="no" className="text-lg font-bold wrap-anywhere">
                          {m.name}
                        </h3>
                        <p className="flex items-center gap-1.5 text-sm text-muted">
                          {tr('Signed budget, valid until')} {day(m.expires_at)}
                          <Hint>
                            {tr('A budget is signed when it is created, so nobody can change its limits later without it showing. To change one, revoke it and sign a new one.')}
                          </Hint>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button onClick={() => setSigning(true)}>
                          <FilePenLine className="size-4" aria-hidden /> {tr('Sign a new budget')}
                        </Button>
                        <Button variant="danger" onClick={() => setRevoking(m)}>
                          {tr('Revoke')}
                        </Button>
                      </div>
                    </div>

                    <div className="grid gap-4 *:min-w-0 sm:grid-cols-2">
                      <Meter label={tr('Today')} value={used.today} max={Number(m.daily_budget)}>
                        <Money amount={used.today} currency={m.currency} /> / <Money amount={m.daily_budget} currency={m.currency} />
                      </Meter>
                      <Meter label={tr('In total')} value={used.total} max={Number(m.total_budget)}>
                        <Money amount={used.total} currency={m.currency} /> / <Money amount={m.total_budget} currency={m.currency} />
                      </Meter>
                    </div>

                    <ul className="flex max-w-prose flex-col gap-2">
                      <li>
                        {tr('Pays on its own up to')} <Value>{money(m.auto_approve_below, m.currency)}</Value>.{' '}
                        {tr('Above that, it asks you.')}
                      </li>
                      <li>
                        {tr('Never more than')} <Value>{money(m.max_per_transaction, m.currency)}</Value> {tr('in one purchase.')}
                      </li>
                      <li>
                        {tr('At most')} <Value>{money(m.daily_budget, m.currency)}</Value> {tr('a day and')}{' '}
                        <Value>{money(m.total_budget, m.currency)}</Value> {tr('in total.')}
                      </li>
                      <li>
                        {tr('Pays without review only')} <Value>{shops(m) || tr('no shop')}</Value>.{' '}
                        {tr('Any other shop stops and asks.')}
                      </li>
                    </ul>

                    <WhatIf mandate={m} />
                    <details className="text-sm text-muted">
                      <summary className="target cursor-pointer font-semibold text-brand-deep">{tr('Technical details')}</summary>
                      <p className="mt-2">
                        {tr('Signature')} <Mono>{m.signature ?? '–'}</Mono>
                      </p>
                    </details>
                  </article>
                )
              })}

              {past.length > 0 && (
                <details className="text-sm">
                  <summary className="target cursor-pointer font-semibold text-brand-deep">
                    {tr('Earlier budgets, no longer in force')}
                  </summary>
                  <ul className="mt-2 divide-y divide-line">
                    {past.map((m) => (
                      <li key={m.id} className="flex flex-wrap items-center gap-3 py-2">
                        <span translate="no" className="font-semibold wrap-anywhere">
                          {m.name}
                        </span>
                        <span className="text-muted">
                          <Money amount={m.total_budget} currency={m.currency} />, {day(m.created_at)}
                        </span>
                        <span className="ml-auto">
                          <Status tone="stop">{tr('Revoked')}</Status>
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              <Dialog open={signing} onClose={() => setSigning(false)} title={tr('Sign a new budget')} lead={tr('Buying agent')}>
                <SignForm replaces={active.length > 0} onSigned={() => setSigning(false)} />
              </Dialog>
              <ConfirmDialog
                open={revoking !== null}
                onClose={() => setRevoking(null)}
                onConfirm={revoke}
                loading={busy}
                title={tr('Revoke this budget?')}
                confirmLabel={tr('Revoke')}
              >
                {tr('The buying agent stops paying at once. A revoked budget cannot be brought back: you sign a new one.')}
              </ConfirmDialog>
            </div>
          )
        }}
      </Async>
    </Section>
  )
}
