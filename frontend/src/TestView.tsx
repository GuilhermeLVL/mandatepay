import { BookOpen, FlaskConical, LayoutGrid } from 'lucide-react'
import { useState } from 'react'
import { money } from './lib'
import { RealTest } from './RealTest'
import type { Navigate } from './route'
import { TaskLauncher, type AgentKind } from './TaskLauncher'
import type { Catalog, CustomCase, Mandate, Run, SetupStatus, ToolkitInfo } from './types'
import { Segmented } from './ui'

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
  onGo: Navigate
}

/** The lab: send a request through the rules, a ready-made one or your own. */
export function TestView({
  runs,
  mandates,
  catalog,
  toolkit,
  setup,
  onStart,
  onGo,
}: Props) {
  const [mode, setMode] = useState<Mode>(savedMode)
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
    <section className="screen mx-auto flex max-w-6xl flex-col items-center px-5 pt-8 pb-16 text-center">
      <p className="eyebrow">
        <FlaskConical className="size-3.5" aria-hidden /> Test
      </p>
      <h1 className="display mt-2 max-w-[22ch] text-[clamp(2rem,4.2vw,3.25rem)]">
        Send a request and <em>see what the rules do.</em>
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
