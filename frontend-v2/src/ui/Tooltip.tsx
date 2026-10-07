import { Popover } from '@base-ui/react/popover'
import { Tooltip as Base } from '@base-ui/react/tooltip'
import { Info } from 'lucide-react'
import type { ReactElement, ReactNode } from 'react'
import { t } from '@/i18n'

const BUBBLE =
  'pop z-50 max-w-64 rounded-sm bg-ink px-2.5 py-1.5 text-xs font-medium text-white shadow-overlay'

/** Waits before the first tooltip; the ones next to it then open at once. */
export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <Base.Provider delay={500} timeout={400}>
      {children}
    </Base.Provider>
  )
}

/** The name of a control that is only an icon, for a pointer resting on it or the keyboard. */
export function Tooltip({ text, children }: { text: string; children: ReactElement }) {
  return (
    <Base.Root>
      <Base.Trigger render={children} />
      <Base.Portal>
        <Base.Positioner sideOffset={6} className="z-50">
          <Base.Popup className={BUBBLE}>{text}</Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  )
}

/**
 * A short explanation behind an information mark. It opens on a press, not on hover, so it
 * works under a finger and can be read for as long as it takes.
 */
export function Hint({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={label ?? t('common.whatIsThis')}
        className="target inline-grid size-5 place-items-center rounded-full align-middle text-muted hover:text-brand-deep"
      >
        <Info className="size-4" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} className="z-50">
          <Popover.Popup className="pop z-50 max-w-72 rounded-md bg-ink px-3 py-2 text-sm text-white shadow-overlay">
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
