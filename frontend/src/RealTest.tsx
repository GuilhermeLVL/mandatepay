import { ArrowRight, Banknote, Bot, PencilRuler, Send, SlidersHorizontal } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { DisputeBuilder, PurchaseBuilder } from './CaseBuilder'
import type { Navigate } from './route'
import type { AgentKind } from './TaskLauncher'
import type { Catalog, CustomCase, Mandate, SetupStatus } from './types'
import { Button, Drawer, Hint } from './ui'

const AGENTS = {
  buyer: {
    label: 'Buying agent',
    who: 'Shops for your company and pays suppliers through PayPal.',
    ask: 'What should it buy?',
    placeholder: 'Buy a 2 hour GPU burst on CloudHost',
    examples: [
      'Buy 10,000 market data API credits',
      'Buy a 2 hour GPU burst on CloudHost',
      'Rent a starter VPS for one month',
    ],
  },
  merchant: {
    label: 'Support agent',
    who: "Answers a shop's customers and acts on its PayPal account.",
    ask: 'What does the customer write?',
    placeholder: 'My order never arrived, refund PP-D-27803',
    examples: [
      'My order never arrived, refund PP-D-27803',
      'Send a copy of invoice INV2-7QK4-M2PD-9XHT-3LBN to ana@client.com',
      'Create a $40 order for the support plan',
    ],
  },
} as const

interface Props {
  setup: SetupStatus | null
  mandate?: Mandate
  catalog: Catalog | null
  onStart: (kind: AgentKind, task: string, scenario: string | null, custom?: CustomCase) => void
  onGo: Navigate
}

/** Your own request, read by a real model or built field by field, against what is connected. */
export function RealTest({ setup, mandate, catalog, onStart, onGo }: Props) {
  const [building, setBuilding] = useState<AgentKind | null>(null)
  const models = (setup?.models ?? []).filter((m) => m.order !== null && m.configured)
  const sandbox = setup?.payments.mode === 'paypal' && setup.payments.credentials

  return (
    <div className="w-full space-y-6 text-left">
      <ul className="grid gap-3 md:grid-cols-3">
        <Status
          icon={<Bot aria-hidden />}
          ok={models.length > 0}
          title={models.length > 0 ? 'A real model reads your request' : 'No model connected yet'}
          detail={
            models.length > 0 ? (
              <span translate="no">{models.map((m) => m.label).join(', ')}</span>
            ) : (
              'You can still build a case field by field.'
            )
          }
          action={models.length > 0 ? 'Change' : 'How to connect one'}
          onAction={() => onGo('learn', 'models')}
        />
        <Status
          icon={<Banknote aria-hidden />}
          ok={Boolean(sandbox)}
          title={sandbox ? 'Payments go to the PayPal Sandbox' : 'Payments are simulated'}
          detail={
            sandbox
              ? 'Real API calls, test money. Each payment comes back with a PayPal ID.'
              : 'Nothing leaves this server. Connect a sandbox to see real API calls.'
          }
          action={sandbox ? 'See the connection' : 'How to connect it'}
          onAction={() => (sandbox ? onGo('setup') : onGo('learn', 'paypal'))}
        />
        <Status
          icon={<SlidersHorizontal aria-hidden />}
          ok
          title="Your rules decide"
          detail="The same check runs on every request, whoever wrote it."
          action="See the rules"
          onAction={() => onGo('rules')}
        />
      </ul>

      <div className="grid gap-4 lg:grid-cols-2">
        {(['buyer', 'merchant'] as const).map((kind) => (
          <Ask
            key={kind}
            kind={kind}
            ready={models.length > 0 && (kind === 'merchant' || Boolean(mandate))}
            blocked={
              kind === 'buyer' && !mandate
                ? 'This agent has no budget yet. Add one under Rules.'
                : models.length === 0
                  ? 'Connect a model to send free text, or build the case field by field.'
                  : null
            }
            canBuild={kind === 'merchant' || Boolean(mandate)}
            sandbox={Boolean(sandbox)}
            onSend={(task) => onStart(kind, task, null)}
            onBuild={() => setBuilding(kind)}
          />
        ))}
      </div>

      {building && (
        <Drawer label={AGENTS[building].label} onClose={() => setBuilding(null)}>
          <div className="mx-auto max-w-xl text-left">
            <p className="eyebrow">{AGENTS[building].label}</p>
            <h2 className="display mt-2 text-4xl">
              Make <em>your own case.</em>
            </h2>
            <p className="mt-2 text-sm text-muted">
              You choose what the agent asks for. Your rules decide what happens to it.
            </p>
            <div className="mt-4 rounded-2xl bg-sheet p-5">
              {building === 'buyer' ? (
                <PurchaseBuilder
                  catalog={catalog}
                  mandateId={mandate?.id ?? ''}
                  onStart={(text, custom) => {
                    setBuilding(null)
                    onStart('buyer', text, null, custom)
                  }}
                />
              ) : (
                <DisputeBuilder
                  onStart={(text, custom) => {
                    setBuilding(null)
                    onStart('merchant', text, null, custom)
                  }}
                />
              )}
            </div>
          </div>
        </Drawer>
      )}
    </div>
  )
}

function Status({
  icon,
  ok,
  title,
  detail,
  action,
  onAction,
}: {
  icon: ReactNode
  ok: boolean
  title: string
  detail: ReactNode
  action: string
  onAction: () => void
}) {
  return (
    <li className="flex gap-3 rounded-2xl bg-paper p-4">
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-xl text-lg ${ok ? 'bg-mint-soft text-mint' : 'bg-line/70 text-muted'}`}
      >
        {icon}
      </span>
      <div className="min-w-0 text-sm">
        <p className="font-bold text-ink">{title}</p>
        <p className="mt-0.5 text-muted">{detail}</p>
        <button onClick={onAction} className="mt-1.5 font-semibold text-brand-deep hover:text-brand">
          {action}
        </button>
      </div>
    </li>
  )
}

function Ask({
  kind,
  ready,
  blocked,
  canBuild,
  sandbox,
  onSend,
  onBuild,
}: {
  kind: AgentKind
  ready: boolean
  // Why free text cannot be sent right now, if it cannot.
  blocked: string | null
  canBuild: boolean
  sandbox: boolean
  onSend: (task: string) => void
  onBuild: () => void
}) {
  const [task, setTask] = useState('')
  const agent = AGENTS[kind]
  return (
    <section className="flex flex-col rounded-3xl border border-line bg-sheet p-5 sm:p-6">
      <p className="eyebrow">{agent.label}</p>
      <p className="mt-1 text-sm text-muted">{agent.who}</p>
      <form
        className="mt-4 flex flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          if (ready && task.trim()) onSend(task.trim())
        }}
      >
        <label className="flex items-center gap-1.5 text-sm font-bold text-ink">
          {agent.ask}
          <Hint>
            A real model reads this text and decides what to ask PayPal for. It can get it wrong
            or be fooled: that is what the rules are for.
          </Hint>
        </label>
        <textarea
          aria-label={agent.ask}
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder={agent.placeholder}
          rows={3}
          className="mt-2 w-full resize-none rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-ink focus:bg-sheet"
        />
        <p className="mt-3 text-xs font-semibold text-muted">Or start from an example</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {agent.examples.map((example) => (
            <li key={example}>
              <button
                type="button"
                translate="no"
                onClick={() => setTask(example)}
                className="pressable rounded-full bg-paper px-3 py-1 text-left text-xs text-ink hover:bg-brand-soft hover:text-brand-deep"
              >
                {example}
              </button>
            </li>
          ))}
        </ul>
        {blocked && <p className="mt-3 rounded-xl bg-hold-soft px-3 py-2 text-xs text-hold">{blocked}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button type="submit" variant="primary" disabled={!ready || !task.trim()}>
            <Send className="size-4" aria-hidden /> Send to the agent
            <ArrowRight className="size-4" aria-hidden />
          </Button>
          <Button type="button" onClick={onBuild} disabled={!canBuild}>
            <PencilRuler className="size-4" aria-hidden /> Build it field by field
          </Button>
        </div>
        <p className="mt-3 text-xs text-muted">
          {kind === 'buyer'
            ? sandbox
              ? 'If the rules let it through, it is paid with a real PayPal Sandbox payout.'
              : 'If the rules let it through, the payment is simulated.'
            : sandbox
              ? 'Orders are created in the PayPal Sandbox. Disputes and invoices are simulated: the sandbox cannot open a dispute through the API.'
              : 'The PayPal account here is simulated: one open dispute and one draft invoice.'}
        </p>
      </form>
    </section>
  )
}
