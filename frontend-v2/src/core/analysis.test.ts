import { describe, expect, it } from 'vitest'
import {
  aloneShare,
  amountOf,
  benford,
  byAgent,
  exceptions,
  flow,
  heat,
  median,
  modifiedZ,
  pareto,
  pathOf,
  percentile,
  rulesReport,
  sample,
  span,
  waits,
  within,
} from './analysis'
import type { AuditEvent, Run } from './types'

const NOW = new Date('2026-10-07T12:00:00Z').getTime()
const ago = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString()

let n = 0
function buy(amount: string, status: Run['status'], more: Partial<Run> = {}): Run {
  n += 1
  return {
    id: `run-${n}`,
    status,
    created_at: ago(n),
    task: 'buy',
    mandate_id: 'm1',
    scenario: null,
    intent: { amount, currency: 'USD', payee: 'pay@cloudhost.example', merchant_id: 'cloudhost' } as Run['intent'],
    ...more,
  }
}
const approved = { approval: { approved: true, approver: 'Ana', note: '' } }
const rejected = { approval: { approved: false, approver: 'Ana', note: '' } }

function event(run: Run, type: string, payload: Record<string, unknown>, hours: number): AuditEvent {
  return { seq: 0, run_id: run.id, type, ts: ago(hours), payload, prev_hash: '', hash: '' }
}

describe('analysis', () => {
  it('names the path a request took', () => {
    expect(pathOf(buy('10', 'paid'))).toBe('alone')
    expect(pathOf(buy('10', 'paid', approved))).toBe('approved')
    expect(pathOf(buy('10', 'denied', rejected))).toBe('rejected')
    expect(pathOf(buy('10', 'denied'))).toBe('blocked')
    expect(pathOf(buy('10', 'awaiting_approval'))).toBe('waiting')
    expect(pathOf(buy('10', 'failed'))).toBe('failed')
  })

  it('reads the amount of either agent, and none where no money moves', () => {
    expect(amountOf(buy('12.50', 'paid'))).toBe(12.5)
    expect(amountOf({ ...buy('1', 'completed'), kind: 'toolkit', intent: undefined, amount: '40' })).toBe(40)
    expect(amountOf({ ...buy('1', 'completed'), kind: 'toolkit', intent: undefined, amount: null })).toBeNull()
  })

  it('counts requests and money by path, and the share nobody looked at', () => {
    const runs = [buy('10', 'paid'), buy('30', 'paid'), buy('100', 'paid', approved), buy('5', 'denied'), buy('7', 'awaiting_approval')]
    expect(flow(runs)).toEqual([
      { path: 'alone', count: 2, amount: 40 },
      { path: 'approved', count: 1, amount: 100 },
      { path: 'waiting', count: 1, amount: 7 },
      { path: 'blocked', count: 1, amount: 5 },
    ])
    // Two of the four that have an answer: the one waiting is not counted either way.
    expect(aloneShare(runs)).toBe(0.5)
    expect(aloneShare([buy('7', 'awaiting_approval')])).toBeNull()
  })

  it('keeps to a period and to an agent', () => {
    const recent = { ...buy('1', 'paid'), created_at: ago(24) }
    const old = { ...buy('1', 'paid'), created_at: ago(24 * 40) }
    const support: Run = { ...buy('1', 'completed'), kind: 'toolkit', created_at: ago(2) }
    expect(within([recent, old, support], 30, null, NOW)).toEqual([recent, support])
    expect(within([recent, old, support], null, 'buyer', NOW)).toEqual([recent, old])
    expect(within([recent, old, support], 7, 'support', NOW)).toEqual([support])
  })

  it('says how often people approve what a rule stopped', () => {
    const a = buy('10', 'paid', approved)
    const b = buy('10', 'paid', approved)
    const c = buy('10', 'denied', rejected)
    const d = buy('10', 'awaiting_approval')
    const e = buy('10', 'denied')
    const rule = { id: 'r1', name: 'Large purchases' }
    const events = [
      ...[a, b, c, d].map((run) => event(run, 'rule_applied', { verdict: 'REVIEW', rule }, 1)),
      // The same rule seen twice on one request counts once.
      event(a, 'rule_applied', { verdict: 'REVIEW', rule }, 1),
      event(e, 'rule_applied', { verdict: 'DENY', rule: { id: 'r2', name: 'Never' } }, 1),
      // A rule that only observed decided nothing.
      event(e, 'rule_observed', { would: 'REVIEW', rule }, 1),
    ]
    const [first, second] = rulesReport([a, b, c, d, e], events)
    expect(first).toMatchObject({ id: 'r1', stopped: 4, approved: 2, rejected: 1, waiting: 1, denied: 0 })
    expect(first.reversed).toBeCloseTo(2 / 3)
    expect(second).toMatchObject({ id: 'r2', stopped: 0, denied: 1, reversed: null })
  })

  it('measures the wait from the question to the last answer', () => {
    const quick = buy('10', 'paid', approved)
    const slow = buy('10', 'paid', approved)
    const open = buy('10', 'awaiting_approval')
    const events = [
      event(quick, 'approval_requested', {}, 10),
      event(quick, 'human_decision', {}, 9),
      event(slow, 'approval_requested', {}, 30),
      event(slow, 'approval_recorded', {}, 20),
      event(slow, 'tool_call_reviewed', {}, 6),
      event(open, 'approval_requested', {}, 5),
    ]
    const result = waits([quick, slow, open], events, NOW)
    expect(result.answered).toBe(2)
    expect(result.median).toBe(3_600_000)
    expect(result.p90).toBe(24 * 3_600_000)
    expect(result.oldest).toMatchObject({ run: open, ms: 5 * 3_600_000 })
    expect(result.ages.map((a) => a.count)).toEqual([0, 0, 1, 0])
  })

  it('finds a percentile and a median', () => {
    expect(percentile([], 0.5)).toBeNull()
    expect(percentile([5, 1, 3], 0.5)).toBe(3)
    expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.9)).toBe(9)
    expect(median([4, 1, 3, 2])).toBe(2.5)
  })

  it('ranks who received the money, with the running share', () => {
    const other = { payee: 'ops@tools.example', merchant_id: 'tools', currency: 'USD' }
    const runs = [
      buy('60', 'paid'),
      buy('20', 'paid', approved),
      buy('20', 'paid', { intent: { ...other, amount: '20' } as Run['intent'] }),
      // Money that did not go through is not received by anyone.
      buy('500', 'denied'),
    ]
    expect(pareto(runs)).toEqual([
      { party: 'pay@cloudhost.example', amount: 80, count: 2, cumulative: 0.8 },
      { party: 'ops@tools.example', amount: 20, count: 1, cumulative: 1 },
    ])
  })

  it('points at a repeat, an amount under a limit and one far from the usual', () => {
    const usual = [20, 21, 22, 23, 24, 25, 26, 27].map((a) => buy(String(a), 'paid'))
    const first = { ...buy('95', 'paid'), created_at: ago(48) }
    const again = { ...buy('95', 'paid'), created_at: ago(2) }
    const huge = { ...buy('4000', 'paid'), created_at: ago(1) }
    const found = exceptions([...usual, first, again, huge], { buyer: [100, 5000] })
    const of = (kind: string) => found.filter((x) => x.kind === kind).map((x) => x.run.id)
    expect(of('twice')).toEqual([again.id])
    expect(found.find((x) => x.kind === 'twice')?.against).toBe(first.id)
    expect(of('under a limit').sort()).toEqual([first.id, again.id].sort())
    expect(of('far from the usual')).toContain(huge.id)
    // With too few amounts there is no "usual" to be far from.
    expect(modifiedZ(4000, [20, 21, 4000])).toBeNull()
    expect(modifiedZ(5, [5, 5, 5, 5, 5, 5, 5, 5])).toBeNull()
  })

  it('sets the agents side by side', () => {
    const support: Run = { ...buy('1', 'completed'), kind: 'toolkit', intent: undefined, amount: '40' }
    const [s, b] = byAgent([support, buy('10', 'paid'), buy('30', 'paid', approved), buy('5', 'denied', rejected)])
    expect(s).toMatchObject({ agent: 'support', total: 1, alone: 1, approvedShare: null, average: 40 })
    expect(b).toMatchObject({ agent: 'buyer', total: 3, approvedShare: 0.5, average: 15 })
    expect(b.alone).toBeCloseTo(1 / 3)
  })

  it('lays requests on a week of hours', () => {
    const at = new Date(2026, 9, 7, 15, 30)
    const grid = heat([{ ...buy('1', 'paid'), created_at: at.toISOString() }])
    // 7 October 2026 is a Wednesday: the third row, Monday first.
    expect(grid[2][15]).toBe(1)
    expect(grid.flat().reduce((a, b) => a + b, 0)).toBe(1)
  })

  it('draws an audit sample by amount, the same one every time', () => {
    const runs = [10, 10, 10, 10, 960].map((a) => buy(String(a), 'paid'))
    const reviewed = buy('5000', 'paid', approved)
    const drawn = sample([...runs, reviewed], 2)
    expect(drawn.total).toBe(1000)
    expect(drawn.interval).toBe(500)
    // Both middle units fall in the large request: it is taken once, and nothing reviewed is.
    expect(drawn.picked.map((r) => amountOf(r))).toEqual([960])
    expect(sample([...runs, reviewed], 2)).toEqual(drawn)
    expect(sample([reviewed], 3).picked).toEqual([])
  })

  it('compares first digits with Benford only when there is enough to compare', () => {
    expect(benford([buy('10', 'paid')])).toBeNull()
    const many = Array.from({ length: 120 }, (_, i) => buy(String(i < 60 ? 100 + i : 0.5 + i), 'paid'))
    const digits = benford(many)!
    expect(digits).toHaveLength(9)
    expect(digits[0].expected).toBeCloseTo(0.301, 3)
    expect(digits.reduce((a, d) => a + d.share, 0)).toBeCloseTo(1)
    expect(digits.reduce((a, d) => a + d.expected, 0)).toBeCloseTo(1)
  })

  it('writes a length of time in the unit that fits', () => {
    expect(span(20_000)).toBe('20 s')
    expect(span(5 * 60_000)).toBe('5 min')
    expect(span(3 * 3_600_000)).toBe('3 h')
    expect(span(2 * 86_400_000)).toBe('2 d')
  })
})
