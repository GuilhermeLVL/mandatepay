import { ArrowRight, BookOpen, FlaskConical, Hand, LayoutGrid } from 'lucide-react'
import { useState } from 'react'
import { money } from './lib'
import { RealTest } from './RealTest'
import type { Navigate } from './route'
import { TaskLauncher, type AgentKind } from './TaskLauncher'
import type { Catalog, CustomCase, Mandate, Run, SetupStatus, ToolkitInfo } from './types'
import { Button, Segmented } from './ui'

type Mode = 'examples' | 'real'
const KEY = 'mandatepay.mode'

function savedMode(): Mode {
  try {
    return localStorage.getItem(KEY) === 'real' ? 'real' : 'examples'
  } catch {
    return 'examples'
  }
}

interface Props {
  runs: Run[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  setup: SetupStatus | null
  onStart: (kind: AgentKind, task: string, scenario: string | null, custom?: CustomCase) => void
  onReview: () => void
  onGo: Navigate
}

/** Step one of the guide: one question, and two ways to answer it. */
export function HomeView({
  runs,
  mandates,
  catalog,
  toolkit,
  setup,
  onStart,
  onReview,
  onGo,
}: Props) {
  const [mode, setMode] = useState<Mode>(savedMode)
  const pending = runs.filter((r) => r.status === 'awaiting_approval')
  const mandate = mandates.find((m) => !m.revoked)
  const policy = toolkit?.policy
  const sandbox = setup?.payments.mode === 'paypal' && setup.payments.credentials

  function choose(next: Mode) {
    setMode(next)
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Not remembered; the choice lasts for this visit.
    }
  }

  return (
    <section className="screen mx-auto flex max-w-6xl flex-col items-center px-5 pt-10 pb-20 text-center">
      {pending.length > 0 && (
        <div className="enter mb-8 flex flex-wrap items-center justify-center gap-4 rounded-full bg-hold-soft py-2 pr-2 pl-5">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <Hand className="size-5 text-hold" aria-hidden />
            {pending.length === 1
              ? 'An agent stopped and is waiting for your decision.'
              : `${pending.length} agents stopped and are waiting for your decision.`}
          </p>
          <Button variant="approve" onClick={onReview}>
            Review now <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
      )}

      <h1 className="display max-w-[16ch] text-[clamp(2.6rem,6vw,4.75rem)]">
        What do you want to <em>see happen?</em>
      </h1>

      <div className="mt-7">
        <Segmented
          label="How to test"
          value={mode}
          onChange={choose}
          options={[
            {
              id: 'examples',
              label: 'Ready-made examples',
              icon: <LayoutGrid className="size-4" aria-hidden />,
            },
            {
              id: 'real',
              label: 'My own test',
              icon: <FlaskConical className="size-4" aria-hidden />,
            },
          ]}
        />
      </div>
      <p className="mt-4 max-w-[62ch] text-muted">
        {mode === 'examples'
          ? sandbox
            ? 'In these, the agent follows a script, so each one ends the same way every time. The rules and the PayPal Sandbox calls are the real ones.'
            : 'In these, the agent follows a script, so each one ends the same way every time. The rules are the real ones; payments are simulated.'
          : 'Write the request yourself. A real model reads it, your rules judge it, and what passes goes to PayPal.'}
      </p>

      <div className="mt-10 w-full">
        {mode === 'examples' ? (
          <TaskLauncher
            mandate={mandate}
            catalog={catalog}
            toolkit={toolkit}
            startHere={runs.length === 0}
            onStart={onStart}
          />
        ) : (
          <RealTest
            setup={setup}
            mandate={mandate}
            catalog={catalog}
            onStart={onStart}
            onGo={onGo}
          />
        )}
      </div>

      <p className="mt-12 max-w-[80ch] text-sm text-muted">
        {mandate
          ? `Buying agent: pays on its own up to ${money(mandate.auto_approve_below, mandate.currency)}. Above that, it asks you.`
          : 'Buying agent: no budget yet, so it cannot pay.'}{' '}
        {policy &&
          `Support agent: refunds on its own up to ${money(policy.auto_refund_below, policy.currency)}. Invoices go only to ${policy.allowed_recipient_domains?.join(', ') ?? 'anyone'}.`}{' '}
        <button onClick={() => onGo('rules')} className="font-semibold text-brand-deep hover:text-brand">
          Change rules
        </button>
      </p>
      <button
        onClick={() => onGo('learn')}
        className="mt-4 flex items-center gap-2 text-sm font-semibold text-brand-deep hover:text-brand"
      >
        <BookOpen className="size-4" aria-hidden /> New here? Open the step-by-step guide
      </button>
    </section>
  )
}
