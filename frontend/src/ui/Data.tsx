import type { ComponentProps, ReactNode } from 'react'
import { money, when } from '@/core/lib'
import { numberLocale } from '@/i18n'
import { cx } from './cx'

/** An amount in its currency, digits aligned. Never rounded into another amount (see `money`). */
export function Money({
  amount,
  currency,
  wrap = false,
  className,
}: {
  amount: string | number
  currency?: string
  /** For the one big figure of a page: a very long amount breaks rather than leave the screen. */
  wrap?: boolean
  className?: string
}) {
  return (
    <span translate="no" className={cx('tabular', wrap ? 'wrap-anywhere' : 'whitespace-nowrap', className)}>
      {money(amount, currency)}
    </span>
  )
}

/** A moment: the time for today, the day as well for anything older; the full date on hover. */
export function Time({ iso, className }: { iso: string; className?: string }) {
  const full = new Date(iso).toLocaleString(numberLocale(), { dateStyle: 'full', timeStyle: 'medium' })
  return (
    <time dateTime={iso} title={full} className={cx('tabular whitespace-nowrap', className)}>
      {when(iso)}
    </time>
  )
}

/** A table that scrolls sideways inside its own box, so the page never does. */
export function Table({ className, children, label }: { className?: string; children: ReactNode; label: string }) {
  return (
    <div className={cx('scroll-thin overflow-x-auto', className)} role="region" aria-label={label} tabIndex={0}>
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  )
}

export function Th({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      scope="col"
      {...props}
      className={cx('border-b border-line px-3 py-2 text-xs font-semibold whitespace-nowrap text-muted', className)}
    />
  )
}

export function Td({ className, ...props }: ComponentProps<'td'>) {
  return <td {...props} className={cx('border-b border-line px-3 py-2.5 align-top', className)} />
}

/** Progress toward a limit. The fill is a transform so it moves without touching layout. */
export function Meter({ label, value, max, children }: { label: string; value: number; max: number; children?: ReactNode }) {
  const ratio = max > 0 ? Math.min(value / max, 1) : 0
  const color = ratio >= 1 ? 'bg-stop' : ratio >= 0.8 ? 'bg-gold-deep' : 'bg-brand'
  return (
    <div>
      <div className="flex justify-between gap-3 text-xs">
        <span className="text-muted">{label}</span>
        <span className="tabular min-w-0 text-right font-semibold wrap-anywhere">{children}</span>
      </div>
      {/* Read as a share of the limit: the amounts themselves are in the line above. */}
      <div
        className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(ratio * 100)}
      >
        <div
          className={cx('h-full origin-left transition-transform duration-(--duration-slow) ease-(--ease-out)', color)}
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>
    </div>
  )
}
