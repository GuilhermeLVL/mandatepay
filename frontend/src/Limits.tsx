import { FlaskConical, RotateCcw } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from './api'
import { budgetUsage } from './lib'
import { MandatesView } from './MandatesView'
import { SelfTest } from './SelfTest'
import type { Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Meter, Sheet } from './ui'

/** Wipes the demonstration, behind a second click. */
export function Restart({ onRestart }: { onRestart: () => Promise<void> }) {
  const [stage, setStage] = useState<'idle' | 'confirm' | 'busy'>('idle')
  return (
    <section className="border-t border-line pt-6">
      <h2 className="font-semibold text-ink">Start the demonstration over</h2>
      <p className="mt-1 max-w-prose text-sm text-muted">
        Clears every task, payment record and log entry on this server and puts the budget and
        rules back to where they started. Use it before showing the product to someone.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {stage === 'idle' ? (
          <Button onClick={() => setStage('confirm')}>
            <RotateCcw className="size-4" aria-hidden /> Start over
          </Button>
        ) : (
          <>
            <Button
              variant="danger"
              disabled={stage === 'busy'}
              onClick={async () => {
                setStage('busy')
                await onRestart()
                setStage('idle')
              }}
            >
              {stage === 'busy' ? 'Clearing' : 'Yes, clear everything'}
            </Button>
            <Button disabled={stage === 'busy'} onClick={() => setStage('idle')}>
              Keep it
            </Button>
            <span className="text-sm text-stop">This cannot be undone.</span>
          </>
        )}
      </div>
    </section>
  )
}

/** What the support agent may do without asking, written as a sentence with the values in it. */
export function SupportLimits({
  toolkit,
  onSaved,
  onError,
}: {
  toolkit: ToolkitInfo
  onSaved: (info: ToolkitInfo) => void
  onError: (message: string) => void
}) {
  const { policy } = toolkit
  const [refund, setRefund] = useState(policy.auto_refund_below)
  const [maxAmount, setMaxAmount] = useState(policy.max_amount ?? '')
  const [domains, setDomains] = useState((policy.allowed_recipient_domains ?? []).join(', '))
  const [saved, setSaved] = useState(false)

  const list = domains
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean)
  // What the form says right now, saved or not. The test below runs against this.
  const draft = {
    ...policy,
    auto_refund_below: refund || '0',
    max_amount: maxAmount === '' ? null : maxAmount,
    allowed_recipient_domains: list.length ? list : null,
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    try {
      const next = await api.setToolkitPolicy(draft)
      onSaved({ ...toolkit, policy: next })
      setSaved(true)
    } catch (err) {
      onError((err as Error).message)
    }
  }

  // A value written inside a sentence: as wide as what it holds, not as the line.
  const slot =
    'mx-1.5 inline-block rounded-lg border border-line bg-wash px-2 py-0.5 text-center font-bold text-brand-deep'

  return (
    <Sheet className="p-6">
      <form onSubmit={save} onChange={() => setSaved(false)}>
        <p className="text-lg leading-loose">
          <label>
            Refunds on its own up to
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={refund}
              onChange={(e) => setRefund(e.target.value)}
              className={`${slot} w-24`}
            />
          </label>
          <span translate="no">{policy.currency}</span>.{' '}
          <label>
            Creates orders and invoices on its own up to
            <input
              type="number"
              min="0"
              step="0.01"
              value={maxAmount}
              placeholder="∞"
              onChange={(e) => setMaxAmount(e.target.value)}
              className={`${slot} w-24`}
            />
          </label>
          <span translate="no">{policy.currency}</span>.{' '}
          <label>
            Sends invoices only to
            <input
              value={domains}
              onChange={(e) => setDomains(e.target.value)}
              placeholder="client.com, partner.org"
              className={`${slot} w-60`}
            />
          </label>
          .
        </p>
        <p className="mt-2 text-xs text-muted">
          0 means every refund waits for a person. An empty amount means no limit; no domain
          means any address. Anything beyond these stops and asks a person.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="submit" variant="primary">
            Save limits
          </Button>
          {saved && <span className="text-sm font-semibold text-mint">Saved</span>}
          <span className="text-xs text-muted">Applies to tasks started from now on.</span>
        </div>
      </form>
      <details className="mt-5 border-t border-line pt-4">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-brand-deep">
          <FlaskConical className="size-4" aria-hidden /> Test these limits against attacks
        </summary>
        <SelfTest policy={draft} onError={onError} />
      </details>
    </Sheet>
  )
}

/** The signed budget of the buying agent: how much of it is used, and the document itself. */
export function BuyingBudget({
  runs,
  mandates,
  catalog,
  onChange,
  onError,
}: {
  runs: Run[]
  mandates: Mandate[]
  catalog: Catalog | null
  onChange: () => void
  onError: (message: string) => void
}) {
  const mandate = mandates.find((m) => !m.revoked)
  const used = mandate ? budgetUsage(runs, mandate.id) : null
  return (
    <div className="space-y-3">
      {mandate && used && (
        <Sheet className="grid gap-4 p-5 sm:grid-cols-2">
          <Meter
            label="Today"
            value={used.today}
            max={Number(mandate.daily_budget)}
            currency={mandate.currency}
          />
          <Meter
            label="In total"
            value={used.total}
            max={Number(mandate.total_budget)}
            currency={mandate.currency}
          />
        </Sheet>
      )}
      <MandatesView mandates={mandates} catalog={catalog} onChange={onChange} onError={onError} />
    </div>
  )
}
