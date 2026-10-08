import { Banknote, Bot, Minus, ShieldCheck, UserRound } from 'lucide-react'
import { pipeline, toolkitPipeline, type Station, type StationState } from '@/core/lib'
import type { AuditEvent, Run } from '@/core/types'
import { tr } from '@/i18n'
import { cx } from '@/ui'

const ICON = { agent: Bot, firewall: ShieldCheck, human: UserRound, payment: Banknote }

const LOOK: Record<StationState, string> = {
  idle: 'border-line bg-sheet text-line',
  active: 'border-brand bg-sheet text-brand',
  done: 'border-brand-deep bg-brand-deep text-white',
  hold: 'border-gold-deep bg-gold text-ink',
  stop: 'border-stop bg-stop text-white',
  skipped: 'border-dashed border-line bg-sheet text-muted',
}

// The line into a station takes the colour of what happened there.
const LINE: Partial<Record<StationState, string>> = {
  active: 'bg-brand',
  done: 'bg-brand-deep',
  skipped: 'bg-brand-deep',
  hold: 'bg-gold-deep',
  stop: 'bg-stop',
}

/** Four stops drawn in a row, each in the colour of what happened there. */
export function Stations({ stations }: { stations: Station[] }) {
  return (
    <ol className="grid grid-cols-4">
      {stations.map((s, i) => {
        const Icon = s.state === 'skipped' ? Minus : ICON[s.key]
        const next = stations[i + 1]
        return (
          <li key={s.key} className="relative flex flex-col items-center px-1 text-center">
            {/* From the centre of this station to the centre of the next. */}
            {next && (
              <span aria-hidden className="absolute top-5 left-1/2 h-0.5 w-full bg-line">
                <span
                  className={cx(
                    'block h-full origin-left transition-transform duration-(--duration-slow) ease-(--ease-out)',
                    next.state === 'idle' ? 'scale-x-0' : LINE[next.state],
                  )}
                />
              </span>
            )}
            <span
              className={cx(
                'relative z-10 grid size-10 place-items-center rounded-full border-2 transition-colors duration-(--duration-base)',
                LOOK[s.state],
              )}
            >
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="mt-2 text-sm font-semibold">{tr(s.label)}</span>
            <span
              className={cx(
                'text-xs',
                s.state === 'stop' ? 'font-semibold text-stop' : s.state === 'hold' ? 'font-semibold text-hold' : 'text-muted',
              )}
            >
              {tr(s.note)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/**
 * The four stops between the agent's idea and anything reaching PayPal: the agent, the rules,
 * you, PayPal. A request from an agent of the owner's has no such path here: this server only
 * answers it.
 */
export function Progress({ run, events }: { run: Run; events: AuditEvent[] }) {
  if (run.kind === 'request') return null
  const stations: Station[] =
    run.kind === 'toolkit'
      ? toolkitPipeline(
          run,
          events.some((e) => e.type === 'tool_call_reviewed' && e.payload.approved),
        )
      : pipeline(run)
  return <Stations stations={stations} />
}
