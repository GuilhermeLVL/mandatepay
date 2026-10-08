import { ArrowLeft, ShieldCheck } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from './cx'

const WIDTH = { narrow: 'max-w-3xl', wide: 'max-w-5xl', full: 'max-w-7xl' }

/** The column a screen lives in. Narrow for one thing to read, wide for a list. */
export function Page({
  width = 'wide',
  className,
  children,
}: {
  width?: keyof typeof WIDTH
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cx('mx-auto flex w-full flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8', WIDTH[width], className)}>
      {children}
    </div>
  )
}

/** The title of the page, a line about it, and what can be done from here. */
export function PageHeader({
  title,
  lead,
  back,
  children,
}: {
  title: ReactNode
  lead?: ReactNode
  /** Where this page was opened from, when it is one thing out of a list. */
  back?: { label: string } & ComponentProps<'a'>
  /** The page's actions, on the right. */
  children?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-3">
      {back && (
        <a
          {...back}
          className="target inline-flex items-center gap-1.5 self-start rounded-sm text-sm font-semibold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {back.label}
        </a>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-title font-extrabold tracking-tight text-balance">{title}</h1>
          {lead && <p className="mt-1 max-w-prose text-muted">{lead}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  )
}

/** The white surface a subject sits on. One level: a card never holds another card. */
export function Card({ className, children, ...props }: ComponentProps<'section'>) {
  return (
    <section {...props} className={cx('rounded-lg bg-sheet shadow-card', className)}>
      {children}
    </section>
  )
}

/** A part of a card or a page, with its name. Parts are set apart by a line, not by boxes. */
export function Section({
  title,
  lead,
  action,
  className,
  children,
}: {
  title: ReactNode
  lead?: ReactNode
  action?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={cx('flex flex-col gap-4', className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">{title}</h2>
          {lead && <p className="mt-0.5 max-w-prose text-sm text-muted">{lead}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

/** A name and its value, one under the other in a list of facts. */
export function Facts({ className, children }: { className?: string; children: ReactNode }) {
  return <dl className={cx('grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2', className)}>{children}</dl>
}

export function Fact({ label, children, wide }: { label: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cx('min-w-0', wide && 'sm:col-span-2')}>
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  )
}

/** The mark, drawn once. */
export function Brand({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <span
      className={cx(
        'grid shrink-0 place-items-center rounded-sm bg-linear-to-br from-brand to-brand-deep text-white',
        size === 'sm' ? 'size-6' : 'size-8',
      )}
    >
      <ShieldCheck className={size === 'sm' ? 'size-3.5' : 'size-4.5'} aria-hidden />
    </span>
  )
}
