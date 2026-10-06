import { ArrowRight, CircleCheck, Hand } from 'lucide-react'
import { budgetUsage, money } from './lib'
import { RunRow } from './RunsView'
import { TaskLauncher, type AgentKind } from './TaskLauncher'
import type { Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Meter, Sheet } from './ui'

interface Props {
  runs: Run[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onStart: (kind: AgentKind, task: string, scenario: string | null) => void
  onReview: () => void
  onOpenRun: (run: Run) => void
  onSeeActivity: () => void
}

/** Where an operator lands: what needs them, how the budget stands, and a way to try it. */
export function HomeView({
  runs,
  mandates,
  catalog,
  toolkit,
  onStart,
  onReview,
  onOpenRun,
  onSeeActivity,
}: Props) {
  const pending = runs.filter((r) => r.status === 'awaiting_approval')
  const mandate = mandates.find((m) => !m.revoked)
  const used = mandate ? budgetUsage(runs, mandate.id) : null
  const blocked = runs.filter((r) => r.status === 'denied').length

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-brand-deep">
        Your agents, your rules
      </h1>

      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
        {pending.length > 0 ? (
          <Sheet className="flex flex-col justify-between gap-5 border-gold-deep bg-hold-soft p-6">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-hold">
                <Hand className="size-4" aria-hidden /> Waiting for your decision
              </p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink">
                {pending.length === 1
                  ? '1 action is on hold'
                  : `${pending.length} actions are on hold`}
              </p>
              <p className="mt-1 text-sm text-ink">
                The agents that asked are frozen until you approve or reject.
              </p>
            </div>
            <Button variant="approve" className="w-fit px-6 py-2.5" onClick={onReview}>
              Review now <ArrowRight className="size-4" aria-hidden />
            </Button>
          </Sheet>
        ) : (
          <Sheet className="flex flex-col justify-center p-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-mint">
              <CircleCheck className="size-4" aria-hidden /> Nothing is waiting for you
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink">
              Agents are working inside your rules
            </p>
            <p className="mt-1 text-sm text-muted">
              {blocked > 0
                ? `${blocked} action${blocked === 1 ? ' was' : 's were'} blocked without needing you.`
                : 'Anything outside them will stop here and ask.'}
            </p>
          </Sheet>
        )}

        <Sheet className="p-6">
          <p className="text-sm font-semibold text-muted">Buying agent budget</p>
          {mandate && used ? (
            <div className="mt-3 space-y-3">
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
              <p className="text-xs text-muted">
                Pays without asking up to {money(mandate.auto_approve_below, mandate.currency)}.
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">No budget yet. Add one under Rules.</p>
          )}
        </Sheet>
      </div>

      <Sheet className="p-6">
        <h2 className="text-lg font-bold text-ink">Give an agent something to do</h2>
        <div className="mt-4">
          <TaskLauncher mandate={mandate} catalog={catalog} toolkit={toolkit} onStart={onStart} />
        </div>
      </Sheet>

      {runs.length > 0 && (
        <Sheet className="overflow-hidden">
          <div className="flex items-center justify-between px-6 pt-5 pb-3">
            <h2 className="text-lg font-bold text-ink">Latest activity</h2>
            <button
              onClick={onSeeActivity}
              className="text-sm font-semibold text-brand hover:text-brand-deep"
            >
              See all
            </button>
          </div>
          <ul className="divide-y divide-line border-t border-line">
            {runs.slice(0, 5).map((run) => (
              <li key={run.id}>
                <RunRow run={run} onClick={() => onOpenRun(run)} />
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  )
}
