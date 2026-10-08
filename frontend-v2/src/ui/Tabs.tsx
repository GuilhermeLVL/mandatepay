import { Tabs as Base } from '@base-ui/react/tabs'
import type { ReactNode } from 'react'
import { cx } from './cx'

export interface TabItem<T extends string> {
  id: T
  label: string
  /** How many things are under it. */
  count?: number
  /** The count is something waiting for the person, not just a total. */
  alert?: boolean
}

/**
 * The views of a page. Arrow keys move between them; the view under the tabs is the panel.
 * The mark under the chosen one does not slide: a tab is switched too often to watch it move.
 */
export function Tabs<T extends string>({
  label,
  value,
  items,
  onChange,
  children,
  className,
}: {
  label: string
  value: T
  items: TabItem<T>[]
  onChange: (next: T) => void
  /** What the chosen view shows. */
  children: ReactNode
  className?: string
}) {
  return (
    <Base.Root value={value} onValueChange={(next) => onChange(next as T)} className={className}>
      <Base.List
        aria-label={label}
        className="scroll-thin flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line"
      >
        {items.map((item) => (
          <Base.Tab
            key={item.id}
            value={item.id}
            className="target -mb-px inline-flex shrink-0 items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-sm font-semibold whitespace-nowrap text-muted hover:text-ink data-active:border-brand-deep data-active:text-brand-deep"
          >
            {item.label}
            {item.count != null && (
              <span
                className={cx(
                  'tabular rounded-full px-1.5 text-xs',
                  item.alert ? 'bg-gold text-ink' : 'bg-line/70 text-muted',
                )}
              >
                {item.count}
              </span>
            )}
          </Base.Tab>
        ))}
      </Base.List>
      <Base.Panel value={value} className="pt-6 outline-none" tabIndex={-1}>
        {children}
      </Base.Panel>
    </Base.Root>
  )
}

/** A filter over a list: one of a few choices, shown as pills. Not tabs, so not said as tabs. */
export function Filter<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string
  value: T
  options: { id: T; label: string; count?: number }[]
  onChange: (next: T) => void
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cx('flex flex-wrap gap-1.5', className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className="target pressable inline-flex items-center gap-1.5 rounded-full border border-line bg-sheet px-3 py-1 text-sm font-semibold text-muted hover:text-ink aria-pressed:border-brand-deep aria-pressed:bg-brand-soft aria-pressed:text-brand-deep"
        >
          {o.label}
          {o.count != null && <span className="tabular text-xs font-normal">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}
