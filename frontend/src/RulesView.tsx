import { ArrowRight, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from './api'
import { budgetUsage } from './lib'
import { MandatesView } from './MandatesView'
import { RoutingEditor } from './RoutingEditor'
import { SelfTest } from './SelfTest'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Meter, Segmented, Sheet } from './ui'

interface Props {
  runs: Run[]
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  // Only where anyone may approve anyway: starting over wipes the demonstration.
  canRestart: boolean
  onChange: () => void
  onToolkitChange: (info: ToolkitInfo) => void
  onRestart: () => Promise<void>
  onTasks: () => void
  onError: (message: string) => void
}

type Tab = 'support' | 'people' | 'buying' | 'restart'

/** Everything an agent is allowed to do without asking, for both agents. */
export function RulesView({
  runs,
  events,
  mandates,
  catalog,
  toolkit,
  canRestart,
  onChange,
  onToolkitChange,
  onRestart,
  onTasks,
  onError,
}: Props) {
  const mandate = mandates.find((m) => !m.revoked)
  const used = mandate ? budgetUsage(runs, mandate.id) : null
  // One subject on screen at a time.
  const [tab, setTab] = useState<Tab>('support')
  return (
    <div className="mx-auto max-w-5xl space-y-6 py-7">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
        <p className="eyebrow">
          <SlidersHorizontal className="size-3.5" aria-hidden /> Rules
        </p>
        <h1 className="title mt-1.5 text-[clamp(1.6rem,2.6vw,2.1rem)]">
          What an agent may do <em>alone.</em>
        </h1>
        </div>
        <Button variant="primary" onClick={onTasks}>
          Go test them <ArrowRight className="size-4" aria-hidden />
        </Button>
      </section>

      <Segmented
        label="Rules"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'support', label: 'Support agent' },
          { id: 'people', label: 'Who decides' },
          { id: 'buying', label: 'Buying agent' },
          ...(canRestart ? [{ id: 'restart' as const, label: 'Start over' }] : []),
        ]}
      />

      {tab === 'support' && (
      <section className="enter">
        <p className="mb-4 max-w-[70ch] text-sm text-muted">
          Applies to every PayPal Agent Toolkit call the agent makes on the shop's account.
        </p>
        {toolkit ? (
          <GuardRules toolkit={toolkit} onSaved={onToolkitChange} onError={onError} />
        ) : (
          <Sheet className="p-5 text-sm text-muted">Loading the current rules.</Sheet>
        )}
      </section>
      )}

      {tab === 'people' && (
      <section className="enter">
        <p className="mb-4 max-w-[70ch] text-sm text-muted">
          Send requests to the right people, ask for more than one approval, and make exceptions
          for the customers you trust. These apply to the support agent.
        </p>
        <RoutingEditor events={events} onError={onError} />
      </section>
      )}

      {tab === 'buying' && (
      <section className="enter">
        <p className="mb-4 max-w-[70ch] text-sm text-muted">
          The agent that buys can only pay inside a budget you signed.
        </p>
        {mandate && used && (
          <Sheet className="mb-4 grid gap-4 p-5 sm:grid-cols-2">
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
      </section>
      )}

      {tab === 'restart' && canRestart && <Restart onRestart={onRestart} />}
    </div>
  )
}

/** Wipes the demonstration, behind a second click. */
function Restart({ onRestart }: { onRestart: () => Promise<void> }) {
  const [stage, setStage] = useState<'idle' | 'confirm' | 'busy'>('idle')
  return (
    <section className="rounded-2xl border border-dashed border-line p-5">
      <h2 className="font-bold text-ink">Start the demonstration over</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-muted">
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
