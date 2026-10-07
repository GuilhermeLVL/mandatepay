import {
  BookOpen,
  FlaskConical,
  History,
  Inbox,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { Navigate, View } from './route'

const SECTIONS: [View, string, LucideIcon][] = [
  ['home', 'Inbox', Inbox],
  ['test', 'Test', FlaskConical],
  ['activity', 'Activity', History],
  ['rules', 'Rules', SlidersHorizontal],
  ['setup', 'Setup', Settings],
  ['learn', 'Guide', BookOpen],
]

// The section a screen belongs to: a task being followed is part of testing, the log of activity.
const HOME: Partial<Record<View, View>> = { run: 'test', intro: 'test', audit: 'activity' }

/** The sections of the console: down the side on a wide screen, along the bottom on a phone. */
export function Sidebar({
  view,
  waiting,
  onGo,
  children,
}: {
  view: View
  // How many requests are waiting for a decision.
  waiting: number
  onGo: Navigate
  // What sits at the foot of the side bar: language and sign-in.
  children: ReactNode
}) {
  const current = HOME[view] ?? view
  return (
    <nav
      aria-label="Sections"
      className="z-20 flex shrink-0 border-line bg-sheet max-lg:order-last max-lg:border-t lg:w-56 lg:flex-col lg:border-r"
    >
      <button
        onClick={() => onGo.out()}
        aria-label="MandatePay, back to the start page"
        title="Back to the start page"
        className="hidden items-center gap-2.5 px-5 pt-5 pb-6 text-xl font-extrabold tracking-tight text-brand-deep lg:flex"
      >
        <span className="grid size-7 place-items-center rounded-lg bg-linear-to-br from-brand to-brand-deep text-white">
          <ShieldCheck className="size-4" aria-hidden />
        </span>
        <span translate="no">
          Mandate
          <span translate="no" className="text-brand">
            Pay
          </span>
        </span>
      </button>
      <ul className="flex flex-1 justify-around gap-1 px-2 py-1.5 lg:flex-col lg:justify-start lg:px-3 lg:py-0">
        {SECTIONS.map(([section, label, Icon]) => (
          <li key={section}>
            <button
              onClick={() => onGo(section)}
              aria-current={current === section ? 'page' : undefined}
              className="pressable flex w-full flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[0.7rem] font-semibold text-muted hover:bg-paper hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-deep lg:flex-row lg:gap-3 lg:px-3 lg:py-2.5 lg:text-sm"
            >
              <span className="relative">
                <Icon className="size-5 lg:size-[18px]" aria-hidden />
                {section === 'home' && waiting > 0 && (
                  <span
                    translate="no"
                    className="absolute -top-1.5 -right-2 rounded-full bg-gold px-1 text-[0.65rem] leading-4 font-bold text-ink lg:hidden"
                  >
                    {waiting}
                  </span>
                )}
              </span>
              {label}
              {section === 'home' && waiting > 0 && (
                <span
                  translate="no"
                  className="ml-auto hidden rounded-full bg-gold px-2 text-xs leading-5 font-bold text-ink lg:inline"
                >
                  {waiting}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className="hidden flex-col gap-3 px-5 py-5 lg:flex">{children}</div>
    </nav>
  )
}
