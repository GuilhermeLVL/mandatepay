// The whole harness as one graph: who asks, the rules a request goes down, what can become of
// it, and how many requests took each way. Worked out from the rules, the requests and the log;
// the page only draws it.
import { pathOf, type Path } from './analysis'
import { agentsOf } from './conditions'
import { agentId, routeOf } from './lib'
import type { AuditEvent, RoutingRule, Run } from './types'

export type NodeKind = 'agent' | 'rule' | 'limits' | 'outcome' | 'end'
export interface LabNode {
  id: string
  kind: NodeKind
  label: string
  // A second line: what the node does, or how it stands.
  sub?: string
  x: number
  y: number
  w: number
  // How many requests came through it.
  count: number
  tone?: 'ok' | 'hold' | 'stop' | 'neutral'
  // A rule that is off or only observing decides nothing.
  quiet?: boolean
  // The rule's place in the list, or the agent's id.
  ref?: string
}
export interface LabEdge {
  from: string
  to: string
  count: number
  // 'next': on to the following rule when this one does not match.
  kind: 'flow' | 'next'
}
export interface Lab {
  nodes: LabNode[]
  edges: LabEdge[]
  width: number
  height: number
}

export const NODE = { h: 60, gap: 14 }
// Where each column starts and how wide its nodes are. Rules get the room: their names are long.
export const COLUMN = {
  agents: { x: 0, w: 190 },
  rules: { x: 260, w: 240 },
  outcomes: { x: 580, w: 190 },
  ends: { x: 830, w: 150 },
}

export const ALONE = 'out:alone'
export const ANYONE = 'out:anyone'
export const BLOCKED = 'out:blocked'
export const DONE = 'end:done'
export const NOTHING = 'end:nothing'
export const LIMITS = 'limits'
const groupNode = (name: string) => `out:group:${name}`
const ruleNode = (rule: RoutingRule, index: number) => `rule:${rule.id ?? index}`
const agentNode = (id: string) => `agent:${id}`

/** The rule that decided each request, from the log: the last one applied to it. */
export function decidedBy(events: AuditEvent[]): Map<string, string> {
  const by = new Map<string, string>()
  for (const e of events) {
    const id = (e.payload as { rule?: { id?: string } }).rule?.id
    if (e.type === 'rule_applied' && e.run_id && id) by.set(e.run_id, id)
  }
  return by
}

/** Where a request stood after the rules and limits: alone, with people, or blocked. */
function outcomeOf(run: Run): string | null {
  const path: Path = pathOf(run)
  if (path === 'alone') return ALONE
  if (path === 'blocked') return BLOCKED
  if (path === 'approved' || path === 'rejected' || path === 'returned' || path === 'expired' || path === 'waiting') {
    const group = routeOf(run)[0]?.group
    return group ? groupNode(group) : ANYONE
  }
  return null
}

const endOf = (run: Run): string | null => {
  const path = pathOf(run)
  if (path === 'alone' || path === 'approved') return DONE
  if (path === 'rejected' || path === 'returned' || path === 'expired' || path === 'blocked') return NOTHING
  return null
}

/** The graph of the harness, laid out in four columns, with what went through each part. */
export function build(
  agents: { id: string; name: string; sub?: string }[],
  rules: RoutingRule[],
  groups: string[],
  runs: Run[],
  events: AuditEvent[],
): Lab {
  const every = agents.map((a) => a.id)
  const decided = decidedBy(events)
  const nodes: LabNode[] = []
  const edges: LabEdge[] = []
  const step = NODE.h + NODE.gap
  const tally = new Map<string, number>()
  const bump = (from: string, to: string) => tally.set(`${from}>${to}`, (tally.get(`${from}>${to}`) ?? 0) + 1)
  const through = new Map<string, number>()
  const seen = (id: string) => through.set(id, (through.get(id) ?? 0) + 1)

  const ids = rules.map(ruleNode)
  const entry = ids[0] ?? LIMITS
  // A request sent again is counted as its copy.
  runs = runs.filter((r) => pathOf(r) !== 'replaced')
  for (const run of runs) {
    const agent = agentNode(agentId(run))
    const out = outcomeOf(run)
    const end = endOf(run)
    const rule = decided.get(run.id)
    const at = rule ? ids[rules.findIndex((r) => r.id === rule)] : undefined
    const stop = at ?? LIMITS
    seen(agent)
    bump(agent, entry)
    seen(stop)
    if (out) {
      seen(out)
      bump(stop, out)
      if (end) {
        seen(end)
        bump(out, end)
      }
    }
  }
  const count = (from: string, to: string) => tally.get(`${from}>${to}`) ?? 0

  agents.forEach((a, i) => {
    nodes.push({ id: agentNode(a.id), kind: 'agent', label: a.name, sub: a.sub, x: COLUMN.agents.x, w: COLUMN.agents.w, y: i * step, count: through.get(agentNode(a.id)) ?? 0, ref: a.id })
    edges.push({ from: agentNode(a.id), to: entry, count: count(agentNode(a.id), entry), kind: 'flow' })
  })

  // The groups a rule sends to, then every other group there is.
  // And any group a request was handed to that is no longer on the list.
  const held = runs.flatMap((r) => routeOf(r).slice(0, 1).map((s) => s.group))
  const named = [...new Set([...rules.flatMap((r) => (r.then === 'review' ? r.route.slice(0, 1).map((s) => s.group) : [])), ...groups, ...held])]
  const outcomes: [string, string, LabNode['tone']][] = [
    [ALONE, 'Goes through alone', 'ok'],
    ...named.map((g): [string, string, LabNode['tone']] => [groupNode(g), g, 'hold']),
    [ANYONE, 'Any person decides', 'hold'],
    [BLOCKED, 'Blocked', 'stop'],
  ]

  rules.forEach((rule, i) => {
    const id = ids[i]
    const quiet = !rule.enabled || Boolean(rule.observe)
    const about = agentsOf(rule, every)
    nodes.push({
      id,
      kind: 'rule',
      label: rule.name,
      sub: about.length === every.length ? undefined : about.join(', '),
      x: COLUMN.rules.x,
      w: COLUMN.rules.w,
      y: i * step,
      count: through.get(id) ?? 0,
      tone: rule.then === 'allow' ? 'ok' : rule.then === 'deny' ? 'stop' : 'hold',
      quiet,
      ref: String(i),
    })
    edges.push({ from: id, to: ids[i + 1] ?? LIMITS, count: 0, kind: 'next' })
    const to =
      rule.then === 'allow' ? ALONE : rule.then === 'deny' ? BLOCKED : rule.route[0] ? groupNode(rule.route[0].group) : ANYONE
    edges.push({ from: id, to, count: count(id, to), kind: 'flow' })
  })
  nodes.push({ id: LIMITS, kind: 'limits', label: 'Limits of the agent', sub: 'when no rule decides', x: COLUMN.rules.x, w: COLUMN.rules.w, y: rules.length * step, count: through.get(LIMITS) ?? 0 })
  for (const to of [ALONE, ANYONE, BLOCKED]) edges.push({ from: LIMITS, to, count: count(LIMITS, to), kind: 'flow' })

  outcomes.forEach(([id, label, tone], i) => {
    nodes.push({ id, kind: 'outcome', label, x: COLUMN.outcomes.x, w: COLUMN.outcomes.w, y: i * step, count: through.get(id) ?? 0, tone })
    if (id === ALONE) edges.push({ from: id, to: DONE, count: count(id, DONE), kind: 'flow' })
    else if (id === BLOCKED) edges.push({ from: id, to: NOTHING, count: count(id, NOTHING), kind: 'flow' })
    else {
      edges.push({ from: id, to: DONE, count: count(id, DONE), kind: 'flow' })
      edges.push({ from: id, to: NOTHING, count: count(id, NOTHING), kind: 'flow' })
    }
  })
  nodes.push({ id: DONE, kind: 'end', label: 'It is carried out', x: COLUMN.ends.x, w: COLUMN.ends.w, y: 0, count: through.get(DONE) ?? 0, tone: 'ok' })
  nodes.push({ id: NOTHING, kind: 'end', label: 'Nothing happens', x: COLUMN.ends.x, w: COLUMN.ends.w, y: (outcomes.length - 1) * step, count: through.get(NOTHING) ?? 0, tone: 'stop' })

  // A request does not always end where its rule points: a person can hand it to another group,
  // and a copy keeps the route of the request it came from. Those ways are drawn too, so the
  // lines out of a rule add up to what came into it.
  const drawn = new Set(edges.map((e) => `${e.from}>${e.to}`))
  const there = new Set(nodes.map((x) => x.id))
  for (const [pair, n] of tally) {
    const [from, to] = pair.split('>')
    if (!drawn.has(pair) && there.has(from) && there.has(to)) edges.push({ from, to, count: n, kind: 'flow' })
  }

  const rows = Math.max(agents.length, rules.length + 1, outcomes.length)
  return { nodes, edges, width: COLUMN.ends.x + COLUMN.ends.w, height: rows * step - NODE.gap }
}

/** The way one request went through the graph: the nodes it touched and the lines between them. */
export function follow(run: Run, rules: RoutingRule[], events: AuditEvent[]): { nodes: Set<string>; edges: Set<string> } {
  const ids = rules.map(ruleNode)
  const rule = decidedBy(events.filter((e) => e.run_id === run.id)).get(run.id)
  const at = rule ? rules.findIndex((r) => r.id === rule) : -1
  // Down the list to the rule that decided, or past every rule to the limits.
  const walked = at >= 0 ? ids.slice(0, at + 1) : [...ids, LIMITS]
  const way = [agentNode(agentId(run)), ...walked]
  const out = outcomeOf(run)
  if (out) way.push(out)
  const end = endOf(run)
  if (out && end) way.push(end)
  const edges = new Set<string>()
  for (let i = 1; i < way.length; i += 1) edges.add(`${way[i - 1]}>${way[i]}`)
  return { nodes: new Set(way), edges }
}
