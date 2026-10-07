import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Headset,
  ShoppingCart,
  Waypoints,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { BUILT_IN_AGENTS, registeredAgents } from './agents'
import { api } from './api'
import { agentsOf } from './conditions'
import { agentId, byPerson, money } from './lib'
import { BuyingBudget, SupportLimits } from './Limits'
import { RECIPES } from './recipes'
import type { Navigate } from './route'
import type { Catalog, Mandate, RoutingDoc, Run, ToolkitInfo } from './types'
import { Button, Glyph, PageHeader, Pill, Sheet, Tabs, TextLink } from './ui'
import { AddAgent, RecipePage, YourAgentPage, YourAgentRows } from './YourAgents'

interface Props {
  // The agent open on a page of its own, from the address; none shows the list.
  agent: string | null
  runs: Run[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onGo: Navigate
  onChange: () => void
  onToolkitChange: (info: ToolkitInfo) => void
  onError: (message: string) => void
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

type Shipped = (typeof BUILT_IN_AGENTS)[number]

const WHO: Record<Shipped, { icon: LucideIcon; name: string; about: string }> = {
  support: {
    icon: Headset,
    name: 'Support agent',
    about: "Answers a shop's customers and acts on its PayPal account.",
  },
  buyer: {
    icon: ShoppingCart,
    name: 'Buying agent',
    about: 'Shops for your company and pays suppliers through PayPal.',
  },
}

const of = (runs: Run[], agent: Shipped) => runs.filter((r) => agentId(r) === agent)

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

/** The agents this server stands in front of. One opens on a page of its own. */
export function AgentsView(props: Props) {
  const { agent, runs, mandates, toolkit, onGo } = props
  if (agent === 'support' || agent === 'buyer') return <AgentPage {...props} agent={agent} />
  const own = registeredAgents().find((a) => a.id === agent)
  if (own) return <YourAgentPage key={own.id} agent={own} runs={runs} onGo={onGo} onChange={props.onChange} onError={props.onError} />
  const recipe = RECIPES.find((r) => r.id === agent)
  if (recipe) return <RecipePage recipe={recipe} onGo={onGo} onChange={props.onChange} onError={props.onError} />

  const mandate = mandates.find((m) => !m.revoked)
  const policy = toolkit?.policy
  const line: Record<Shipped, ReactNode> = {
    support: policy ? (
      <>
        Refunds up to <strong translate="no">{money(policy.auto_refund_below, policy.currency)}</strong>{' '}
        on its own
      </>
    ) : null,
    buyer: mandate ? (
      <>
        Pays up to{' '}
        <strong translate="no">{money(mandate.auto_approve_below, mandate.currency)}</strong> on
        its own
      </>
    ) : (
      'No signed budget: it cannot pay anything.'
    ),
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 py-7">
      <PageHeader
        title="Agents"
        lead="Each agent with what it may do on its own. This server stands between the agent and PayPal."
      />

      <ul className="space-y-2">
        {BUILT_IN_AGENTS.map((id, i) => {
          const { icon: Icon, name, about } = WHO[id]
          const count = tally(of(runs, id))
          return (
            <li key={id} className="enter" style={{ '--i': i } as CSSProperties}>
              <button
                onClick={() => onGo('agents', id)}
                className="pressable row flex w-full items-center gap-4 rounded-2xl bg-sheet px-5 py-4 text-left"
              >
                <Glyph>
                  <Icon className="size-4.5" aria-hidden />
                </Glyph>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold text-ink">{name}</span>
                  <span className="block text-sm text-muted">{about}</span>
                  <span className="mt-1 block text-sm">{line[id]}</span>
                </span>
                <span className="text-right text-sm text-muted">
                  <span className="block">
                    <strong translate="no" className="figure text-lg text-ink">
                      {count.total}
                    </strong>{' '}
                    requests
                  </span>
                  {count.waiting > 0 && (
                    <span className="font-semibold text-hold">
                      <span translate="no">{count.waiting}</span> waiting
                    </span>
                  )}
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
              </button>
            </li>
          )
        })}
        <YourAgentRows runs={runs} onGo={onGo} from={BUILT_IN_AGENTS.length} />
      </ul>

      <Sheet className="p-5 text-sm">
        <h2 className="font-bold text-ink">How agents work here</h2>
        <ul className="mt-2 max-w-prose list-disc space-y-1 pl-5 text-muted">
          <li>
            Each agent works on its own. It asks before it acts; the rules answer, then its own
            limits, then a person if it comes to that.
          </li>
          <li>
            Agents never call each other. Two are connected when one request says it comes after
            another: purchasing places the order, accounts payable pays its invoice.
          </li>
          <li>
            The same rules stand in front of all of them, in one order. A rule can be about one
            agent or about every agent.
          </li>
        </ul>
        <TextLink onClick={() => onGo('lab')} className="mt-3">
          <Waypoints className="size-4" aria-hidden /> See all of it as one picture, in the Lab
        </TextLink>
      </Sheet>

      <AddAgent onGo={onGo} onChange={props.onChange} onError={props.onError} />

      <Connect onGo={onGo} />
    </div>
  )
}

/** Everything about one agent on one page: what it did, its limits, the rules about it. */
function AgentPage({
  agent,
  runs,
  mandates,
  catalog,
  toolkit,
  onGo,
  onChange,
  onToolkitChange,
  onError,
}: Props & { agent: Shipped }) {
  const { icon: Icon, name, about } = WHO[agent]
  const count = tally(of(runs, agent))
  const [doc, setDoc] = useState<RoutingDoc | null>(null)
  useEffect(() => {
    api.routing().then(setDoc, () => {})
  }, [])
  const rules = (doc?.rules ?? []).filter((rule) => agentsOf(rule).includes(agent))
  const stats: [string, number][] = [
    ['Requests', count.total],
    ['Went through alone', count.alone],
    ['Waiting', count.waiting],
    ['Answered by a person', count.person],
    ['Blocked by the rules', count.blocked],
  ]
  const tools = Object.keys(toolkit?.risk ?? {}).length

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-7">
      <div>
        <TextLink onClick={() => onGo('agents')} className="mb-3 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> All agents
        </TextLink>
        <PageHeader
          title={
            <span className="flex items-center gap-3">
              <Glyph>
                <Icon className="size-4.5" aria-hidden />
              </Glyph>
              {name}
            </span>
          }
          lead={about}
        >
          <Button variant="primary" onClick={() => onGo('test', agent)}>
            Send it a test <ArrowRight className="size-4" aria-hidden />
          </Button>
        </PageHeader>
      </div>

      <Sheet className="px-6 py-5">
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dd translate="no" className="figure text-xl text-ink">
                {value}
              </dd>
              <dt className="mt-0.5 text-xs text-muted">{label}</dt>
            </div>
          ))}
        </dl>
        <p className="mt-4 border-t border-line pt-3 text-sm text-muted">
          {agent === 'support' ? (
            <>
              It can call <span translate="no">{tools}</span> PayPal Agent Toolkit tools: disputes,
              refunds, orders, invoices.
            </>
          ) : (
            <>
              <span translate="no">{catalog?.merchants.length ?? 0}</span> merchants on record. The
              payee always comes from that record, never from the agent.
            </>
          )}
        </p>
      </Sheet>

      <section className="space-y-3">
        <div>
          <h2 className="font-bold text-ink">On its own</h2>
          <p className="mt-1 max-w-prose text-sm text-muted">
            {agent === 'support'
              ? 'What it may do without asking. Anything beyond these stops and asks a person.'
              : 'It can only pay inside a budget you signed. To change it, revoke it and sign a new one.'}
          </p>
        </div>
        {agent === 'buyer' ? (
          <BuyingBudget
            runs={runs}
            mandates={mandates}
            catalog={catalog}
            onChange={onChange}
            onError={onError}
          />
        ) : toolkit ? (
          <SupportLimits toolkit={toolkit} onSaved={onToolkitChange} onError={onError} />
        ) : (
          <Sheet className="p-5 text-sm text-muted">Loading the current rules.</Sheet>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-bold text-ink">Rules about this agent</h2>
            <p className="mt-1 max-w-prose text-sm text-muted">
              Rules with conditions are tried before the limits above.
            </p>
          </div>
          <Button onClick={() => onGo('rules', agent)}>
            Open in Rules <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
        {rules.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-sheet p-5 text-sm text-muted">
            {doc ? 'No rule with conditions is about this agent. Only its limits apply to it.' : 'Loading.'}
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-2xl bg-sheet">
            {rules.map((rule) => (
              <li key={rule.id ?? rule.name} className="flex items-center gap-3 px-5 py-3 text-sm">
                <span className="min-w-0 flex-1 font-semibold">{rule.name}</span>
                <Pill tone={rule.then === 'allow' ? 'ok' : rule.then === 'deny' ? 'stop' : 'hold'}>
                  {rule.then === 'allow'
                    ? 'Goes through alone'
                    : rule.then === 'deny'
                      ? 'Never allowed'
                      : 'Needs approval'}
                </Pill>
                {(!rule.enabled || rule.observe || doc?.observe_only) && (
                  <Pill tone="neutral">{!rule.enabled ? 'Off' : 'Only observing'}</Pill>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** How an agent of yours takes the place of the examples, folded away until wanted. */
function Connect({ onGo }: { onGo: Navigate }) {
  const [way, setWay] = useState<Way>('python')
  const [copied, setCopied] = useState(false)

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
    <details className="rounded-2xl bg-sheet px-6 py-4">
      <summary className="cursor-pointer font-bold text-ink">
        Put the guard inside an agent that calls PayPal
        <span className="mt-0.5 block text-sm font-normal text-muted">
          For an agent that uses the PayPal Agent Toolkit itself, the way the support agent does.
        </span>
      </summary>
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
        <TextLink onClick={() => onGo('learn', 'mcp')}>Use it from an AI assistant, over MCP</TextLink>
        <TextLink onClick={() => onGo('setup')}>Keys for agents</TextLink>
      </div>
    </details>
  )
}
