import { ArrowRight, Check, Copy, Headset, ShoppingCart, type LucideIcon } from 'lucide-react'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { byPerson, money } from './lib'
import type { Navigate } from './route'
import type { Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Glyph, PageHeader, Sheet, Tabs, TextLink } from './ui'

interface Props {
  runs: Run[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onGo: Navigate
}

// The guard goes in front of the one place every adapter of the PayPal Agent Toolkit calls.
const PYTHON = `from paypal_agent_toolkit.langchain.toolkit import PayPalToolkit
from mandatepay_guard import Approval, GuardPolicy, protect

toolkit = PayPalToolkit(client_id, secret, configuration)

protect(
    toolkit.get_paypal_api(),
    policy=GuardPolicy(max_amount=500, auto_refund_below=20,
                       allowed_recipient_domains={"client.com"}),
    approver=lambda call: Approval(approved=ask_a_person(call), approver="ana"),
    audit=lambda event, payload: log.info("%s %s", event, payload),
)

tools = toolkit.get_tools()   # unchanged: hand them to your agent as before`

const HTTP = `curl -X POST http://127.0.0.1:8000/toolkit/runs \\
  -H "Content-Type: application/json" \\
  -d '{"task": "<what the customer wrote>"}'

curl http://127.0.0.1:8000/approvals   # what stopped for a person`

const WAYS = {
  python: {
    label: 'In your Python agent',
    intro:
      'One call puts the guard in front of the PayPal Agent Toolkit. Every adapter of the toolkit goes through it, so the tools you hand to your agent stay the same.',
    code: PYTHON,
  },
  http: {
    label: 'Over HTTP',
    intro: 'Any agent, in any language, can hand its request to this server and read the answer.',
    code: HTTP,
  },
} as const
type Way = keyof typeof WAYS

/** How many requests an agent made and what became of them. */
function tally(runs: Run[]) {
  return {
    total: runs.length,
    alone: runs.filter((r) => (r.status === 'paid' || r.status === 'completed') && !byPerson(r))
      .length,
    waiting: runs.filter((r) => r.status === 'awaiting_approval').length,
    person: runs.filter(byPerson).length,
    blocked: runs.filter((r) => r.status === 'denied' && !byPerson(r)).length,
  }
}

function AgentCard({
  icon: Icon,
  name,
  about,
  reach,
  limits,
  runs,
  index,
  onRules,
  onTest,
}: {
  icon: LucideIcon
  name: string
  about: string
  // What it can touch, in a few words.
  reach: ReactNode
  limits: ReactNode
  runs: Run[]
  index: number
  onRules: () => void
  onTest: () => void
}) {
  const count = tally(runs)
  const stats: [string, number][] = [
    ['Requests', count.total],
    ['Went through alone', count.alone],
    ['Waiting', count.waiting],
    ['Answered by a person', count.person],
    ['Blocked by the rules', count.blocked],
  ]
  return (
    <Sheet className="enter p-6">
      <div style={{ '--i': index } as CSSProperties} className="flex flex-wrap items-start gap-4">
        <Glyph>
          <Icon className="size-4.5" aria-hidden />
        </Glyph>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-ink">{name}</h2>
          <p className="text-sm text-muted">{about}</p>
        </div>
        <span className="flex flex-wrap gap-2">
          <Button onClick={onRules}>Its rules</Button>
          <Button variant="primary" onClick={onTest}>
            Send it a test <ArrowRight className="size-4" aria-hidden />
          </Button>
        </span>
      </div>
      <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-line pt-4 text-sm sm:grid-cols-[1fr_1.4fr]">
        <div>
          <dt className="font-bold text-muted">What it can reach</dt>
          <dd className="mt-0.5">{reach}</dd>
        </div>
        <div>
          <dt className="font-bold text-muted">On its own</dt>
          <dd className="mt-0.5">{limits}</dd>
        </div>
      </dl>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dd translate="no" className="figure text-xl text-ink">
              {value}
            </dd>
            <dt className="mt-0.5 text-xs text-muted">{label}</dt>
          </div>
        ))}
      </dl>
    </Sheet>
  )
}

/** The agents this server stands in front of, what each did, and how to connect your own. */
export function AgentsView({ runs, mandates, catalog, toolkit, onGo }: Props) {
  const [way, setWay] = useState<Way>('python')
  const [copied, setCopied] = useState(false)
  const mandate = mandates.find((m) => !m.revoked)
  const tools = Object.keys(toolkit?.risk ?? {}).length
  const policy = toolkit?.policy

  async function copy() {
    try {
      await navigator.clipboard.writeText(WAYS[way].code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch {
      // No clipboard here (an insecure page, a denied permission): the text can still be selected.
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 py-7">
      <PageHeader
        title="Agents"
        lead="You build the agent with the tools you prefer. This server stands between it and PayPal, which is why it works with any of them."
      />

      <AgentCard
        index={0}
        icon={Headset}
        name="Support agent"
        about="Answers a shop's customers and acts on its PayPal account."
        reach={
          <>
            <span translate="no">{tools}</span> PayPal Agent Toolkit tools: disputes, refunds, orders,
            invoices.
          </>
        }
        limits={
          policy ? (
            <>
              Refunds up to{' '}
              <strong translate="no">{money(policy.auto_refund_below, policy.currency)}</strong>.
              {policy.max_amount != null && (
                <>
                  {' '}
                  Orders and invoices up to{' '}
                  <strong translate="no">{money(policy.max_amount, policy.currency)}</strong>.
                </>
              )}
            </>
          ) : (
            'Loading the current rules.'
          )
        }
        runs={runs.filter((r) => r.kind === 'toolkit')}
        onRules={() => onGo('rules', 'support')}
        onTest={() => onGo('test', 'support')}
      />
      <AgentCard
        index={1}
        icon={ShoppingCart}
        name="Buying agent"
        about="Shops for your company and pays suppliers through PayPal."
        reach={
          <>
            <span translate="no">{catalog?.merchants.length ?? 0}</span> merchants on record. The payee
            always comes from that record, never from the agent.
          </>
        }
        limits={
          mandate ? (
            <>
              Pays up to{' '}
              <strong translate="no">{money(mandate.auto_approve_below, mandate.currency)}</strong>{' '}
              a purchase, inside a signed budget of{' '}
              <strong translate="no">{money(mandate.total_budget, mandate.currency)}</strong>.
            </>
          ) : (
            'No signed budget: it cannot pay anything.'
          )
        }
        runs={runs.filter((r) => r.kind !== 'toolkit')}
        onRules={() => onGo('rules', 'buyer')}
        onTest={() => onGo('test', 'buyer')}
      />

      <Sheet className="p-6">
        <h2 className="font-bold text-ink">Connect your own agent</h2>
        <p className="mt-1 max-w-prose text-sm text-muted">
          The two agents above are examples that ship with the server. Yours takes their place the
          same way.
        </p>
        <div className="mt-4">
          <Tabs
            look="pill"
            label="Ways to connect an agent"
            value={way}
            onChange={(next) => {
              setWay(next)
              setCopied(false)
            }}
            options={(Object.keys(WAYS) as Way[]).map((id) => ({ id, label: WAYS[id].label }))}
          />
        </div>
        <p key={way} className="enter mt-3 max-w-prose text-sm text-muted">
          {WAYS[way].intro}
        </p>
        <pre
          translate="no"
          className="scroll-thin mt-3 overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-xs leading-relaxed text-white"
        >
          {WAYS[way].code}
        </pre>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Button onClick={copy}>
            {copied ? (
              <Check className="size-4 text-mint" aria-hidden />
            ) : (
              <Copy className="size-4" aria-hidden />
            )}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <TextLink onClick={() => onGo('learn', 'mcp')}>
            Use it from an AI assistant, over MCP
          </TextLink>
        </div>
      </Sheet>
    </div>
  )
}
