import {
  BookOpen,
  FlaskConical,
  History,
  Inbox,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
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

const KEY = 'mandatepay.sidebar'

function savedNarrow(): boolean {
  try {
    return localStorage.getItem(KEY) === 'narrow'
  } catch {
    return false
  }
}

/** The sections of the console: down the side on a wide screen, along the bottom on a phone. */
export function Sidebar({
  view,
  waiting,
  onGo,
}: {
  view: View
  // How many requests are waiting for a decision.
  waiting: number
  onGo: Navigate
}) {
  // Narrow keeps the icons and gives the width back to the work. Only on a wide screen.
  const [narrow, setNarrow] = useState(savedNarrow)
  const current = HOME[view] ?? view

  function toggle() {
    const next = !narrow
    setNarrow(next)
    try {
      localStorage.setItem(KEY, next ? 'narrow' : 'wide')
    } catch {
      // Not remembered; the choice lasts for this visit.
    }
  }

  // Text that goes away when the bar is narrow; on a phone the labels always show.
  const label = narrow ? 'lg:hidden' : ''

  return (
    <nav
      aria-label="Sections"
      className={`side z-20 flex shrink-0 border-line bg-sheet max-lg:order-last max-lg:border-t lg:flex-col lg:border-r ${narrow ? 'lg:w-[4.5rem]' : 'lg:w-56'}`}
    >
      <button
        onClick={() => onGo.out()}
        aria-label="MandatePay, back to the start page"
        title="Back to the start page"
        className={`hidden items-center gap-2.5 pt-5 pb-6 text-xl font-extrabold tracking-tight text-brand-deep lg:flex ${narrow ? 'justify-center' : 'px-5'}`}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-linear-to-br from-brand to-brand-deep text-white">
          <ShieldCheck className="size-[18px]" aria-hidden />
        </span>
        <span translate="no" className={label}>
          Mandate
          <span translate="no" className="text-brand">
            Pay
          </span>
        </span>
      </button>
      <ul className="flex flex-1 justify-around gap-1 px-2 py-1.5 lg:flex-col lg:justify-start lg:px-3 lg:py-0">
        {SECTIONS.map(([section, name, Icon]) => (
          <li key={section}>
            <button
              onClick={() => onGo(section)}
              aria-current={current === section ? 'page' : undefined}
              aria-label={name}
              title={narrow ? name : undefined}
              className={`pressable relative flex w-full flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[0.7rem] font-semibold text-muted hover:bg-paper hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-deep lg:flex-row lg:gap-3 lg:py-2.5 lg:text-sm ${narrow ? 'lg:justify-center lg:px-0' : 'lg:px-3'}`}
            >
              <span className="relative">
                <Icon className="size-5 lg:size-[18px]" aria-hidden />
                {section === 'home' && waiting > 0 && (
                  <span
                    translate="no"
                    key={waiting}
                    className={`pop absolute -top-1.5 -right-2 rounded-full bg-gold px-1 text-[0.65rem] leading-4 font-bold text-ink ${narrow ? '' : 'lg:hidden'}`}
                  >
                    {waiting}
                  </span>
                )}
              </span>
              <span className={label}>{name}</span>
              {section === 'home' && waiting > 0 && !narrow && (
                <span
                  translate="no"
                  key={waiting}
                  className="pop ml-auto hidden rounded-full bg-gold px-2 text-xs leading-5 font-bold text-ink lg:inline"
                >
                  {waiting}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className={`hidden flex-col gap-3 py-4 lg:flex ${narrow ? 'items-center px-0' : 'px-5'}`}>
        <button
          onClick={toggle}
          aria-expanded={!narrow}
          aria-label={narrow ? 'Expand the menu' : 'Collapse the menu'}
          title={narrow ? 'Expand the menu' : 'Collapse the menu'}
          className={`pressable flex items-center gap-3 rounded-xl py-2 text-sm font-semibold text-muted hover:bg-paper hover:text-ink ${narrow ? 'size-10 justify-center' : '-mx-2 px-2'}`}
        >
          {narrow ? (
            <PanelLeftOpen className="size-[18px]" aria-hidden />
          ) : (
            <PanelLeftClose className="size-[18px]" aria-hidden />
          )}
          <span className={label}>Collapse the menu</span>
        </button>
      </div>
    </nav>
  )
}
