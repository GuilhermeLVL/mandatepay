import { describe, expect, it } from 'vitest'
import { ALONE, ANYONE, BLOCKED, DONE, LIMITS, NOTHING, build, decidedBy, follow } from './lab'
import type { AuditEvent, RoutingRule, Run } from './types'

const AGENTS = [
  { id: 'support', name: 'Support agent' },
  { id: 'buyer', name: 'Buying agent' },
  { id: 'payables', name: 'Accounts payable agent' },
]
const rule = (id: string, then: RoutingRule['then'], group?: string, more: Partial<RoutingRule> = {}): RoutingRule => ({
  id,
  name: `Rule ${id}`,
  enabled: true,
  then,
  when: {},
  match: { all: [{ field: 'agent', op: 'is', value: 'payables' }] },
  route: group ? [{ group, approvals: 1 }] : [],
  ...more,
})
const RULES = [rule('r1', 'deny'), rule('r2', 'review', 'Finance'), rule('r3', 'review', undefined, { observe: true })]

let n = 0
function ask(status: Run['status'], more: Partial<Run> = {}): Run {
  n += 1
  return { id: `run-${n}`, status, created_at: '2026-10-07T10:00:00Z', task: 't', mandate_id: '', scenario: null, kind: 'request', agent: 'payables', ...more }
}
const applied = (run: Run, id: string): AuditEvent => ({
  seq: 0, run_id: run.id, type: 'rule_applied', ts: run.created_at, payload: { rule: { id, name: id }, verdict: 'REVIEW' }, prev_hash: '', hash: '',
})

describe('lab', () => {
  it('lays out who asks, the rules in order with the limits under them, and what becomes of a request', () => {
    const lab = build(AGENTS, RULES, ['Finance', 'Managers'], [], [])
    const at = (id: string) => lab.nodes.find((x) => x.id === id)!
    expect(lab.nodes.filter((x) => x.kind === 'agent').map((x) => x.ref)).toEqual(['support', 'buyer', 'payables'])
    expect(at('rule:r1').y).toBeLessThan(at('rule:r2').y)
    expect(at(LIMITS).y).toBeGreaterThan(at('rule:r3').y)
    expect(at('rule:r3').quiet).toBe(true)
    expect(at('rule:r1').sub).toBe('payables')
    expect(lab.nodes.filter((x) => x.kind === 'outcome').map((x) => x.id)).toEqual([ALONE, 'out:group:Finance', 'out:group:Managers', ANYONE, BLOCKED])
    const to = (from: string) => lab.edges.filter((e) => e.from === from && e.kind === 'flow').map((e) => e.to)
    expect(to('rule:r1')).toEqual([BLOCKED])
    expect(to('rule:r2')).toEqual(['out:group:Finance'])
    expect(to('rule:r3')).toEqual([ANYONE])
    expect(to(LIMITS)).toEqual([ALONE, ANYONE, BLOCKED])
    expect(lab.edges.find((e) => e.from === 'rule:r3' && e.kind === 'next')!.to).toBe(LIMITS)
    // Every line joins two nodes that exist.
    const ids = new Set(lab.nodes.map((x) => x.id))
    for (const e of lab.edges) expect(ids.has(e.from) && ids.has(e.to), `${e.from}>${e.to}`).toBe(true)
  })

  it('counts the requests that took each way', () => {
    const alone = ask('completed')
    const refused = ask('denied')
    const sent = ask('completed', { approvals: [{ approved: true, approver: 'ana' }], routing: { verdict: 'REVIEW', rule: { id: 'r2', name: 'x' }, route: [{ group: 'Finance', approvals: 1 }] } })
    const buying: Run = { ...ask('paid'), kind: undefined, agent: undefined }
    const lab = build(AGENTS, RULES, ['Finance'], [alone, refused, sent, buying], [applied(refused, 'r1'), applied(sent, 'r2')])
    const edge = (from: string, to: string) => lab.edges.find((e) => e.from === from && e.to === to)!.count
    expect(edge('agent:payables', 'rule:r1')).toBe(3)
    expect(edge('agent:buyer', 'rule:r1')).toBe(1)
    expect(edge('rule:r1', BLOCKED)).toBe(1)
    expect(edge('rule:r2', 'out:group:Finance')).toBe(1)
    expect(edge(LIMITS, ALONE)).toBe(2)
    expect(edge('out:group:Finance', DONE)).toBe(1)
    expect(edge(BLOCKED, NOTHING)).toBe(1)
    expect(lab.nodes.find((x) => x.id === DONE)!.count).toBe(3)
  })

  it('follows one request down the rules to the one that decided', () => {
    const sent = ask('awaiting_approval', { routing: { verdict: 'REVIEW', rule: { id: 'r2', name: 'x' }, route: [{ group: 'Finance', approvals: 1 }] } })
    const way = follow(sent, RULES, [applied(sent, 'r2')])
    expect([...way.nodes]).toEqual(['agent:payables', 'rule:r1', 'rule:r2', 'out:group:Finance'])
    expect(way.edges.has('rule:r1>rule:r2')).toBe(true)
    // One that no rule decided goes past all of them to the limits.
    const alone = ask('completed')
    expect([...follow(alone, RULES, []).nodes]).toEqual(['agent:payables', 'rule:r1', 'rule:r2', 'rule:r3', LIMITS, ALONE, DONE])
  })

  it('reads the deciding rule as the last one applied', () => {
    const run = ask('denied')
    expect(decidedBy([applied(run, 'r2'), applied(run, 'r1')]).get(run.id)).toBe('r1')
  })
})
