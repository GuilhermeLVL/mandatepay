import { ArrowLeft, ArrowRight, CircleCheck, Hand, LoaderCircle, OctagonX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from './api'
import { EXPECT, EXPECT_LABEL, narrate, type Tone } from './lib'
import { RunDetail } from './RunDetail'
import { Stepper } from './Stepper'
import type { AgentKind } from './TaskLauncher'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type { AuditEvent, Catalog, Insights, Mandate, Run, ToolkitInfo } from './types'
import { Button, Pill, Sheet } from './ui'

interface Props {
  run: Run | undefined
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onStart: (kind: AgentKind, task: string, scenario: string | null) => void
  onHome: () => void
  onRules: () => void
  onError: (message: string) => void
}

const BANNER: Record<Tone, { box: string; icon: typeof Hand }> = {
  neutral: { box: 'border-line bg-sheet text-ink', icon: LoaderCircle },
  hold: { box: 'border-gold-deep bg-hold-soft text-ink', icon: Hand },
  ok: { box: 'border-mint/50 bg-mint-soft text-ink', icon: CircleCheck },
  stop: { box: 'border-stop/50 bg-stop-soft text-ink', icon: OctagonX },
}

/** One task from start to finish on its own page: progress, your decision if needed, the result. */
export function RunFocus({
  run,
  events,
  mandates,
  catalog,
  toolkit,
  onStart,
  onHome,
  onRules,
  onError,
}: Props) {
  const [insights, setInsights] = useState<Insights | null>(null)
  const waiting = run?.status === 'awaiting_approval'

  useEffect(() => {
    if (!waiting) return
    let current = true
    api.insights().then(
      (next) => current && setInsights(next),
      () => {},
    )
    return () => {
      current = false
    }
  }, [waiting])

  if (!run) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 py-8">
        <Stepper current={3} onStep={{ 1: onRules, 2: onHome }} />
        <Sheet className="p-10 text-center text-muted">Handing the task to the agent.</Sheet>
      </div>
    )
  }

  const finished = !['running', 'resuming', 'awaiting_approval'].includes(run.status)
  const story = narrate(run)
  const banner = BANNER[story.tone]
  const Icon = banner.icon

  // What to try after this one: the next ready-made task, across both agents.
  const all = [
    ...(catalog?.scenarios ?? []).map((s) => ({ ...s, kind: 'buyer' as AgentKind })),
    ...(toolkit?.scenarios ?? []).map((s) => ({ ...s, kind: 'merchant' as AgentKind })),
  ]
  const next = all[all.findIndex((s) => s.id === run.scenario) + 1]

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-8">
      <Stepper
        current={finished ? 4 : 3}
        finished={finished}
        onStep={{ 1: onRules, 2: onHome }}
      />

      <div
        key={run.status}
        role="status"
        className={`enter flex items-center gap-3 rounded-2xl border px-5 py-4 ${banner.box}`}
      >
        <Icon
          className={`size-6 shrink-0 ${story.tone === 'neutral' ? 'animate-spin text-brand' : ''}`}
          aria-hidden
        />
        <p className="text-lg font-semibold">{story.text}</p>
      </div>

      {run.kind === 'toolkit' ? (
        <ToolkitRunDetail
          run={run}
          events={events}
          risk={toolkit?.risk ?? {}}
          standsOut={insights?.pending[run.id]?.notes}
          onError={onError}
        />
      ) : (
        <RunDetail
          run={run}
          events={events}
          mandate={mandates.find((m) => m.id === run.mandate_id)}
          merchants={catalog?.merchants ?? []}
          onError={onError}
        />
      )}

      {finished && (
        <Sheet className="enter flex flex-wrap items-center gap-4 p-5">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-muted">
              {next ? 'Next test' : 'You have seen every ready-made task'}
            </p>
            {next && (
              <p className="mt-1 flex flex-wrap items-center gap-2 font-semibold text-ink">
                {next.label}
                <Pill tone={EXPECT_LABEL[EXPECT[next.id] ?? 'asks'].tone}>
                  {EXPECT_LABEL[EXPECT[next.id] ?? 'asks'].label}
                </Pill>
              </p>
            )}
          </div>
          <Button onClick={onHome}>
            <ArrowLeft className="size-4" aria-hidden /> Back to the tasks
          </Button>
          {next && (
            <Button variant="primary" onClick={() => onStart(next.kind, next.task, next.id)}>
              Run it <ArrowRight className="size-4" aria-hidden />
            </Button>
          )}
        </Sheet>
      )}
    </div>
  )
}
