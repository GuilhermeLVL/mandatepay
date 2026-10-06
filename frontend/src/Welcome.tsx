import { ArrowRight, Hand, ListChecks, Play, Settings2, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from './ui'

const KEY = 'mandatepay.welcomed'

/** True until the visitor has closed the welcome once on this device. */
export function firstVisit(): boolean {
  try {
    return localStorage.getItem(KEY) === null
  } catch {
    return false
  }
}

const STEPS = [
  {
    icon: SlidersHorizontal,
    title: 'Rules say what an agent may do alone',
    text: 'They are already set to sensible defaults. You can change them at any time.',
  },
  {
    icon: Play,
    title: 'You give an agent a task',
    text: 'Eight are ready, each labelled with what should happen. You can also write your own.',
  },
  {
    icon: Hand,
    title: 'When it stops, you decide',
    text: 'The request arrives with the facts and what earlier decisions say about it.',
  },
  {
    icon: ListChecks,
    title: 'Every result leaves proof',
    text: 'A signed record of who decided what, and a log that reveals any later edit.',
  },
] as const

/** First-visit guide: the path in four lines, then the choice between demo data and your own. */
export function Welcome({
  simulated,
  onExplore,
  onSetup,
}: {
  // Whether this server is running on simulated payments.
  simulated: boolean
  onExplore: () => void
  onSetup: () => void
}) {
  const box = useRef<HTMLDivElement>(null)

  function close(next: () => void) {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      // Not remembered; the guide shows again next visit.
    }
    next()
  }

  useEffect(() => {
    box.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(onExplore)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="fixed inset-0 z-20 grid place-items-center overflow-y-auto bg-ink/50 p-4">
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        tabIndex={-1}
        className="enter-slip w-full max-w-2xl rounded-3xl bg-sheet p-6 shadow-2xl outline-none sm:p-8"
      >
        <h2 id="welcome-title" className="text-2xl font-extrabold tracking-tight text-brand-deep">
          How this works, in four steps
        </h2>
        <p className="mt-2 text-muted">
          An AI agent asks to do something with money. Fixed rules answer. Anything outside them
          waits for a person.
        </p>

        <ol className="mt-5 space-y-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
                <step.icon className="size-4" aria-hidden />
              </span>
              <div>
                <p className="font-semibold text-ink">
                  {i + 1}. {step.title}
                </p>
                <p className="text-sm text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-5 rounded-xl bg-paper px-4 py-3 text-sm text-muted">
          {simulated
            ? 'This server is running on simulated payments: nothing real moves, and no account or key is needed.'
            : 'This server is connected to a PayPal Sandbox: payments are real sandbox payments with test money.'}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <Button onClick={() => close(onSetup)}>
            <Settings2 className="size-4" aria-hidden /> Connect my own accounts
          </Button>
          <Button variant="approve" className="px-6 py-2.5" onClick={() => close(onExplore)}>
            Start with the ready-made tasks <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  )
}
