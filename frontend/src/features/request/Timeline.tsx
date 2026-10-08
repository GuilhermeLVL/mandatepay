import { span } from '@/core/analysis'
import { clock, toolLabel } from '@/core/lib'
import { steps, summary, type Level } from '@/core/trace'
import type { AuditEvent, Run } from '@/core/types'
import { numberLocale, t, tr } from '@/i18n'
import { Money, Note } from '@/ui'

// The log names a PayPal action by its tool; a person reads what the tool does.
const ACTION = 'Kind of action'

const DOT: Record<Level, string> = {
  info: 'bg-muted/50',
  wait: 'bg-gold-deep',
  ok: 'bg-mint',
  stop: 'bg-stop',
  error: 'bg-stop ring-2 ring-stop/30',
}

/** What happened to a request, step by step, with the time each part took and what it cost. */
export function Timeline({ run, events }: { run: Run; events: AuditEvent[] }) {
  const list = steps(run, events)
  const sum = summary(run, list)
  if (list.length === 0) return <p className="text-sm text-muted">{t('timeline.empty')}</p>

  return (
    <div className="flex flex-col gap-4">
      <dl className="flex flex-wrap gap-x-8 gap-y-3">
        <Figure label={t('timeline.total')}>{span(sum.total)}</Figure>
        <Figure label={t('timeline.waited')}>{sum.waited ? span(sum.waited) : '–'}</Figure>
        {sum.cost != null && (
          <Figure label={t('timeline.cost')}>
            <Money amount={sum.cost} currency={sum.currency} />
          </Figure>
        )}
        {sum.tokens != null && <Figure label={t('timeline.tokens')}>{sum.tokens.toLocaleString(numberLocale())}</Figure>}
        {sum.model && <Figure label={t('timeline.model')}>{sum.model}</Figure>}
      </dl>
      {sum.failed && <Note tone="stop">{t('timeline.failed')}</Note>}
      <ol>
        {list.map((s, i) => (
          <li key={s.seq} className="relative flex gap-3 pb-4 last:pb-0">
            {i < list.length - 1 && <span className="absolute top-3 bottom-0 left-1.25 w-px bg-line" aria-hidden />}
            <span className={`relative mt-1.5 size-2.75 shrink-0 rounded-full ${DOT[s.level]}`} aria-hidden />
            <div className="min-w-0 flex-1 text-sm">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className={s.level === 'error' || s.level === 'stop' ? 'font-semibold text-stop' : 'font-semibold'}>
                  {tr(s.label)}
                </span>
                <span translate="no" className="tabular text-xs text-muted">
                  {clock(s.at)}
                  {i > 0 && ` · +${span(Math.max(s.sincePrevious, 0))}`}
                </span>
              </p>
              {s.facts.length > 0 && (
                <dl className="mt-0.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0.5 text-xs">
                  {s.facts.map(([label, value, word]) => (
                    <div key={label} className="contents">
                      <dt className="text-muted">{tr(label)}</dt>
                      <dd translate={word || label === ACTION ? undefined : 'no'} className="break-words">
                        {word ? tr(value) : label === ACTION ? tr(toolLabel(value)) : value}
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

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-muted">{label}</dt>
      <dd translate="no" className="tabular text-lg font-bold">
        {children}
      </dd>
    </div>
  )
}
