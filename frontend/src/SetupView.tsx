import { Banknote, BellRing, BookOpen, Bot, PlugZap, UsersRound } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import { Integrate } from './Integrate'
import { Keys } from './Keys'
import { Restart } from './Limits'
import type { Navigate } from './route'
import type { Tone } from './lib'
import type { SetupStatus } from './types'
import { Button, PageHeader, Pill, Sheet } from './ui'

const NOTIFY_ENV = `# A URL that accepts a JSON POST: a chat tool's incoming webhook, or your own service.
NOTIFY_WEBHOOK_URL=https://hooks.example.com/your-webhook
# Where people open the console, for the link in the notice.
CONSOLE_URL=http://127.0.0.1:5500/#console`

const PEOPLE_ENV = `# name:code pairs. Each person signs in with their code.
APPROVERS=ana:a-code-only-ana-knows,rui:another-code
# Hours before an unanswered request is refused. 0 waits forever.
APPROVAL_TTL_HOURS=24`

type Check = { ok: boolean; detail: string } | 'busy' | undefined

// Kept between visits, so the page does not start empty every time it is opened.
let remembered: SetupStatus | null = null

/** What this server is connected to, how to test it, and how to connect your own accounts. */
export function SetupView({
  canRestart,
  onRestart,
  onGo,
  onError,
}: {
  // Only where anyone may approve anyway: starting over wipes the demonstration.
  canRestart: boolean
  onRestart: () => Promise<void>
  onGo: Navigate
  onError: (message: string) => void
}) {
  const [setup, setSetup] = useState<SetupStatus | null>(remembered)
  const [checks, setChecks] = useState<Record<string, Check>>({})

  useEffect(() => {
    api.setup().then(
      (fresh) => {
        remembered = fresh
        setSetup(fresh)
      },
      (e: Error) => onError(e.message),
    )
  }, [onError])

  async function check(target: string) {
    setChecks((prev) => ({ ...prev, [target]: 'busy' }))
    try {
      const result = await api.setupCheck(target)
      setChecks((prev) => ({ ...prev, [target]: result }))
    } catch (e) {
      setChecks((prev) => ({ ...prev, [target]: { ok: false, detail: (e as Error).message } }))
    }
  }

  if (!setup) return <Sheet className="mx-auto mt-8 max-w-4xl p-6 text-muted">Loading.</Sheet>

  const real = setup.payments.mode === 'paypal'
  const ready = setup.models.filter((m) => m.order !== null && m.configured)

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-7">
      <PageHeader
        title="Connection"
        lead="It works right away. Connect when you want."
      />

      <Card
        icon={<Banknote className="size-5" aria-hidden />}
        title="Payments"
        state={
          real
            ? setup.payments.credentials
              ? { label: 'PayPal Sandbox', tone: 'ok' }
              : { label: 'Credentials missing', tone: 'stop' }
            : { label: 'Simulated', tone: 'neutral' }
        }
        summary={
          real
            ? 'The buying agent pays through the PayPal Payouts API, and order tools use the PayPal Agent Toolkit against your sandbox.'
            : 'No money moves and no account is needed. Every ready-made task works this way.'
        }
        check={checks.payments}
        onCheck={() => check('payments')}
        guide="How to connect your PayPal Sandbox, step by step"
        onLearn={() => onGo('learn', 'paypal')}
      >
        {null}
      </Card>

      <Card
        icon={<Bot className="size-5" aria-hidden />}
        title="Language model"
        state={
          ready.length > 0
            ? { label: 'Ready', tone: 'ok' }
            : { label: 'Only needed for your own tasks', tone: 'neutral' }
        }
        summary="Ready-made tasks follow a script and need no model. A model reads the task only when you write your own."
        guide="How to connect a model, step by step"
        onLearn={() => onGo('learn', 'models')}
      >
        {null}
      </Card>
      <Sheet className="-mt-3 divide-y divide-line">
        {setup.models.map((m) => {
          const result = checks[m.id]
          return (
            <div key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{m.label}</p>
                <p translate="no" className="text-xs break-all text-muted">
                  {m.model || 'no model set'}
                </p>
              </div>
              {m.order !== null && <Pill tone="neutral">In use, position {m.order}</Pill>}
              <Pill tone={m.configured ? 'ok' : 'neutral'}>{m.configured ? 'Configured' : 'Not set'}</Pill>
              <Button
                className="py-1.5"
                disabled={!m.configured || result === 'busy'}
                onClick={() => check(m.id)}
              >
                {result === 'busy' ? 'Testing' : 'Test'}
              </Button>
              {result && result !== 'busy' && (
                <p className={`w-full text-xs ${result.ok ? 'text-mint' : 'text-stop'}`}>
                  {result.detail}
                </p>
              )}
            </div>
          )
        })}
      </Sheet>

      <Card
        icon={<UsersRound className="size-5" aria-hidden />}
        title="People who approve"
        state={
          setup.people.sign_in
            ? { label: `${setup.people.approvers} with a code`, tone: 'ok' }
            : { label: 'Open: anyone here can approve', tone: 'hold' }
        }
        summary={
          setup.people.sign_in
            ? 'Approving, changing rules and signing budgets require a personal code. The name on each decision comes from the code.'
            : 'Fine for a demonstration on your own machine. Turn sign-in on before anyone else can reach this server.'
        }
        guide="Require a personal code to approve"
      >
        <p>Add these lines to backend/.env and restart the backend.</p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-3 text-xs text-white">{PEOPLE_ENV}</pre>
        <p className="mt-2 text-muted">
          With sign-in on, the option to start the demonstration over is removed.
        </p>
      </Card>

      <Card
        icon={<BellRing className="size-5" aria-hidden />}
        title="Notices"
        state={
          setup.notifications.webhook
            ? { label: 'Webhook set', tone: 'ok' }
            : { label: 'Off', tone: 'neutral' }
        }
        summary="When a request stops for a person, the server can tell another system: what kind of action, the amount, who has to approve and a link to the console. The customer's message is never sent."
        guide="Send a notice when something stops"
      >
        <p>Add these lines to backend/.env and restart the backend.</p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-3 text-xs text-white">{NOTIFY_ENV}</pre>
      </Card>

      <Keys onError={onError} />

      <Integrate signIn={setup.people.sign_in} />

      <p className="flex items-start gap-2 text-sm text-muted">
        <PlugZap className="mt-0.5 size-4 shrink-0" aria-hidden />
        Settings live in backend/.env on the server. This page never shows, stores or sends a key;
        it only reports what is set and tests the connection from the server.
      </p>

      {/* Clearing everything belongs with the server, apart from the rest, at the very end. */}
      {canRestart && <Restart onRestart={onRestart} />}
    </div>
  )
}

function Card({
  icon,
  title,
  state,
  summary,
  check,
  onCheck,
  guide,
  onLearn,
  children,
}: {
  icon: ReactNode
  title: string
  state: { label: string; tone: Tone }
  summary: string
  check?: Check
  onCheck?: () => void
  guide: string
  // Opens the full walkthrough, with links to where each key comes from.
  onLearn?: () => void
  children: ReactNode
}) {
  return (
    <Sheet className="p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
          {icon}
        </span>
        <h2 className="mr-auto text-lg font-semibold text-ink">{title}</h2>
        <Pill tone={state.tone}>{state.label}</Pill>
        {onCheck && (
          <Button className="py-1.5" disabled={check === 'busy'} onClick={onCheck}>
            {check === 'busy' ? 'Testing' : 'Test connection'}
          </Button>
        )}
      </div>
      <p className="mt-3 max-w-prose text-sm text-muted">{summary}</p>
      {check && check !== 'busy' && (
        <p
          className={`enter mt-3 rounded-lg px-3 py-2 text-sm ${check.ok ? 'bg-mint-soft text-mint' : 'bg-stop-soft text-stop'}`}
        >
          {check.detail}
        </p>
      )}
      {onLearn ? (
        <button
          onClick={onLearn}
          className="mt-4 flex items-center gap-2 text-sm font-semibold text-brand-deep hover:text-brand"
        >
          <BookOpen className="size-4" aria-hidden /> {guide}
        </button>
      ) : (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-semibold text-brand-deep">{guide}</summary>
          <div className="mt-3">{children}</div>
        </details>
      )}
    </Sheet>
  )
}
