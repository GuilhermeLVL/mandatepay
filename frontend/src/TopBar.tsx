import { BookOpen } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLang } from './i18n'
import type { Navigate, View } from './route'
import { Brand, TextLink } from './ui'

const SECTIONS: [View, string][] = [
  ['home', 'Decide'],
  ['activity', 'History'],
  ['rules', 'Rules'],
  ['agents', 'Agents'],
  ['test', 'Test'],
  ['lab', 'Lab'],
]

// The section a screen belongs to: a task being followed is part of testing, the log of history.
const HOME: Partial<Record<View, View>> = { run: 'test', audit: 'activity' }

/** The one bar of the console: the four sections, and which world this server is in. */
export function TopBar({
  view,
  waiting,
  world,
  onGo,
  children,
}: {
  view: View
  // How many requests are waiting for a decision.
  waiting: number
  // Where requests are carried out; null while the server has not said yet.
  world: 'sandbox' | 'simulated' | null
  onGo: Navigate
  // The language and, when it is on, who is signed in.
  children?: ReactNode
}) {
  const current = HOME[view] ?? view
  // The white pill under the section that is on slides to the next one instead of jumping.
  const list = useRef<HTMLUListElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  const lang = useLang()
  useLayoutEffect(() => {
    const bar = list.current
    if (!bar) return
    const measure = () => {
      const on = bar.querySelector<HTMLElement>('[aria-current=page]')
      setPill(on ? { left: on.offsetLeft, width: on.offsetWidth } : null)
    }
    measure()
    // On a phone the bar scrolls sideways: the section that is on is never left out of sight.
    const on = bar.querySelector<HTMLElement>('[aria-current=page]')
    if (on) bar.scrollLeft = Math.max(0, on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2)
    // Labels change width when the font arrives or the count of waiting requests changes.
    const watch = new ResizeObserver(measure)
    watch.observe(bar)
    return () => watch.disconnect()
  }, [current, waiting, lang])
  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3.5 sm:px-8">
      <button
        onClick={() => onGo.out()}
        aria-label="MandatePay, back to the start page"
        title="Back to the start page"
        className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-brand-deep"
      >
        <Brand size="sm" />
        <span translate="no">{'MandatePay'}</span>
      </button>

      <nav
        aria-label="Sections"
        className="order-last flex w-full justify-center lg:order-none lg:mx-auto lg:w-auto"
      >
        <ul ref={list} className="scroll-thin relative flex max-w-full gap-1 overflow-x-auto rounded-full bg-line/70 p-1">
          {pill && (
            <li
              aria-hidden
              className="nav-pill absolute top-1 bottom-1 left-0 rounded-full bg-sheet shadow-lift"
              style={{ transform: `translateX(${pill.left}px)`, width: pill.width }}
            />
          )}
          {SECTIONS.map(([section, name]) => (
            <li key={section}>
              <button
                onClick={() => onGo(section)}
                aria-current={current === section ? 'page' : undefined}
                className="pressable relative flex items-center gap-2 rounded-full px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap 2xl:px-4 text-muted hover:text-ink aria-[current=page]:text-ink"
              >
                {name}
                {section === 'home' && waiting > 0 && (
                  <span
                    translate="no"
                    key={waiting}
                    className="pop rounded-full bg-gold px-1.5 text-xs font-bold text-ink"
                  >
                    {waiting}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm text-muted lg:ml-0 2xl:gap-x-4">
        <span className="flex items-center gap-1.5">
          <span
            className={`size-2 rounded-full ${world === 'sandbox' ? 'bg-mint' : 'bg-muted/60'}`}
            aria-hidden
          />
          {world === null
            ? 'Checking the connection'
            : world === 'sandbox'
              ? 'PayPal Sandbox: test money'
              : 'Simulated: no real money'}
        </span>
        <TextLink onClick={() => onGo('setup')} aria-current={view === 'setup' ? 'page' : undefined}>
          {world === 'sandbox' ? 'Connection' : 'Connect PayPal'}
        </TextLink>
        <TextLink onClick={() => onGo('learn')} aria-current={view === 'learn' ? 'page' : undefined}>
          <BookOpen className="size-4" aria-hidden /> Guide
        </TextLink>
        {children}
      </div>
    </header>
  )
}
