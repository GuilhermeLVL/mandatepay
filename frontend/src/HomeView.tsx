import { ArrowRight, Hand } from 'lucide-react'
import { money } from './lib'
import { TaskLauncher, type AgentKind } from './TaskLauncher'
import type { Catalog, CustomCase, Mandate, Run, ToolkitInfo } from './types'
import { Button } from './ui'

interface Props {
  runs: Run[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onStart: (kind: AgentKind, task: string, scenario: string | null, custom?: CustomCase) => void
  onReview: () => void
  onRules: () => void
}

/** Step one of the guide: one question, and the tasks that answer it. */
export function HomeView({ runs, mandates, catalog, toolkit, onStart, onReview, onRules }: Props) {
  const pending = runs.filter((r) => r.status === 'awaiting_approval')
  const mandate = mandates.find((m) => !m.revoked)
  const policy = toolkit?.policy

  return (
    <section className="screen mx-auto flex max-w-6xl flex-col items-center px-5 pt-12 pb-20 text-center">
      {pending.length > 0 && (
        <div className="enter mb-10 flex flex-wrap items-center justify-center gap-4 rounded-full bg-hold-soft py-2 pr-2 pl-5">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <Hand className="size-5 text-hold" aria-hidden />
            {pending.length === 1
              ? 'An agent stopped and is waiting for your decision.'
              : `${pending.length} agents stopped and are waiting for your decision.`}
          </p>
          <Button variant="approve" onClick={onReview}>
            Review now <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
      )}

      <h1 className="display max-w-[16ch] text-[clamp(2.6rem,6vw,4.75rem)]">
        What do you want to <em>see happen?</em>
      </h1>
      <p className="mt-4 max-w-[46ch] text-lg text-muted">
        Pick a request and follow its path to the end.
      </p>

      <div className="mt-12 w-full">
        <TaskLauncher
          mandate={mandate}
          catalog={catalog}
          toolkit={toolkit}
          startHere={runs.length === 0}
          onStart={onStart}
        />
      </div>

      <p className="mt-12 max-w-[80ch] text-sm text-muted">
        {mandate
          ? `Buying agent: pays on its own up to ${money(mandate.auto_approve_below, mandate.currency)}. Above that, it asks you.`
          : 'Buying agent: no budget yet, so it cannot pay.'}{' '}
        {policy &&
          `Support agent: refunds on its own up to ${money(policy.auto_refund_below, policy.currency)}. Invoices go only to ${policy.allowed_recipient_domains?.join(', ') ?? 'anyone'}.`}{' '}
        <button onClick={onRules} className="font-semibold text-brand-deep hover:text-brand">
          Change rules
        </button>
      </p>
    </section>
  )
}
