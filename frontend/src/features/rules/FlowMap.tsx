import { ArrowRight, Bot, Flag, Gauge, Headset, ListChecks, ShoppingCart, Users, X } from 'lucide-react'
import { useState } from 'react'
import { BUILT_IN_AGENTS, agentName, registeredAgents } from '@/core/agents'
import { ALONE, ANYONE, BLOCKED, COLUMN, DONE, LIMITS, NODE, NOTHING, build, follow, type LabNode } from '@/core/lab'
import { agentId } from '@/core/lib'
import type { AuditEvent, Run } from '@/core/types'
import { useRouting } from '@/data/queries'
import { tr } from '@/i18n'
import { link } from '@/shell/route'
import { IconButton, Skeleton, TextLink, cx } from '@/ui'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

const TONE = {
  ok: 'border-mint/50',
  hold: 'border-gold-deep/70',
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

const KIND: Record<LabNode['kind'], string> = {
  agent: 'Agent',
  rule: 'Rule',
  limits: 'Limits',
  end: 'End',
  outcome: 'What becomes of it',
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

// The names of rules and agents are the owner's; the other nodes are words of this console.
const own = (n: LabNode) => n.kind === 'rule' || n.kind === 'agent' || n.id.startsWith('out:group:')

/** Where a part of the picture is changed, when it can be. */
function whereTo(node: LabNode): { href: string; onClick: ReturnType<typeof link>['onClick']; label: string } | null {
  if (node.kind === 'agent') return { ...link('agents', node.ref), label: 'Open the agent' }
  if (node.kind === 'rule') return { ...link('rules'), label: 'Open in Rules' }
  if (node.kind === 'limits') return { ...link('agents'), label: 'See the limits of each agent' }
  if (node.kind === 'outcome' && node.id !== ALONE && node.id !== BLOCKED) return { ...link('rules', 'people'), label: 'See the groups' }
  return null
}

/**
 * Everything between an agent and the money, as one picture: who asks, the rules in order,
 * what becomes of a request, how it ends. With `run`, the way that one request took is lit.
 */
export function FlowMap({ runs, events, run }: { runs: Run[]; events: AuditEvent[]; run?: Run }) {
  const routing = useRouting()
  const [picked, setPicked] = useState<string | null>(null)
  if (!routing.data) return <Skeleton className="h-64" />

  const agents = [
    ...BUILT_IN_AGENTS.map((id) => ({ id, name: agentName(id) })),
    ...registeredAgents().map((a) => ({ id: a.id, name: a.name })),
  ]
  const { rules, groups } = routing.data
  const lab = build(agents, rules, groups.map((g) => g.name), runs, events)
  const byId = new Map(lab.nodes.map((n) => [n.id, n]))
  const way = run ? follow(run, rules, events) : null
  const node = picked ? (byId.get(picked) ?? null) : null
  // With an agent picked, the rules that are not about it step back.
  const agentPicked = node?.kind === 'agent' ? node.ref! : run ? agentId(run) : null
  const dim = (n: LabNode) =>
    way
      ? !way.nodes.has(n.id)
      : agentPicked != null && n.kind === 'rule' && n.sub != null && !n.sub.split(', ').includes(agentPicked)
  const target = node ? whereTo(node) : null

  return (
    <div className="flex flex-col gap-4">
      <div className="scroll-thin overflow-auto" role="region" aria-label={tr('How requests flow')} tabIndex={0}>
        <div
          className="mb-3 grid text-xs font-bold text-muted"
          style={{
            width: lab.width,
            gridTemplateColumns: `${COLUMN.rules.x}px ${COLUMN.outcomes.x - COLUMN.rules.x}px ${COLUMN.ends.x - COLUMN.outcomes.x}px 1fr`,
          }}
        >
          <span>{tr('Who asks')}</span>
          <span>{tr('Rules, from the top')}</span>
          <span>{tr('What becomes of it')}</span>
          <span>{tr('How it ends')}</span>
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
                onClick={() => setPicked(picked === n.id ? null : n.id)}
                aria-pressed={picked === n.id}
                style={{ left: n.x, top: n.y, width: n.w, height: NODE.h }}
                className={cx(
                  'pressable absolute flex items-center gap-2.5 rounded-md border-2 bg-sheet px-3 text-left',
                  TONE[n.tone ?? 'neutral'],
                  on && 'ring-2 ring-brand',
                  // Dimmed, and still readable: at less than this the text fails contrast.
                  dim(n) ? 'border-dashed opacity-60' : n.quiet && 'opacity-60',
                )}
              >
                <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span translate={own(n) ? 'no' : undefined} className="line-clamp-2 text-xs leading-tight font-bold">
                    {n.kind === 'agent' ? n.label : tr(n.label)}
                  </span>
                  {(n.sub || n.quiet) && (
                    <span className="block truncate text-xs text-muted">
                      {n.quiet ? (
                        tr('Not deciding')
                      ) : n.kind === 'rule' ? (
                        <span translate="no">{n.sub!.split(', ').map(agentName).join(', ')}</span>
                      ) : (
                        tr(n.sub!)
                      )}
                    </span>
                  )}
                </span>
                {n.count > 0 && (
                  <span translate="no" className="tabular rounded-full bg-paper px-1.5 text-xs font-bold">
                    {n.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {node ? (
        <div className="rounded-md border border-line bg-wash px-4 py-3" aria-live="polite">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-muted">{tr(KIND[node.kind])}</p>
              <p translate={own(node) ? 'no' : undefined} className="font-bold wrap-anywhere">
                {node.kind === 'agent' ? node.label : tr(node.label)}
              </p>
            </div>
            <IconButton label={tr('Close')} onClick={() => setPicked(null)}>
              <X className="size-4" aria-hidden />
            </IconButton>
          </div>
          <p className="mt-1 max-w-prose text-sm text-muted">
            {tr(
              node.kind === 'agent'
                ? 'It asks before it acts. Its request goes down the rules from the top; the first one that matches decides, and when none does, its own limits decide.'
                : node.kind === 'rule'
                  ? node.quiet
                    ? 'This rule is off or only observing: it decides nothing for now.'
                    : 'When a request matches this rule, the rule decides and the ones under it are not tried.'
                  : (WHAT[node.id] ?? 'The request waits in Decide for someone of this group.'),
            )}
          </p>
          <p className="mt-2 text-sm">
            <strong translate="no" className="tabular">
              {node.count}
            </strong>{' '}
            <span className="text-muted">{tr('requests came through here')}</span>
          </p>
          {target && (
            <TextLink href={target.href} onClick={target.onClick} className="mt-2 text-sm">
              {tr(target.label)} <ArrowRight className="size-4" aria-hidden />
            </TextLink>
          )}
        </div>
      ) : (
        <ul className="flex max-w-prose list-disc flex-col gap-1 pl-5 text-sm text-muted">
          <li>{tr('Left to right: who asks, the rules in order, what becomes of the request, how it ends.')}</li>
          <li>{tr('The number on a line is how many requests went that way.')}</li>
          <li>{tr('A dashed line goes on to the next rule when one does not match.')}</li>
          <li>{tr('Each agent works alone. Two connect when one request follows another.')}</li>
        </ul>
      )}
    </div>
  )
}
