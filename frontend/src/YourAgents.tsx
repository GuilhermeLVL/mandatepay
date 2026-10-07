import { ArrowLeft, ArrowRight, Bot, Check, ChevronRight, Copy, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { BUILT_IN_AGENTS, registeredAgents } from './agents'
import { api } from './api'
import { agentsOf } from './conditions'
import { tr } from './i18n'
import { agentId, byPerson, money } from './lib'
import { RECIPES, body, templatesOf, type Recipe } from './recipes'
import type { Navigate } from './route'
import { needs, rulesOf } from './templates'
import type { AgentInfo, RoutingDoc, Run } from './types'
import { Button, Glyph, Input, PageHeader, Pill, Sheet, TextLink } from './ui'

const THEN = {
  allow: { label: 'Goes through alone', tone: 'ok' },
  review: { label: 'Needs approval', tone: 'hold' },
  deny: { label: 'Never allowed', tone: 'stop' },
} as const

const SLUG = /^[a-z0-9_]{1,40}$/

/** A request for an agent with no recipe: the least a request has to say. */
const plain = (id: string) =>
  JSON.stringify(
    {
      agent: id,
      action: 'money_out',
      summary: 'Pay invoice INV-1 from a supplier',
      amount: '120.00',
      currency: 'USD',
      recipient: 'billing@supplier.example',
      fields: { invoice_number: 'INV-1' },
    },
    null,
    2,
  )

const curl = (json: string) =>
  `curl -X POST ${window.location.origin}/api/requests \\\n  -H "Authorization: Bearer $MANDATEPAY_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '${json}'`

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1400)
        } catch {
          // No clipboard here (an insecure page, a denied permission): the text can still be selected.
        }
      }}
    >
      {copied ? <Check className="size-4 text-mint" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {copied ? 'Copied' : 'Copy'}
    </Button>
  )
}

const Code = ({ children }: { children: string }) => (
  <pre
    translate="no"
    className="scroll-thin mt-3 overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-xs leading-relaxed text-white"
  >
    {children}
  </pre>
)

/** The rules a recipe brings, each tied to the agent and only observing. Those already there stay. */
async function addRules(recipe: Recipe, id: string): Promise<void> {
  const doc = await api.routing()
  const taken = new Set(doc.rules.map((r) => r.name))
  const fresh = templatesOf(recipe)
    .flatMap((template) => rulesOf(template, doc.groups, tr, id))
    .filter((rule) => !taken.has(rule.name))
  if (fresh.length) await api.saveRouting({ ...doc, rules: [...fresh, ...doc.rules] })
}

/** The agents the owner registered, as rows of the list of agents. */
export function YourAgentRows({ runs, onGo, from }: { runs: Run[]; onGo: Navigate; from: number }) {
  return (
    <>
      {registeredAgents().map((a, i) => {
        const own = runs.filter((r) => agentId(r) === a.id)
        const waiting = own.filter((r) => r.status === 'awaiting_approval').length
        return (
          <li key={a.id} className="enter" style={{ '--i': from + i } as CSSProperties}>
            <button
              onClick={() => onGo('agents', a.id)}
              className="pressable row flex w-full items-center gap-4 rounded-2xl bg-sheet px-5 py-4 text-left"
            >
              <Glyph>
                <Bot className="size-4.5" aria-hidden />
              </Glyph>
              <span className="min-w-0 flex-1">
                <span translate="no" className="block text-lg font-bold text-ink">
                  {a.name}
                </span>
                <span className="block text-sm text-muted">
                  {RECIPES.find((r) => r.id === a.id)?.does ?? 'An agent of yours. It asks here before it acts.'}
                </span>
                <span className="mt-1 block text-sm">
                  <Alone agent={a} />
                </span>
              </span>
              <span className="text-right text-sm text-muted">
                <span className="block">
                  <strong translate="no" className="figure text-lg text-ink">
                    {own.length}
                  </strong>{' '}
                  requests
                </span>
                {waiting > 0 && (
                  <span className="font-semibold text-hold">
                    <span translate="no">{waiting}</span> waiting
                  </span>
                )}
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
            </button>
          </li>
        )
      })}
    </>
  )
}

function Alone({ agent }: { agent: AgentInfo }) {
  return Number(agent.alone_below) > 0 ? (
    <>
      Goes through alone up to{' '}
      <strong translate="no">{money(agent.alone_below!, agent.currency)}</strong>
    </>
  ) : (
    <>Every request with money waits for a person.</>
  )
}

/** Agents to start from, and a blank one. */
export function AddAgent({ onGo, onChange, onError }: { onGo: Navigate; onChange: () => void; onError: (m: string) => void }) {
  const have = new Set(registeredAgents().map((a) => a.id))
  const [name, setName] = useState('')
  const [id, setId] = useState('')
  const free = SLUG.test(id) && !have.has(id) && !(BUILT_IN_AGENTS as readonly string[]).includes(id)

  async function create(e: FormEvent) {
    e.preventDefault()
    try {
      await api.saveAgent(id, { name: name.trim(), alone_below: null, currency: 'USD' })
      onChange()
      onGo('agents', id)
    } catch (err) {
      onError((err as Error).message)
    }
  }

  return (
    <section>
      <h2 className="font-bold text-ink">Add an agent</h2>
      <p className="mt-1 max-w-prose text-sm text-muted">
        An agent of yours asks this server before it acts: it says what it wants to do, and gets
        yes, no or wait. Each of these comes with the rules for the problems of its work.
      </p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {RECIPES.filter((r) => !have.has(r.id)).map((r) => (
          <li key={r.id}>
            <button
              onClick={() => onGo('agents', r.id)}
              className="pressable lift flex h-full w-full flex-col rounded-2xl bg-sheet p-5 text-left"
            >
              <span className="font-bold text-ink">{r.name}</span>
              <span className="mt-1 flex-1 text-sm text-muted">{r.does}</span>
              <span className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
                <span>{r.who}</span>
                <span className="whitespace-nowrap">
                  <span translate="no">{templatesOf(r).length}</span>{' '}
                  {templatesOf(r).length === 1 ? 'rule' : 'rules'}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <details className="mt-3 rounded-2xl border border-dashed border-muted/40 px-5 py-4">
        <summary className="cursor-pointer font-bold text-ink">An agent for something else</summary>
        <form onSubmit={create} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="text-muted">Name</span>
            <Input
              value={name}
              maxLength={80}
              placeholder="Refunds agent, Europe"
              onChange={(e) => {
                setName(e.target.value)
                // The id follows the name until someone writes one by hand.
                setId(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40))
              }}
              className="mt-1"
            />
          </label>
          <label className="text-sm">
            <span className="text-muted">Its id in requests</span>
            <Input
              translate="no"
              value={id}
              maxLength={40}
              onChange={(e) => setId(e.target.value)}
              className="mt-1 font-mono"
            />
          </label>
          <Button variant="primary" type="submit" disabled={!name.trim() || !free}>
            <Plus className="size-4" aria-hidden /> Add
          </Button>
        </form>
        <p className="mt-2 text-xs text-muted">Lowercase letters, digits and underscores, up to 40.</p>
      </details>
    </section>
  )
}

/** A recipe before it is added: the work, the rules it brings, and the request it sends. */
export function RecipePage({
  recipe,
  onGo,
  onChange,
  onError,
}: {
  recipe: Recipe
  onGo: Navigate
  onChange: () => void
  onError: (m: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const templates = templatesOf(recipe)

  async function add() {
    setBusy(true)
    try {
      await api.saveAgent(recipe.id, { name: tr(recipe.name), alone_below: null, currency: 'USD' })
      await addRules(recipe, recipe.id)
      onChange()
      onGo('agents', recipe.id)
    } catch (e) {
      onError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-7">
      <div>
        <TextLink onClick={() => onGo('agents')} className="mb-3 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> All agents
        </TextLink>
        <PageHeader title={recipe.name} lead={recipe.does}>
          <Button variant="primary" disabled={busy} onClick={add}>
            <Plus className="size-4" aria-hidden /> Add this agent
          </Button>
        </PageHeader>
      </div>

      <Sheet className="p-5 text-sm">
        <p>
          <span className="text-muted">For</span> <strong>{recipe.who}</strong>
        </p>
        <p className="mt-2 max-w-prose text-muted">
          Adding it registers the agent here and adds the rules below, each one only observing:
          they record what they would do and decide nothing until you turn them on. Until you set
          an amount it may handle alone, every request with money waits for a person.
        </p>
      </Sheet>

      <section>
        <h2 className="font-bold text-ink">The rules it brings</h2>
        <ul className="mt-3 divide-y divide-line rounded-2xl bg-sheet">
          {templates.map((t) => (
            <li key={t.id} className="px-5 py-3 text-sm">
              <span className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 font-semibold">{t.title}</span>
                {[...new Set(t.rules.map((r) => r.then))].map((then) => (
                  <Pill key={then} tone={THEN[then].tone}>
                    {THEN[then].label}
                  </Pill>
                ))}
              </span>
              <span className="mt-0.5 block text-muted">{t.text}</span>
              {needs(t).length > 0 && (
                <span className="mt-1 block text-xs text-muted">
                  The agent sends:{' '}
                  <span translate="no" className="font-mono text-ink">
                    {needs(t).join(', ')}
                  </span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-bold text-ink">The request it sends</h2>
        <p className="mt-1 max-w-prose text-sm text-muted">
          What it wants to do, how much, to whom, and the fields of your business the rules read.
        </p>
        <Code>{body(recipe)}</Code>
      </section>
    </div>
  )
}

/** An agent the owner registered: what it asked, what it may do alone, its rules, how to call. */
export function YourAgentPage({
  agent,
  runs,
  onGo,
  onChange,
  onError,
}: {
  agent: AgentInfo
  runs: Run[]
  onGo: Navigate
  onChange: () => void
  onError: (m: string) => void
}) {
  const recipe = RECIPES.find((r) => r.id === agent.id)
  const own = runs.filter((r) => agentId(r) === agent.id)
  const [doc, setDoc] = useState<RoutingDoc | null>(null)
  const [limit, setLimit] = useState(agent.alone_below ?? '')
  const [saved, setSaved] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [sending, setSending] = useState(false)
  const load = () => api.routing().then(setDoc, () => {})
  useEffect(() => {
    load()
  }, [])
  const everyone = [...BUILT_IN_AGENTS, ...registeredAgents().map((a) => a.id)]
  const rules = (doc?.rules ?? []).filter((rule) => agentsOf(rule, everyone).includes(agent.id))
  const missing = recipe
    ? templatesOf(recipe).filter(
        (t) => !t.rules.some((r) => (doc?.rules ?? []).some((have) => have.name === tr(r.name ?? t.title))),
      )
    : []
  const json = recipe ? body(recipe) : plain(agent.id)
  const stats: [string, number][] = [
    ['Requests', own.length],
    ['Went through alone', own.filter((r) => r.status === 'completed' && !byPerson(r)).length],
    ['Waiting', own.filter((r) => r.status === 'awaiting_approval').length],
    ['Answered by a person', own.filter(byPerson).length],
    ['Blocked by the rules', own.filter((r) => r.status === 'denied' && !byPerson(r)).length],
  ]

  async function saveLimit(e: FormEvent) {
    e.preventDefault()
    try {
      const alone_below = String(limit).trim() === '' ? null : String(limit).trim()
      await api.saveAgent(agent.id, { name: agent.name, alone_below, currency: agent.currency })
      setSaved(true)
      onChange()
    } catch (err) {
      onError((err as Error).message)
    }
  }

  async function sendExample() {
    setSending(true)
    try {
      const run = await api.sendRequest(JSON.parse(json))
      onChange()
      onGo(run.status === 'awaiting_approval' ? 'home' : 'activity', run.id)
    } catch (err) {
      onError((err as Error).message)
      setSending(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-7">
      <div>
        <TextLink onClick={() => onGo('agents')} className="mb-3 text-sm">
          <ArrowLeft className="size-4" aria-hidden /> All agents
        </TextLink>
        <PageHeader
          title={
            <span className="flex items-start gap-3">
              <Glyph>
                <Bot className="size-4.5" aria-hidden />
              </Glyph>
              <span translate="no" className="min-w-0 self-center">
                {agent.name}
              </span>
            </span>
          }
          lead={recipe?.does ?? 'An agent of yours. It asks here before it acts.'}
        >
          <Button variant="primary" disabled={sending} onClick={sendExample}>
            Send an example request <ArrowRight className="size-4" aria-hidden />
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
          This server answers its requests and keeps the record. Your own system carries each
          action out after a yes.
        </p>
      </Sheet>

      <section className="space-y-3">
        <div>
          <h2 className="font-bold text-ink">On its own</h2>
          <p className="mt-1 max-w-prose text-sm text-muted">
            What it may do without asking. Anything beyond this stops and asks a person.
          </p>
        </div>
        <Sheet className="p-6">
          <form onSubmit={saveLimit} onChange={() => setSaved(false)} className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span>A request goes through with nobody looking up to</span>
            <Input
              fit
              inputMode="decimal"
              aria-label="Amount it may handle alone"
              value={limit}
              placeholder="0"
              onChange={(e) => setLimit(e.target.value)}
              className="w-28"
            />
            <span translate="no" className="text-muted">
              {agent.currency}
            </span>
            <Button variant="primary" type="submit">
              Save limits
            </Button>
            {saved && (
              <span role="status" className="text-sm font-semibold text-mint">
                Saved
              </span>
            )}
          </form>
          <p className="mt-3 text-sm text-muted">
            Empty or 0 means every request with money waits for a person. A message that looks
            written to steer the agent always stops, whatever the amount.
          </p>
        </Sheet>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-bold text-ink">Rules about this agent</h2>
            <p className="mt-1 max-w-prose text-sm text-muted">
              Rules with conditions are tried before the limits above.
            </p>
          </div>
          <Button onClick={() => onGo('rules', agent.id)}>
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
                <Pill tone={THEN[rule.then].tone}>{THEN[rule.then].label}</Pill>
                {(!rule.enabled || rule.observe || doc?.observe_only) && (
                  <Pill tone="neutral">{!rule.enabled ? 'Off' : 'Only observing'}</Pill>
                )}
              </li>
            ))}
          </ul>
        )}
        {recipe && doc && missing.length > 0 && (
          <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
            <span>
              <span translate="no">{missing.length}</span> rules of this kind of agent are not here.
            </span>
            <Button
              onClick={() =>
                addRules(recipe, agent.id).then(load, (e: Error) => onError(e.message))
              }
            >
              Add them, observing
            </Button>
          </p>
        )}
      </section>

      <section>
        <h2 className="font-bold text-ink">How it asks</h2>
        <p className="mt-1 max-w-prose text-sm text-muted">
          One call before each action. The answer says whether it may go ahead, is waiting for a
          person, or was refused; a request that waits is read again until it is answered.
        </p>
        <Code>{curl(json)}</Code>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <CopyButton text={curl(json)} />
          <TextLink onClick={() => onGo('setup')}>Create a key for this agent</TextLink>
        </div>
      </section>

      <section className="border-t border-line pt-6">
        <div className="flex flex-wrap items-center gap-3">
          {removing ? (
            <>
              <Button
                variant="danger"
                onClick={async () => {
                  try {
                    await api.removeAgent(agent.id)
                    onChange()
                    onGo('agents')
                  } catch (err) {
                    onError((err as Error).message)
                  }
                }}
              >
                Yes, remove this agent
              </Button>
              <Button onClick={() => setRemoving(false)}>Keep it</Button>
              <span className="text-sm text-muted">
                Its requests stay in the history. Its rules stay too, and stop matching anything.
              </span>
            </>
          ) : (
            <Button onClick={() => setRemoving(true)}>
              <Trash2 className="size-4" aria-hidden /> Remove this agent
            </Button>
          )}
        </div>
      </section>
    </div>
  )
}
