import { Banknote, BellRing, BookOpen, Bot, PlugZap, RotateCcw, UsersRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { api } from '@/core/api'
import type { Tone } from '@/core/lib'
import type { SetupStatus } from '@/core/types'
import { clearLive } from '@/data/live'
import { queryClient, useMe, useSetup } from '@/data/queries'
import { t, tr } from '@/i18n'
import { link, navigate } from '@/shell/route'
import {
  Async,
  Button,
  Card,
  CodeBlock,
  ConfirmDialog,
  Filter,
  Note,
  Page,
  PageHeader,
  Section,
  Status,
  TextLink,
  toast,
} from '@/ui'
import { Keys } from './Keys'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

const NOTIFY_ENV = `# A URL that accepts a JSON POST: a chat tool's incoming webhook, or your own service.
NOTIFY_WEBHOOK_URL=https://hooks.example.com/your-webhook
# Where people open the console, for the link in the notice.
CONSOLE_URL=${typeof window === 'undefined' ? '' : window.location.origin}/#/decide`

const PEOPLE_ENV = `# name:code pairs. Each person signs in with their code.
APPROVERS=ana:a-code-only-ana-knows,rui:another-code
# Hours before an unanswered request is refused. 0 waits forever.
APPROVAL_TTL_HOURS=24`

type Check = { ok: boolean; detail: string }

/** Asks the server to test one connection, and keeps what it said. */
function useChecks() {
  const [busy, setBusy] = useState<string | null>(null)
  const [results, setResults] = useState<Record<string, Check>>({})
  async function check(target: string) {
    setBusy(target)
    try {
      const result = await api.setupCheck(target)
      setResults((prev) => ({ ...prev, [target]: result }))
    } catch (problem) {
      setResults((prev) => ({ ...prev, [target]: { ok: false, detail: (problem as Error).message } }))
    } finally {
      setBusy(null)
    }
  }
  return { busy, results, check }
}

/** One thing the server is connected to: how it stands, what that means, and how to change it. */
function Connection({
  icon,
  title,
  state,
  summary,
  action,
  result,
  children,
}: {
  icon: ReactNode
  title: string
  state: { label: string; tone: Tone }
  summary: string
  action?: ReactNode
  result?: Check
  children?: ReactNode
}) {
  return (
    <section className="flex flex-col gap-3 border-t border-line py-6 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">{icon}</span>
        <h2 className="mr-auto text-lg font-bold">{tr(title)}</h2>
        <Status tone={state.tone}>{tr(state.label)}</Status>
        {action}
      </div>
      <p className="max-w-prose text-sm text-muted">{tr(summary)}</p>
      {result && (
        <Note tone={result.ok ? 'ok' : 'stop'} live>
          {tr(result.detail)}
        </Note>
      )}
      {children}
    </section>
  )
}

const Guide = ({ topic, children }: { topic: string; children: string }) => (
  <TextLink {...link('guide', topic)} className="self-start text-sm">
    <BookOpen className="size-4" aria-hidden /> {tr(children)}
  </TextLink>
)

const Env = ({ summary, code, children }: { summary: string; code: string; children?: ReactNode }) => (
  <details className="text-sm">
    <summary className="target cursor-pointer font-semibold text-brand-deep">{tr(summary)}</summary>
    <div className="mt-3 flex flex-col gap-3">
      <p>{tr('Add these lines to backend/.env and restart the backend.')}</p>
      <CodeBlock code={code} label="backend/.env" />
      {children}
    </div>
  </details>
)

function Connections({ setup }: { setup: SetupStatus }) {
  const { busy, results, check } = useChecks()
  const real = setup.payments.mode === 'paypal'
  const ready = setup.models.filter((m) => m.order !== null && m.configured)

  return (
    <Card className="px-5 py-6 sm:px-8">
      <Connection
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
        result={results.payments}
        action={
          <Button size="sm" loading={busy === 'payments'} disabled={busy !== null} onClick={() => check('payments')}>
            {tr('Test connection')}
          </Button>
        }
      >
        <Guide topic="paypal">How to connect your PayPal Sandbox, step by step</Guide>
      </Connection>

      <Connection
        icon={<Bot className="size-5" aria-hidden />}
        title="Language model"
        state={ready.length > 0 ? { label: 'Ready', tone: 'ok' } : { label: 'Only needed for your own tasks', tone: 'neutral' }}
        summary="Ready-made tasks follow a script and need no model. A model reads the task only when you write your own."
      >
        <ul className="divide-y divide-line">
          {setup.models.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-sm">
              <div className="min-w-40 flex-1">
                <p className="font-semibold">{m.label}</p>
                <p translate="no" className="text-xs break-all text-muted">
                  {m.model || tr('no model set')}
                </p>
              </div>
              {m.order !== null && (
                <Status tone="neutral" mark={false}>
                  {tr('In use, position')} {m.order}
                </Status>
              )}
              <Status tone={m.configured ? 'ok' : 'neutral'}>{tr(m.configured ? 'Configured' : 'Not set')}</Status>
              <Button size="sm" loading={busy === m.id} disabled={!m.configured || busy !== null} onClick={() => check(m.id)}>
                {tr('Test')}
              </Button>
              {results[m.id] && (
                <p role="status" className={`w-full text-xs ${results[m.id].ok ? 'text-mint' : 'text-stop'}`}>
                  {tr(results[m.id].detail)}
                </p>
              )}
            </li>
          ))}
        </ul>
        <Guide topic="models">How to connect a model, step by step</Guide>
      </Connection>

      <Connection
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
      >
        <Env summary="Require a personal code to approve" code={PEOPLE_ENV}>
          <p className="text-muted">{tr('With sign-in on, the option to start the demonstration over is removed.')}</p>
        </Env>
      </Connection>

      <Connection
        icon={<BellRing className="size-5" aria-hidden />}
        title="Notices"
        state={setup.notifications.webhook ? { label: 'Webhook set', tone: 'ok' } : { label: 'Off', tone: 'neutral' }}
        summary="When a request stops for a person, the server can tell another system: what kind of action, the amount, who has to approve and a link to the console. The customer's message is never sent."
      >
        <Env summary="Send a notice when something stops" code={NOTIFY_ENV} />
      </Connection>
    </Card>
  )
}

// The address this console reaches the server at, so each command works as pasted.
const api_ = () => `${window.location.origin}/api`

const WAYS = {
  agent: {
    label: 'Send a request',
    intro: 'What an agent does: hand a task to the rules and read the answer.',
    code: () => `curl -X POST ${api_()}/toolkit/runs \\
  -H "Content-Type: application/json" \\
  -d '{"task": "Customer message", "scenario": "dispute_injection"}'

curl ${api_()}/approvals   # what stopped for a person`,
  },
  rules: {
    label: 'Read and change rules',
    intro: 'The same rules this console edits, as one document.',
    code: () => `curl ${api_()}/routing > rules.json   # groups, customers and rules
curl -X PUT ${api_()}/routing \\
  -H "Content-Type: application/json" -d @rules.json`,
  },
  assistant: {
    label: 'Connect an assistant',
    intro:
      'An MCP server that lets an assistant read what is waiting, write rules and run tests. It has no tool that approves or rejects.',
    code: () => `claude mcp add mandatepay \\
  --env MANDATEPAY_URL=${api_()} \\
  -- uv run --directory /path/to/mandatepay/backend python mandatepay_mcp.py`,
  },
} as const
type Way = keyof typeof WAYS

/** The three ways to use the server without this console, each ready to copy. */
function WithoutConsole({ signIn }: { signIn: boolean }) {
  const [way, setWay] = useState<Way>('agent')
  return (
    <Section
      title={tr('Without the console')}
      lead={tr('Everything this console does goes through the same HTTP API, and an assistant can use it over MCP.')}
    >
      <Filter
        label={tr('Ways to connect')}
        value={way}
        onChange={setWay}
        options={(Object.keys(WAYS) as Way[]).map((id) => ({ id, label: tr(WAYS[id].label) }))}
      />
      <p className="max-w-prose text-sm text-muted">{tr(WAYS[way].intro)}</p>
      <CodeBlock code={WAYS[way].code()} label={way === 'assistant' ? 'MCP' : 'curl'} />
      <p className="max-w-prose text-xs text-muted">
        {tr(
          signIn
            ? 'Sign-in is on: send a key, or your personal code, as Authorization: Bearer.'
            : 'Sign-in is off: anyone who reaches this server can call it. A key limits what its holder may do; it does not close the server.',
        )}
      </p>
    </Section>
  )
}

/** Wipes the demonstration. It cannot be undone, so it asks for a word first. */
function StartOver() {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  async function restart() {
    setBusy(true)
    try {
      await api.resetDemo()
      clearLive()
      await queryClient.invalidateQueries()
      toast.done(t('settings.restart.done'))
      setOpen(false)
      navigate('decide')
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      title={tr('Start the demonstration over')}
      lead={tr('Clears every task, payment record and log entry on this server and puts the budget and rules back to where they started. Use it before showing the product to someone.')}
    >
      <Button variant="danger" className="self-start" onClick={() => setOpen(true)}>
        <RotateCcw className="size-4" aria-hidden /> {tr('Start over')}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={restart}
        loading={busy}
        title={t('settings.restart.title')}
        confirmLabel={tr('Yes, clear everything')}
        typed={t('settings.restart.word')}
      >
        {t('settings.restart.body')}
      </ConfirmDialog>
    </Section>
  )
}

/** What this server is connected to, how to test it, and how to connect your own accounts. */
export function SettingsPage() {
  const setup = useSetup()
  const me = useMe().data
  return (
    <Page>
      <PageHeader title={t('settings.title')} lead={tr('It works right away. Connect when you want.')} />
      <Async query={setup} isEmpty={() => false}>
        {(data) => (
          <>
            <Connections setup={data} />
            <Card className="px-5 py-6 sm:px-8">
              <Keys />
            </Card>
            <Card className="px-5 py-6 sm:px-8">
              <WithoutConsole signIn={data.people.sign_in} />
            </Card>
            <p className="flex items-start gap-2 text-sm text-muted">
              <PlugZap className="mt-0.5 size-4 shrink-0" aria-hidden />
              {tr('Settings live in backend/.env on the server. This page never shows, stores or sends a key; it only reports what is set and tests the connection from the server.')}
            </p>
            {/* Clearing everything belongs with the server, apart from the rest, at the very end. */}
            {(me?.can_restart_demo ?? data.can_restart_demo) && (
              <Card className="px-5 py-6 sm:px-8">
                <StartOver />
              </Card>
            )}
          </>
        )}
      </Async>
    </Page>
  )
}
