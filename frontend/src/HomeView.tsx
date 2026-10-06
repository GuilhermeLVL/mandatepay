import { ArrowRight, Hand, SlidersHorizontal } from 'lucide-react'
import { money } from './lib'
import { Stepper } from './Stepper'
import { TaskLauncher, type AgentKind } from './TaskLauncher'
import type { Catalog, CustomCase, Mandate, Run, ToolkitInfo } from './types'
import { Button, Sheet } from './ui'

interface Props {
  runs: Run[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onStart: (kind: AgentKind, task: string, scenario: string | null, custom?: CustomCase) => void
  onReview: () => void
  onRules: () => void
}

/** The starting point: the rules in force in one glance, then one thing to do, pick a task. */
export function HomeView({ runs, mandates, catalog, toolkit, onStart, onReview, onRules }: Props) {
  const pending = runs.filter((r) => r.status === 'awaiting_approval')
  const mandate = mandates.find((m) => !m.revoked)
  const policy = toolkit?.policy

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-8">
      <Stepper current={2} onStep={{ 1: onRules }} />

      {pending.length > 0 && (
        <Sheet className="enter flex flex-wrap items-center justify-between gap-4 border-gold-deep bg-hold-soft px-5 py-4">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <Hand className="size-5 text-hold" aria-hidden />
            {pending.length === 1
              ? 'An agent stopped and is waiting for your decision.'
              : `${pending.length} agents stopped and are waiting for your decision.`}
          </p>
          <Button variant="approve" className="px-6" onClick={onReview}>
            Review now <ArrowRight className="size-4" aria-hidden />
          </Button>
        </Sheet>
      )}

      <header>
        <h1 className="text-3xl font-extrabold tracking-tight text-brand-deep">
          What do you want to test?
        </h1>
        <p className="mt-2 max-w-[70ch] text-muted">
          Pick a task. You will watch the agent ask, your rules answer, and the result arrive. When
          the agent stops, the decision is yours.
        </p>
      </header>

      <Sheet className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
        <SlidersHorizontal className="size-5 shrink-0 text-brand-deep" aria-hidden />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold text-ink">The rules in force now</p>
          <ul className="mt-1 space-y-0.5 text-muted">
            <li>
              {mandate
                ? `Buying agent: pays on its own up to ${money(mandate.auto_approve_below, mandate.currency)}. Above that, it asks you.`
                : 'Buying agent: no budget yet, so it cannot pay.'}
            </li>
            {policy && (
              <li>
                {`Support agent: refunds on its own up to ${money(policy.auto_refund_below, policy.currency)}. Invoices go only to ${policy.allowed_recipient_domains?.join(', ') ?? 'anyone'}.`}
              </li>
            )}
          </ul>
        </div>
        <Button onClick={onRules}>Change rules</Button>
      </Sheet>

      <TaskLauncher
        mandate={mandate}
        catalog={catalog}
        toolkit={toolkit}
        startHere={runs.length === 0}
        onStart={onStart}
      />
    </div>
  )
}
