import { ArrowRight, Headset, RotateCcw, ShoppingCart } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from './api'
import { ChangesList } from './ChangesList'
import { budgetUsage } from './lib'
import { MandatesView } from './MandatesView'
import type { AgentId } from './conditions'
import { RoutingEditor, type RulesPart } from './RoutingEditor'
import { SelfTest } from './SelfTest'
import { Simulate } from './Simulate'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Meter, PageHeader, Sheet, Tabs } from './ui'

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
  // The view on screen, from the address: one of the views, or an agent whose rules to show.
  part: string | null
  onPart: (part: string | null) => void
  // Go test, the agent in focus first when there is one.
  onTasks: (agent: AgentId | null) => void
  onError: (message: string) => void
}

const VIEWS: RulesPart[] = ['rules', 'people', 'templates', 'simulate', 'changes']

/** Everything an agent is allowed to do without asking: one list of rules, then the limits. */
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
  part,
  onPart,
  onTasks,
  onError,
}: Props) {
  const mandate = mandates.find((m) => !m.revoked)
  const used = mandate ? budgetUsage(runs, mandate.id) : null
  // The view and the agent in focus come from the address, so the browser's back button, a
  // reload and a link from another page all land on the same place.
  const agent: AgentId | null = part === 'support' || part === 'buyer' ? part : null
  const tab: RulesPart = (VIEWS as readonly string[]).includes(part ?? '') ? (part as RulesPart) : 'rules'
  // Asking for the view already on screen changes nothing, so an agent in focus stays in focus.
  const setTab = (next: RulesPart) => {
    if (next !== tab) onPart(next === 'rules' ? null : next)
  }
  // With a rule open in the editor, the limits step aside.
  const [editing, setEditing] = useState(false)
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-7">
      <PageHeader
        title="Rules"
        lead="What an agent may do alone. Anything beyond that stops and asks you."
      >
        <Button variant="primary" onClick={() => onTasks(agent)}>
          Go test them <ArrowRight className="size-4" aria-hidden />
        </Button>
      </PageHeader>

      <Tabs
        label="Rules"
        value={tab}
        onChange={setTab}
        options={[
          { id: 'rules', label: 'Rules' },
          { id: 'people', label: 'Lists and people' },
          { id: 'templates', label: 'Templates' },
          { id: 'simulate', label: 'Try a request' },
          { id: 'changes', label: 'Changes' },
        ]}
      />

      <RoutingEditor
        events={events}
        part={tab}
        onPart={setTab}
        agent={agent}
        onAgent={(next) => onPart(next)}
        onEditing={setEditing}
        onError={onError}
      />

      {tab === 'simulate' && <Simulate mandates={mandates} catalog={catalog} onError={onError} />}
      {tab === 'changes' && <ChangesList events={events} />}

      {tab === 'rules' && !editing && (
        <section className="enter space-y-3">
          <div>
            <h2 className="font-bold text-ink">Limits</h2>
            <p className="mt-1 max-w-prose text-sm text-muted">
              What applies when no rule with conditions matches.
            </p>
          </div>
          {agent === 'buyer' ? null : toolkit ? (
            <GuardRules toolkit={toolkit} onSaved={onToolkitChange} onError={onError} />
          ) : (
            <Sheet className="p-5 text-sm text-muted">Loading the current rules.</Sheet>
          )}
          {agent !== 'support' && (
            <>
          <h3 className="flex items-center gap-2 px-1 pt-3 text-sm font-bold text-muted">
            <ShoppingCart className="size-4" aria-hidden /> Buying agent
          </h3>
          <p className="max-w-prose px-1 text-sm text-muted">
            The agent that buys can only pay inside a budget you signed.
          </p>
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
            </>
          )}
        </section>
      )}

      {/* Clearing everything is not a view of the rules: it sits apart, at the end. */}
      {tab === 'rules' && !editing && canRestart && <Restart onRestart={onRestart} />}
    </div>
  )
}

/** Wipes the demonstration, behind a second click. */
function Restart({ onRestart }: { onRestart: () => Promise<void> }) {
  const [stage, setStage] = useState<'idle' | 'confirm' | 'busy'>('idle')
  return (
    <section className="mt-12 border-t border-line pt-6">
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

  // A value written inside a sentence: as wide as what it holds, not as the line.
  const slot =
    'mx-1.5 inline-block rounded-lg border border-line bg-wash px-2 py-0.5 text-center font-bold text-brand-deep'

  return (
    <Sheet className="p-6">
      <h3 className="flex items-center gap-2 text-sm font-bold text-muted">
        <Headset className="size-4" aria-hidden /> Support agent
      </h3>
      <form onSubmit={save} onChange={() => setSaved(false)} className="mt-3">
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
