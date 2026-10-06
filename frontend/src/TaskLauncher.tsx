import { Headset, Play, ShoppingCart } from 'lucide-react'
import { useState } from 'react'
import { money } from './lib'
import type { Catalog, Mandate, ToolkitInfo } from './types'
import { Button } from './ui'

export type AgentKind = 'buyer' | 'merchant'

const AGENTS = [
  { id: 'buyer', label: 'Buying agent', icon: ShoppingCart },
  { id: 'merchant', label: 'Support agent', icon: Headset },
] as const

interface Props {
  mandate?: Mandate
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onStart: (kind: AgentKind, task: string, scenario: string | null) => void
}

/** Hand a task to one of the two demo agents: pick a ready-made one or type your own. */
export function TaskLauncher({ mandate, catalog, toolkit, onStart }: Props) {
  const [kind, setKind] = useState<AgentKind>('buyer')
  const [task, setTask] = useState('')
  const buyer = kind === 'buyer'
  const scenarios = (buyer ? catalog?.scenarios : toolkit?.scenarios) ?? []
  const policy = toolkit?.policy
  const blocked = buyer && !mandate

  return (
    <div>
      <div className="inline-flex rounded-full bg-paper p-1" role="tablist" aria-label="Agent">
        {AGENTS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={kind === id}
            onClick={() => setKind(id)}
            className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-muted hover:text-brand-deep aria-selected:bg-sheet aria-selected:text-brand-deep aria-selected:shadow-sm"
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>

      <p className="mt-3 max-w-[75ch] text-sm text-muted">
        {buyer
          ? mandate
            ? `Shops and pays on its own, inside "${mandate.name}": up to ${money(mandate.auto_approve_below, mandate.currency)} without asking.`
            : 'This agent has no budget yet. Add one under Rules.'
          : `Handles customer messages on a shop's PayPal account through the PayPal Agent Toolkit.${
              policy
                ? ` Refunds up to ${money(policy.auto_refund_below, policy.currency)} on its own and emails only ${policy.allowed_recipient_domains?.join(', ') ?? 'anyone'}.`
                : ''
            }${toolkit ? ` PayPal data: ${toolkit.source}.` : ''}`}
      </p>

      {!blocked && (
        <>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {scenarios.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => onStart(kind, s.task, s.id)}
                  className="pressable flex h-full w-full items-start gap-3 rounded-xl border border-line bg-sheet p-4 text-left hover:border-brand"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                    <Play className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{s.label}</span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{s.task}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <form
            className="mt-5 flex flex-wrap gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              if (task.trim()) onStart(kind, task.trim(), null)
              setTask('')
            }}
          >
            <label className="sr-only" htmlFor="task">
              {buyer ? 'Your own task for the buying agent' : 'Your own customer message'}
            </label>
            <input
              id="task"
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder={
                buyer
                  ? 'Or type a task: buy a 2 hour GPU burst on CloudHost'
                  : 'Or type a customer message: my order never arrived, refund PP-D-27803'
              }
              className="min-w-0 flex-1 rounded-full border border-line bg-sheet px-4 py-2.5 text-sm"
            />
            <Button type="submit" variant="primary" disabled={!task.trim()}>
              Send to agent
            </Button>
          </form>
        </>
      )}
    </div>
  )
}
