import { Banknote, BellRing, BookOpen, Bot, PlugZap, Settings, UsersRound } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import type { Navigate } from './route'
import type { Tone } from './lib'
import type { SetupStatus } from './types'
import { Button, Pill, Sheet } from './ui'

const PAYPAL_ENV = `PAYMENT_GATEWAY=paypal
PAYPAL_CLIENT_ID=the client id of your sandbox app
PAYPAL_CLIENT_SECRET=its secret
PAYPAL_SANDBOX_RECEIVER=the email of your sandbox personal account`

const MODEL_ENV = `# One or more, tried in order: groq, openrouter, gemini, ollama, custom
LLM_PROVIDER=groq
GROQ_API_KEY=your key from console.groq.com

# A model on your own machine with Ollama:
LLM_PROVIDER=ollama
OLLAMA_MODEL=qwen2.5:7b

# Any server that speaks the OpenAI API (LM Studio, vLLM, llama.cpp, LiteLLM, OpenAI):
LLM_PROVIDER=custom
CUSTOM_BASE_URL=http://localhost:1234/v1
CUSTOM_MODEL=the model name the server expects
CUSTOM_API_KEY=only if the server asks for one`

const NOTIFY_ENV = `# A URL that accepts a JSON POST: a chat tool's incoming webhook, or your own service.
NOTIFY_WEBHOOK_URL=https://hooks.example.com/your-webhook
# Where people open the console, for the link in the notice.
CONSOLE_URL=http://127.0.0.1:5500/#console`

const PEOPLE_ENV = `# name:code pairs. Each person signs in with their code.
APPROVERS=ana:a-code-only-ana-knows,rui:another-code
# Hours before an unanswered request is refused. 0 waits forever.
APPROVAL_TTL_HOURS=24`

type Check = { ok: boolean; detail: string } | 'busy' | undefined

/** What this server is connected to, how to test it, and how to connect your own accounts. */
export function SetupView({
  onTasks,
  onGo,
  onError,
}: {
  onTasks: () => void
  onGo: Navigate
  onError: (message: string) => void
}) {
  const [setup, setSetup] = useState<SetupStatus | null>(null)
  const [checks, setChecks] = useState<Record<string, Check>>({})

  useEffect(() => {
    api.setup().then(setSetup, (e: Error) => onError(e.message))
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
    <div className="mx-auto max-w-4xl space-y-6 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">
            <Settings className="size-3.5" aria-hidden /> Setup
          </p>
          <h1 className="display mt-3 text-[clamp(2.5rem,5.5vw,3.75rem)]">
            It works right away. <em>Connect</em> when you want.
          </h1>
          <p className="mt-3 max-w-[60ch] text-lg text-muted">
            Everything works out of the box with simulated data. Connect your own accounts when
            you want to see real PayPal Sandbox payments or try your own model.
          </p>
        </div>
        <Button variant="primary" onClick={onTasks}>
          Go to the tasks
        </Button>
      </header>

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
        guide="Connect your own PayPal Sandbox"
        onLearn={() => onGo('learn', 'paypal')}
      >
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Sign in at developer.paypal.com and open Testing tools, then Sandbox accounts.</li>
          <li>Create a Business account with country United States. It pays the suppliers.</li>
          <li>Create a Personal account with country United States. It receives the payments.</li>
          <li>
            Under Apps and Credentials, create an app linked to that business account and copy its
            client ID and secret.
          </li>
          <li>Add these lines to the file backend/.env and restart the backend.</li>
        </ol>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-3 text-xs text-white">{PAYPAL_ENV}</pre>
        <p className="mt-2 text-muted">
          Sandbox accounts from other countries hold no US dollars, so payouts fail or stay on
          hold. Disputes and invoices stay simulated either way: the sandbox cannot open a dispute
          through the API.
        </p>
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
        guide="Use a hosted model, a local one, or any OpenAI-compatible server"
        onLearn={() => onGo('learn', 'models')}
      >
        <p>Add the lines for the option you want to backend/.env and restart the backend.</p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-3 text-xs text-white">{MODEL_ENV}</pre>
        <p className="mt-2 text-muted">
          The model is never trusted: whatever it plans goes through the same rules. A weaker
          model only means more requests are stopped.
        </p>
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

      <p className="flex items-start gap-2 text-sm text-muted">
        <PlugZap className="mt-0.5 size-4 shrink-0" aria-hidden />
        Settings live in backend/.env on the server. This page never shows, stores or sends a key;
        it only reports what is set and tests the connection from the server.
      </p>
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
        <h2 className="mr-auto text-lg font-bold text-ink">{title}</h2>
        <Pill tone={state.tone}>{state.label}</Pill>
        {onCheck && (
          <Button className="py-1.5" disabled={check === 'busy'} onClick={onCheck}>
            {check === 'busy' ? 'Testing' : 'Test connection'}
          </Button>
        )}
      </div>
      <p className="mt-3 max-w-[75ch] text-sm text-muted">{summary}</p>
      {check && check !== 'busy' && (
        <p
          className={`enter mt-3 rounded-lg px-3 py-2 text-sm ${check.ok ? 'bg-mint-soft text-mint' : 'bg-stop-soft text-stop'}`}
        >
          {check.detail}
        </p>
      )}
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold text-brand-deep">{guide}</summary>
        <div className="mt-3">{children}</div>
      </details>
      {onLearn && (
        <button
          onClick={onLearn}
          className="mt-3 flex items-center gap-2 text-sm font-semibold text-brand-deep hover:text-brand"
        >
          <BookOpen className="size-4" aria-hidden /> Step-by-step guide, with links
        </button>
      )}
    </Sheet>
  )
}
