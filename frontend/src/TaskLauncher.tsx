import { Headset, Play, ShoppingCart } from 'lucide-react'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { DisputeBuilder, PurchaseBuilder } from './CaseBuilder'
import { EXPECT, EXPECT_LABEL } from './lib'
import type { Catalog, CustomCase, Mandate, ToolkitInfo } from './types'
import { Button, Pill, Sheet } from './ui'

export type AgentKind = 'buyer' | 'merchant'

const AGENTS = {
  buyer: {
    label: 'Buying agent',
    icon: ShoppingCart,
    who: 'Shops for your company and pays suppliers through PayPal.',
    own: 'Your own task for the buying agent',
    placeholder: 'Buy a 2 hour GPU burst on CloudHost',
  },
  merchant: {
    label: 'Support agent',
    icon: Headset,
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

/** The two demo agents side by side, each with ready-made tasks that say what to expect. */
export function TaskLauncher({ mandate, catalog, toolkit, startHere, onStart }: Props) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <AgentColumn
        kind="buyer"
        scenarios={catalog?.scenarios ?? []}
        unavailable={mandate ? null : 'This agent has no budget yet. Add one under Rules.'}
        recommended={startHere ? 'auto_approve' : null}
        onStart={onStart}
      >
        <PurchaseBuilder
          catalog={catalog}
          mandateId={mandate?.id ?? ''}
          onStart={(task, custom) => onStart('buyer', task, null, custom)}
        />
      </AgentColumn>
      <AgentColumn
        kind="merchant"
        scenarios={toolkit?.scenarios ?? []}
        unavailable={null}
        recommended={null}
        onStart={onStart}
      >
        <DisputeBuilder onStart={(task, custom) => onStart('merchant', task, null, custom)} />
      </AgentColumn>
    </div>
  )
}

function AgentColumn({
  kind,
  scenarios,
  unavailable,
  recommended,
  onStart,
  children,
}: {
  kind: AgentKind
  // The form for building a case by hand.
  children: ReactNode
  scenarios: { id: string; label: string; task: string }[]
  unavailable: string | null
  recommended: string | null
  onStart: Props['onStart']
}) {
  const [task, setTask] = useState('')
  const agent = AGENTS[kind]
  const Icon = agent.icon

  return (
    <Sheet className="flex flex-col p-5">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <h3 className="font-bold text-ink">{agent.label}</h3>
          <p className="text-sm text-muted">{agent.who}</p>
        </div>
      </div>

      {unavailable ? (
        <p className="mt-4 rounded-xl bg-paper p-4 text-sm text-muted">{unavailable}</p>
      ) : (
        <>
          <ul className="mt-4 space-y-2">
            {scenarios.map((s, i) => {
              const expect = EXPECT_LABEL[EXPECT[s.id] ?? 'asks']
              const first = s.id === recommended
              return (
                <li key={s.id} className="enter" style={{ '--i': i } as CSSProperties}>
                  <button
                    onClick={() => onStart(kind, s.task, s.id)}
                    className={`pressable group flex w-full items-center gap-3 rounded-xl border bg-sheet p-3 text-left hover:border-brand hover:bg-brand-soft/40 ${first ? 'start-here border-brand' : 'border-line'}`}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white">
                      <Play className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      {first && (
                        <span className="block text-xs font-bold tracking-wide text-brand uppercase">
                          Start here
                        </span>
                      )}
                      <span className="block font-semibold text-ink">{s.label}</span>
                    </span>
                    <Pill tone={expect.tone}>{expect.label}</Pill>
                  </button>
                </li>
              )
            })}
          </ul>

          <details className="mt-auto pt-4">
            <summary className="cursor-pointer text-sm font-semibold text-brand-deep">
              Build my own case
            </summary>
            <p className="mt-2 text-xs text-muted">
              You choose what the agent asks for. Your rules decide what happens to it.
            </p>
            {children}
          </details>

          <details className="pt-3">
            <summary className="cursor-pointer text-sm font-semibold text-brand-deep">
              Let a real model decide
            </summary>
            <form
              className="mt-3 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (task.trim()) onStart(kind, task.trim(), null)
                setTask('')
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
        </>
      )}
    </Sheet>
  )
}
