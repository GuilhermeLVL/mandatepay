import { Ban, Check, CircleDashed, Hand } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Tone } from '@/core/lib'
import { cx } from './cx'

const LOOK: Record<Tone, string> = {
  neutral: 'bg-line/60 text-ink',
  ok: 'bg-mint-soft text-mint',
  hold: 'bg-hold-soft text-hold',
  stop: 'bg-stop-soft text-stop',
}

// A shape as well as a colour, so the state reads without telling green from red.
const MARK: Record<Tone, typeof Check> = { neutral: CircleDashed, ok: Check, hold: Hand, stop: Ban }

/** How something stands, in one or two words. */
export function Status({ tone, children, mark = true }: { tone: Tone; children: ReactNode; mark?: boolean }) {
  const Mark = MARK[tone]
  return (
    <span
      className={cx(
        'inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        LOOK[tone],
      )}
    >
      {mark && <Mark className="size-3 shrink-0" strokeWidth={2.5} aria-hidden />}
      <span className="truncate">{children}</span>
    </span>
  )
}

const NOTE: Record<Tone, string> = {
  neutral: 'border-line bg-wash text-ink',
  ok: 'border-mint/25 bg-mint-soft text-ink',
  hold: 'border-hold/25 bg-hold-soft text-ink',
  stop: 'border-stop/25 bg-stop-soft text-ink',
}

/** A fact that stands out on a page: a warning, a confirmation, something to know first. */
export function Note({
  tone = 'neutral',
  title,
  children,
  action,
  live,
}: {
  tone?: Tone
  title?: ReactNode
  children?: ReactNode
  action?: ReactNode
  /** Said aloud when it appears: for the answer to something the person just did. */
  live?: boolean
}) {
  const Mark = MARK[tone]
  return (
    <div
      role={live ? 'status' : undefined}
      className={cx('flex items-start gap-3 rounded-md border px-4 py-3 text-sm', NOTE[tone])}
    >
      <Mark
        className={cx('mt-0.5 size-4 shrink-0', tone === 'ok' && 'text-mint', tone === 'hold' && 'text-hold', tone === 'stop' && 'text-stop')}
        strokeWidth={2.5}
        aria-hidden
      />
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={cx(Boolean(title) && 'mt-0.5', 'text-ink/80')}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
