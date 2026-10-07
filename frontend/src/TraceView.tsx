import { span } from './analysis'
import { clock, money } from './lib'
import { steps, summary, type Level } from './trace'
import type { AuditEvent, Run } from './types'

const DOT: Record<Level, string> = {
  info: 'bg-muted/50',
  wait: 'bg-gold',
  ok: 'bg-mint',
  stop: 'bg-stop',
  error: 'bg-stop ring-2 ring-stop/30',
}

/** What happened to a request, step by step, with the time each part took and what it cost. */
export function Trace({ run, events }: { run: Run; events: AuditEvent[] }) {
  const list = steps(run, events)
  const sum = summary(run, list)
  if (list.length === 0) return <p className="text-sm text-muted">Nothing is on record for this request yet.</p>
  const figures: [string, string][] = [
    ['Start to end', span(sum.total)],
    ['Waiting for a person', sum.waited ? span(sum.waited) : '–'],
    ['Steps', String(list.length)],
  ]
  if (sum.cost != null) figures.push(['Cost, as the agent reports it', money(sum.cost, sum.currency)])
  if (sum.tokens != null) figures.push(['Tokens', sum.tokens.toLocaleString()])

  return (
    <div>
      <dl className="flex flex-wrap gap-x-8 gap-y-3">
        {figures.map(([label, value]) => (
          <div key={label}>
            <dd translate="no" className="text-lg font-bold text-ink tabular-nums">
              {value}
            </dd>
            <dt className="text-xs text-muted">{label}</dt>
          </div>
        ))}
        {sum.model && (
          <div>
            <dd translate="no" className="text-lg font-bold text-ink">
              {sum.model}
            </dd>
            <dt className="text-xs text-muted">Model</dt>
          </div>
        )}
      </dl>
      {sum.failed && (
        <p role="status" className="mt-3 rounded-xl bg-stop-soft px-3 py-2 text-sm font-semibold text-stop">
          Something failed along the way. The steps in red say where.
        </p>
      )}
      <ol className="mt-4">
        {list.map((s, i) => (
          <li key={s.seq} className="relative flex gap-3 pb-4 last:pb-0">
            {i < list.length - 1 && <span className="absolute top-3 bottom-0 left-[5px] w-px bg-line" aria-hidden />}
            <span className={`relative mt-1.5 size-[11px] shrink-0 rounded-full ${DOT[s.level]}`} aria-hidden />
            <div className="min-w-0 flex-1 text-sm">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className={`font-semibold ${s.level === 'error' || s.level === 'stop' ? 'text-stop' : 'text-ink'}`}>
                  {s.label}
                </span>
                <span translate="no" className="text-xs text-muted tabular-nums">
                  {clock(s.at)}
                  {i > 0 && ` · +${span(Math.max(s.sincePrevious, 0))}`}
                </span>
              </p>
              {s.facts.length > 0 && (
                <dl className="mt-0.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0.5 text-xs">
                  {s.facts.map(([label, value, word]) => (
                    <div key={label} className="contents">
                      <dt className="text-muted">{label}</dt>
                      <dd translate={word ? undefined : 'no'} className="break-words text-ink">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
