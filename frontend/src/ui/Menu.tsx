import { Menu as Base } from '@base-ui/react/menu'
import { Check } from 'lucide-react'
import type { MouseEvent, ReactElement, ReactNode } from 'react'
import { cx } from './cx'

const ITEM =
  'target flex cursor-default items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm outline-none select-none data-highlighted:bg-brand-soft data-highlighted:text-brand-deep data-disabled:opacity-50'

/** A list of things to do or places to go, behind one button. */
export function Menu({
  trigger,
  children,
  align = 'end',
}: {
  /** The button that opens it. */
  trigger: ReactElement
  children: ReactNode
  align?: 'start' | 'end'
}) {
  return (
    <Base.Root>
      <Base.Trigger render={trigger} />
      <Base.Portal>
        <Base.Positioner align={align} sideOffset={6} className="z-50">
          <Base.Popup className="pop min-w-52 rounded-md border border-line bg-sheet p-1 shadow-overlay outline-none">
            {children}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  )
}

export function MenuItem({
  icon,
  children,
  onSelect,
  href,
  danger,
}: {
  icon?: ReactNode
  children: ReactNode
  onSelect?: (event: MouseEvent) => void
  /** Somewhere to go: the item is then a real link, which can be opened in another tab. */
  href?: string
  danger?: boolean
}) {
  const body = (
    <>
      {icon && <span className="grid size-4 shrink-0 place-items-center text-muted">{icon}</span>}
      <span className="min-w-0 flex-1">{children}</span>
    </>
  )
  const look = cx(ITEM, danger && 'text-stop')
  return href ? (
    <Base.LinkItem href={href} onClick={onSelect} className={look}>
      {body}
    </Base.LinkItem>
  ) : (
    <Base.Item onClick={onSelect} className={look}>
      {body}
    </Base.Item>
  )
}

/** One choice out of a few, kept inside a menu: the language, for one. */
export function MenuChoice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { id: T; label: string }[]
  onChange: (next: T) => void
}) {
  return (
    <Base.Group>
      <Base.GroupLabel className="px-2.5 pt-2 pb-1 text-xs font-semibold text-muted">{label}</Base.GroupLabel>
      <Base.RadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
        {options.map((o) => (
          <Base.RadioItem key={o.id} value={o.id} className={ITEM}>
            <span className="grid size-4 shrink-0 place-items-center">
              <Base.RadioItemIndicator>
                <Check className="size-4 text-brand-deep" aria-hidden />
              </Base.RadioItemIndicator>
            </span>
            {o.label}
          </Base.RadioItem>
        ))}
      </Base.RadioGroup>
    </Base.Group>
  )
}

export function MenuSeparator() {
  return <Base.Separator className="my-1 h-px bg-line" />
}
