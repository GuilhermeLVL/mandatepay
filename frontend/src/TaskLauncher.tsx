import {
  ClipboardList,
  Headset,
  MailWarning,
  PencilRuler,
  ReceiptText,
  Server,
  ShieldAlert,
  ShoppingCart,
  Store,
  type LucideIcon,
} from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { DisputeBuilder, PurchaseBuilder } from './CaseBuilder'
import { EXPECT, EXPECT_LABEL } from './lib'
import type { Catalog, CustomCase, Mandate, ToolkitInfo } from './types'
import { Button, Drawer, Glyph, Pill } from './ui'

export type AgentKind = 'buyer' | 'merchant'

// One mark per ready-made task, so the grid reads at a glance.
const ICON: Record<string, LucideIcon> = {
  auto_approve: ShoppingCart,
  needs_approval: Server,
  unknown_merchant: Store,
  prompt_injection: ShieldAlert,
  routine: ClipboardList,
  dispute_injection: Headset,
  invoice_redirect: MailWarning,
  order: ReceiptText,
}

const AGENTS = {
  buyer: {
    label: 'Buying agent',
    who: 'Shops for your company and pays suppliers through PayPal.',
    own: 'Your own task for the buying agent',
    placeholder: 'Buy a 2 hour GPU burst on CloudHost',
  },
  merchant: {
    label: 'Support agent',
    who: "Answers a shop's customers and acts on its PayPal account.",
    own: 'Your own customer message',
    placeholder: 'My order never arrived, refund PP-D-27803',
  },
} as const

interface Props {
  mandate?: Mandate
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  // Marks the task a first-time visitor should try first.
  startHere: boolean
  onStart: (kind: AgentKind, task: string, scenario: string | null, custom?: CustomCase) => void
}

/** The ready-made tasks as tiles, by agent, and a way to make your own. */
export function TaskLauncher({ mandate, catalog, toolkit, startHere, onStart }: Props) {
  const [own, setOwn] = useState<AgentKind | null>(null)
  const groups = [
    { kind: 'buyer' as const, scenarios: mandate ? (catalog?.scenarios ?? []) : [] },
    { kind: 'merchant' as const, scenarios: toolkit?.scenarios ?? [] },
  ]

  return (
    <div className="w-full space-y-10">
      {groups.map(({ kind, scenarios }) => (
        <section key={kind}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="text-left">
              <p className="eyebrow">{AGENTS[kind].label}</p>
              <p className="mt-1 text-sm text-muted">{AGENTS[kind].who}</p>
            </div>
            <button
              onClick={() => setOwn(kind)}
              className="flex items-center gap-1.5 text-sm font-semibold text-brand-deep hover:text-brand"
            >
              <PencilRuler className="size-4" aria-hidden /> Make my own
            </button>
          </div>
          {kind === 'buyer' && !mandate ? (
            <p className="mt-4 rounded-2xl bg-paper p-5 text-left text-sm text-muted">
              This agent has no budget yet. Add one under Rules.
            </p>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {scenarios.map((s, i) => {
                const outcome = EXPECT[s.id] ?? 'asks'
                const expect = EXPECT_LABEL[outcome]
                const Icon = ICON[s.id] ?? ClipboardList
                const first = startHere && s.id === 'auto_approve'
                return (
                  <li key={s.id} className="enter" style={{ '--i': i } as CSSProperties}>
                    <button
                      onClick={() => onStart(kind, s.task, s.id)}
                      className={`pressable group flex h-full w-full flex-col items-start rounded-3xl border-[1.5px] bg-paper p-5 text-left hover:-translate-y-1 hover:border-brand hover:bg-sheet hover:shadow-[0_18px_40px_-24px_rgb(0_48_135/0.5)] ${first ? 'start-here border-brand' : 'border-transparent'}`}
                    >
                      <Glyph tone={outcome === 'blocks' ? 'stop' : 'brand'}>
                        <Icon aria-hidden />
                      </Glyph>
                      {first && (
                        <span className="mt-3 text-xs font-bold tracking-wide text-brand uppercase">
                          Start here
                        </span>
                      )}
                      <span className={`${first ? 'mt-1' : 'mt-4'} flex-1 font-bold text-ink`}>
                        {s.label}
                      </span>
                      <span className="mt-4">
                        <Pill tone={expect.tone}>{expect.label}</Pill>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ))}

      {own && (
        <Drawer label={AGENTS[own].label} onClose={() => setOwn(null)}>
          <OwnCase
            kind={own}
            mandate={mandate}
            catalog={catalog}
            onStart={(...args) => {
              setOwn(null)
              onStart(...args)
            }}
          />
        </Drawer>
      )}
    </div>
  )
}

/** Build a case field by field, or hand free text to a real model. */
function OwnCase({
  kind,
  mandate,
  catalog,
  onStart,
}: {
  kind: AgentKind
  mandate?: Mandate
  catalog: Catalog | null
  onStart: Props['onStart']
}) {
  const [task, setTask] = useState('')
  const agent = AGENTS[kind]
  return (
    <div className="mx-auto max-w-xl text-left">
      <p className="eyebrow">{agent.label}</p>
      <h2 className="display mt-2 text-4xl">
        Make <em>your own case.</em>
      </h2>
      <p className="mt-2 text-sm text-muted">
        You choose what the agent asks for. Your rules decide what happens to it.
      </p>
      <div className="mt-4 rounded-2xl bg-sheet p-5">
        {kind === 'buyer' ? (
          <PurchaseBuilder
            catalog={catalog}
            mandateId={mandate?.id ?? ''}
            onStart={(text, custom) => onStart('buyer', text, null, custom)}
          />
        ) : (
          <DisputeBuilder onStart={(text, custom) => onStart('merchant', text, null, custom)} />
        )}
      </div>

      <details className="mt-4 rounded-2xl bg-sheet p-5">
        <summary className="cursor-pointer text-sm font-semibold text-brand-deep">
          Let a real model decide
        </summary>
        <form
          className="mt-3 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (task.trim()) onStart(kind, task.trim(), null)
          }}
        >
          <input
            aria-label={agent.own}
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder={agent.placeholder}
            className="min-w-0 flex-1 rounded-full border border-line bg-sheet px-4 py-2 text-sm"
          />
          <Button type="submit" variant="primary" disabled={!task.trim()}>
            Send to agent
          </Button>
        </form>
        <p className="mt-2 text-xs text-muted">
          A real model reads what you type, so the answer takes a few seconds.
        </p>
      </details>
    </div>
  )
}
