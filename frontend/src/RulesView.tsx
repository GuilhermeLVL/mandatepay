import { useState, type FormEvent } from 'react'
import { api } from './api'
import { MandatesView } from './MandatesView'
import { SelfTest } from './SelfTest'
import type { Catalog, Mandate, ToolkitInfo } from './types'
import { Button, Sheet } from './ui'

interface Props {
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onChange: () => void
  onToolkitChange: (info: ToolkitInfo) => void
  onError: (message: string) => void
}

/** Everything an agent is allowed to do without asking, for both agents. */
export function RulesView({
  mandates,
  catalog,
  toolkit,
  onChange,
  onToolkitChange,
  onError,
}: Props) {
  return (
    <div className="mx-auto max-w-6xl space-y-10 py-8">
      <section>
        <h1 className="text-3xl font-extrabold tracking-tight text-brand-deep">Rules</h1>
        <p className="mt-2 max-w-[70ch] text-muted">
          What each agent may do on its own. Anything outside these waits for a person, and some
          things never run at all.
        </p>
      </section>

      <section>
        <h2 className="text-xl font-bold text-ink">Support agent</h2>
        <p className="mt-1 mb-4 max-w-[70ch] text-sm text-muted">
          Applies to every PayPal Agent Toolkit call the agent makes on the shop's account.
        </p>
        {toolkit ? (
          <GuardRules toolkit={toolkit} onSaved={onToolkitChange} onError={onError} />
        ) : (
          <Sheet className="p-5 text-sm text-muted">Loading the current rules.</Sheet>
        )}
      </section>

      <section>
        <h2 className="text-xl font-bold text-ink">Buying agent</h2>
        <p className="mt-1 mb-4 max-w-[70ch] text-sm text-muted">
          A mandate is a signed budget. The agent can only pay inside one.
        </p>
        <MandatesView mandates={mandates} catalog={catalog} onChange={onChange} onError={onError} />
      </section>
    </div>
  )
}

function GuardRules({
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

  const input = 'mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink'

  return (
    <Sheet className="p-6">
      <form onSubmit={save} onChange={() => setSaved(false)} className="grid gap-5 sm:grid-cols-3">
        <label className="text-sm text-muted">
          Refund without asking up to ({policy.currency})
          <input
            type="number"
            min="0"
            step="0.01"
            required
            value={refund}
            onChange={(e) => setRefund(e.target.value)}
            className={input}
          />
          <span className="mt-1 block text-xs">0 means every refund waits for a person.</span>
        </label>
        <label className="text-sm text-muted">
          Largest order or invoice without asking ({policy.currency})
          <input
            type="number"
            min="0"
            step="0.01"
            value={maxAmount}
            onChange={(e) => setMaxAmount(e.target.value)}
            className={input}
          />
          <span className="mt-1 block text-xs">Leave empty for no amount limit.</span>
        </label>
        <label className="text-sm text-muted">
          Email domains invoices may go to
          <input
            value={domains}
            onChange={(e) => setDomains(e.target.value)}
            placeholder="client.com, partner.org"
            className={input}
          />
          <span className="mt-1 block text-xs">Anything else is blocked. Empty allows any.</span>
        </label>
        <div className="flex items-center gap-3 sm:col-span-3">
          <Button type="submit" variant="primary">
            Save rules
          </Button>
          {saved && <span className="text-sm font-semibold text-mint">Saved</span>}
          <span className="text-xs text-muted">Applies to tasks started from now on.</span>
        </div>
      </form>
      <SelfTest policy={draft} onError={onError} />
    </Sheet>
  )
}
