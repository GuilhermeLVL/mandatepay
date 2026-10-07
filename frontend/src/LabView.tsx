import { ArrowRight, Bot, Flag, Gauge, Headset, ListChecks, Plus, ShoppingCart, Users, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { BUILT_IN_AGENTS, agentName, registeredAgents } from './agents'
import { api } from './api'
import { Chain } from './Chain'
import { ALONE, ANYONE, BLOCKED, COLUMN, DONE, LIMITS, NODE, NOTHING, build, follow, type LabNode } from './lab'
import { agentId, requestAmount, requestTitle, statusOf, when } from './lib'
import type { Navigate } from './route'
import { Trace } from './TraceView'
import type { AuditEvent, RoutingDoc, Run } from './types'
import { Button, PageHeader, Pill, Sheet, TextLink } from './ui'

const TONE = {
  ok: 'border-mint/50',
  hold: 'border-gold/70',
  stop: 'border-stop/50',
  neutral: 'border-line',
} as const

const WHAT: Record<string, string> = {
  [ALONE]: 'The request goes ahead with nobody looking: it is inside what the agent may do, and no rule stopped it.',
  [ANYONE]: 'The request waits in Decide for any person who may approve.',
  [BLOCKED]: 'The request is refused by the rules or the limits. No person is asked.',
  [DONE]: 'For the two agents that ship, this server runs the action on PayPal. For an agent of yours, it answers yes and your own system runs it.',
  [NOTHING]: 'The agent is told no. Nothing is paid or sent.',
  [LIMITS]: 'When no rule decides, what each agent may do on its own decides: its limits, or the budget you signed.',
}

function icon(node: LabNode) {
  if (node.kind === 'agent') return node.ref === 'support' ? Headset : node.ref === 'buyer' ? ShoppingCart : Bot
  if (node.kind === 'rule') return ListChecks
  if (node.kind === 'limits') return Gauge
  if (node.kind === 'end') return Flag
  return node.id === ALONE || node.id === BLOCKED ? Flag : Users
}

/** A curve from the right side of one node to the left side of another, or straight down. */
function wire(from: LabNode, to: LabNode): string {
  if (from.x === to.x) {
    const x = from.x + from.w / 2
    return `M ${x} ${from.y + NODE.h} L ${x} ${to.y}`
  }
  const x1 = from.x + from.w
  const y1 = from.y + NODE.h / 2
  const x2 = to.x
  const y2 = to.y + NODE.h / 2
  const bend = (x2 - x1) / 2
  return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`
}

/** The harness drawn as a graph: who asks, the rules, what becomes of a request, and one to follow. */
export function LabView({
  runs,
  events,
  follows,
  onGo,
}: {
  runs: Run[]
  events: AuditEvent[]
  // The request being followed, from the address.
  follows: string | null
  onGo: Navigate
}) {
  const [doc, setDoc] = useState<RoutingDoc | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  useEffect(() => {
    api.routing().then(setDoc, () => {})
  }, [])
  const agents = [
    ...BUILT_IN_AGENTS.map((id) => ({ id, name: agentName(id) })),
    ...registeredAgents().map((a) => ({ id: a.id, name: a.name })),
  ]
  const rules = doc?.rules ?? []
  const lab = build(agents, rules, (doc?.groups ?? []).map((g) => g.name), runs, events)
  const byId = new Map(lab.nodes.map((n) => [n.id, n]))
  const run = runs.find((r) => r.id === follows) ?? null
  const way = run ? follow(run, rules, events) : null
  const node = picked ? (byId.get(picked) ?? null) : null
  // With an agent picked, the rules that are not about it step back.
  const agentPicked = node?.kind === 'agent' ? node.ref! : run ? agentId(run) : null
  const dim = (n: LabNode) =>
    way ? !way.nodes.has(n.id) : agentPicked != null && n.kind === 'rule' && n.sub != null && !n.sub.split(', ').includes(agentPicked)

  const open = (n: LabNode) => {
    if (n.kind === 'agent') onGo('agents', n.ref)
    else if (n.kind === 'rule' || n.kind === 'limits') onGo(n.kind === 'rule' ? 'rules' : 'agents')
    else if (n.kind === 'outcome' && n.id !== ALONE && n.id !== BLOCKED) onGo('rules', 'people')
  }

  let side: ReactNode
  if (run) {
    side = (
      <>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">Following one request</p>
            <h2 translate="no" className="mt-1 font-bold text-ink">
              {requestTitle(run)}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
              <Pill tone={statusOf(run).tone}>{statusOf(run).label}</Pill>
              <span translate="no">{agentName(agentId(run))}</span>
              <span translate="no">{requestAmount(run) ?? ''}</span>
            </p>
          </div>
          <button type="button" aria-label="Stop following" onClick={() => onGo('lab')} className="pressable rounded-lg p-1 text-muted hover:text-ink">
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="mt-4 border-t border-line pt-4">
          <Trace run={run} events={events} />
        </div>
        <div className="mt-4 empty:hidden">
          <Chain run={run} runs={runs} onOpen={(id) => onGo('lab', id)} />
        </div>
        <TextLink onClick={() => onGo(run.status === 'awaiting_approval' ? 'home' : 'activity', run.id)} className="mt-4 text-sm">
          Open the request <ArrowRight className="size-4" aria-hidden />
        </TextLink>
      </>
    )
  } else if (node) {
    side = (
      <>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow">
              {node.kind === 'agent' ? 'Agent' : node.kind === 'rule' ? 'Rule' : node.kind === 'limits' ? 'Limits' : node.kind === 'end' ? 'End' : 'What becomes of it'}
            </p>
            <h2 translate={node.kind === 'rule' || node.kind === 'agent' ? 'no' : undefined} className="mt-1 font-bold text-ink">
              {node.label}
            </h2>
          </div>
          <button type="button" aria-label="Close" onClick={() => setPicked(null)} className="pressable rounded-lg p-1 text-muted hover:text-ink">
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">
          {node.kind === 'agent'
            ? 'It asks before it acts. Its request goes down the rules from the top; the first one that matches decides, and when none does, its own limits decide.'
            : node.kind === 'rule'
              ? node.quiet
                ? 'This rule is off or only observing: it decides nothing for now.'
                : 'When a request matches this rule, the rule decides and the ones under it are not tried.'
              : (WHAT[node.id] ?? 'The request waits in Decide for someone of this group.')}
        </p>
        <p className="mt-3 text-sm">
          <strong translate="no" className="tabular-nums">
            {node.count}
          </strong>{' '}
          <span className="text-muted">requests came through here</span>
        </p>
        {(node.kind === 'agent' || node.kind === 'rule' || node.kind === 'limits' || (node.kind === 'outcome' && node.id !== ALONE && node.id !== BLOCKED)) && (
          <Button className="mt-4" onClick={() => open(node)}>
            {node.kind === 'agent' ? 'Open the agent' : node.kind === 'rule' ? 'Open in Rules' : node.kind === 'limits' ? 'See the limits of each agent' : 'See the groups'}
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        )}
      </>
    )
  } else {
    side = (
      <>
        <p className="eyebrow">Follow a request</p>
        <p className="mt-1 text-sm text-muted">Pick one to light up the way it went, step by step.</p>
        {runs.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No requests yet.</p>
        ) : (
          <ul className="mt-2 -mx-2">
            {runs.slice(0, 10).map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => onGo('lab', r.id)}
                  className="pressable row flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm hover:bg-paper"
                >
                  <Pill tone={statusOf(r).tone}>{statusOf(r).label}</Pill>
                  <span translate={r.kind === 'request' ? 'no' : undefined} className="min-w-0 flex-1 truncate">
                    {requestTitle(r)}
                  </span>
                  <span translate="no" className="text-xs text-muted">
                    {when(r.created_at)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="eyebrow mt-5">How to read it</p>
        <ul className="mt-1 space-y-1 text-sm text-muted">
          <li>Left to right: who asks, the rules in order, what becomes of the request, how it ends.</li>
          <li>The number on a line is how many requests went that way.</li>
          <li>A dashed line goes on to the next rule when one does not match.</li>
          <li>Each agent works alone. Two connect when one request follows another.</li>
        </ul>
      </>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[84rem] py-7">
      <PageHeader title="Lab" lead="Everything between an agent and the money, as one picture. Click a part to see what it does; pick a request to follow it.">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onGo('agents')}>
            <Plus className="size-4" aria-hidden /> Agent
          </Button>
          <Button variant="primary" onClick={() => onGo('rules', 'templates')}>
            <Plus className="size-4" aria-hidden /> Rule
          </Button>
        </div>
      </PageHeader>

      <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <Sheet className="scroll-thin overflow-auto p-5">
          <div className="mb-3 grid text-xs font-bold text-muted" style={{
              width: lab.width,
              gridTemplateColumns: `${COLUMN.rules.x}px ${COLUMN.outcomes.x - COLUMN.rules.x}px ${COLUMN.ends.x - COLUMN.outcomes.x}px 1fr`,
            }}>
            <span>Who asks</span>
            <span>Rules, from the top</span>
            <span>What becomes of it</span>
            <span>How it ends</span>
          </div>
          <div className="relative" style={{ width: lab.width, height: lab.height }}>
            <svg width={lab.width} height={lab.height} className="absolute inset-0" aria-hidden>
              {lab.edges.map((e) => {
                const from = byId.get(e.from)
                const to = byId.get(e.to)
                if (!from || !to) return null
                const on = way ? way.edges.has(`${e.from}>${e.to}`) : false
                const faint = way ? !on : e.count === 0 && e.kind === 'flow'
                // The count sits where the line is alone: by its start, or by its end when many
                // lines leave the same node.
                const fans = e.from === LIMITS
                const x = fans ? to.x - 14 : from.x + from.w + 14
                const y = (fans ? to.y : from.y) + NODE.h / 2
                return (
                  <g key={`${e.from}>${e.to}`} opacity={faint ? 0.25 : 1}>
                    <path
                      d={wire(from, to)}
                      fill="none"
                      stroke={on ? 'var(--color-brand)' : 'var(--color-muted)'}
                      strokeWidth={on ? 3 : 1 + Math.min(3, Math.log2(e.count + 1))}
                      strokeDasharray={e.kind === 'next' ? '4 4' : undefined}
                      strokeLinecap="round"
                    />
                    {e.count > 0 && e.kind === 'flow' && !way && (
                      <text x={x} y={y - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--color-ink)">
                        {e.count}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
            {lab.nodes.map((n) => {
              const Icon = icon(n)
              const on = picked === n.id || (way?.nodes.has(n.id) ?? false)
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setPicked(n.id)}
                  aria-pressed={picked === n.id}
                  style={{ left: n.x, top: n.y, width: n.w, height: NODE.h }}
                  className={`pressable absolute flex items-center gap-2.5 rounded-xl border-2 bg-sheet px-3 text-left shadow-card transition-opacity duration-150 ${TONE[n.tone ?? 'neutral']} ${on ? 'ring-2 ring-brand' : ''} ${dim(n) ? 'opacity-30' : n.quiet ? 'opacity-60' : ''}`}
                >
                  <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span translate={n.kind === 'rule' || n.kind === 'agent' || n.id.startsWith('out:group:') ? 'no' : undefined} className="line-clamp-2 text-[0.8125rem] leading-tight font-bold text-ink">
                      {n.label}
                    </span>
                    {(n.sub || n.quiet) && (
                      <span className="block truncate text-xs text-muted">
                        {n.quiet ? 'Not deciding' : n.kind === 'rule' ? <span translate="no">{n.sub!.split(', ').map(agentName).join(', ')}</span> : n.sub}
                      </span>
                    )}
                  </span>
                  {n.count > 0 && (
                    <span translate="no" className="rounded-full bg-paper px-1.5 text-xs font-bold text-ink tabular-nums">
                      {n.count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </Sheet>
        <Sheet className="h-fit p-5">{side}</Sheet>
      </div>
    </div>
  )
}
