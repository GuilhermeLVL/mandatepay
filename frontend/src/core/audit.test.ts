// Flaws found by an audit of the logic, each kept as the case that showed it.
import { describe, expect, it } from 'vitest'
import { byAgent, currenciesOf, exceptions, flow, inCurrency, pareto, pathOf, span, waits } from './analysis'
import { agentsOf } from './conditions'
import { setLang, tr } from '../i18n'
import { build, follow } from './lab'
import { money, sameAmountBefore, when } from './lib'
import { operations } from './ops'
import { TEMPLATES, lacks, rulesOf } from './templates'
import type { AuditEvent, RoutingRule, Run } from './types'

let n = 0
const run = (over: Partial<Run>): Run => ({
  id: `run_${++n}`,
  status: 'completed',
  created_at: '2026-10-01T10:00:00+00:00',
  task: 't',
  mandate_id: '',
  scenario: null,
  kind: 'request',
  agent: 'payables',
  ...over,
})
let seq = 0
const ev = (run_id: string, type: string, ts: string, payload: Record<string, unknown> = {}): AuditEvent => ({
  seq: ++seq,
  run_id,
  type,
  ts,
  payload,
  prev_hash: '',
  hash: '',
})

describe('what the analysis counts', () => {
  it('times the answer to a request of a registered agent', () => {
    const r = run({ status: 'denied', decided_by: 'ana', approvals: [{ approved: false, approver: 'ana' }], reason: 'Rejected by ana.' })
    const events = [
      ev(r.id, 'approval_requested', '2026-10-01T10:00:00+00:00'),
      ev(r.id, 'request_reviewed', '2026-10-01T12:00:00+00:00', { approved: false, approver: 'ana' }),
    ]
    const w = waits([r], events)
    expect(w.answered).toBe(1)
    expect(w.median).toBe(2 * 3_600_000)
  })

  it('does not call a request that was replaced, sent back or left unanswered a rejection', () => {
    const old = run({ status: 'denied', decided_by: 'ana', superseded_by: 'run_new', reason: 'Replaced by a new request (run_new).' })
    const back = run({ status: 'denied', returned: true, decided_by: 'ana', approvals: [{ approved: false, approver: 'ana' }], reason: 'Sent back by ana: fix' })
    const late = run({ status: 'denied', decided_by: 'timeout', approvals: [{ approved: false, approver: 'timeout' }], reason: 'Rejected by timeout. No answer in 24 hours.' })
    expect(pathOf(old)).toBe('replaced')
    expect(pathOf(back)).toBe('returned')
    expect(pathOf(late)).toBe('expired')
    // A replaced request is the same piece of work as its copy: it is in no count.
    expect(flow([old, back, late]).map((s) => s.path)).toEqual(['returned', 'expired'])
  })

  it('counts one piece of work sent again and approved once', () => {
    const old = run({ status: 'denied', decided_by: 'ana', superseded_by: 'copy' })
    const copy = run({ id: 'copy', rerun_of: old.id, decided_by: 'bob', approvals: [{ approved: true, approver: 'bob' }] })
    const line = byAgent([old, copy]).find((a) => a.agent === 'payables')!
    expect(line.approvedShare).toBe(1)
    expect(line.total).toBe(1)
  })

  it('counts the amount approved, not the amount asked', () => {
    const r = run({ amount: '100', approved_amount: '60', decided_by: 'ana', approvals: [{ approved: true, approver: 'ana' }], counterparty: 'acme' })
    expect(flow([r])[0].amount).toBe(60)
    expect(pareto([r])[0].amount).toBe(60)
  })

  it('does not count as paid what the agent then failed to carry out', () => {
    const r = run({ amount: '500', decided_by: 'rules', counterparty: 'acme', outcome: { executed: false, error: 'bank refused' } })
    expect(pareto([r])).toEqual([])
  })

  it('does not call a request a failure because a notice could not be sent', () => {
    const r = run({ decided_by: 'ana', approvals: [{ approved: true, approver: 'ana' }] })
    const events = [
      ev(r.id, 'run_started', '2026-10-01T10:00:00+00:00'),
      ev(r.id, 'approval_requested', '2026-10-01T10:00:01+00:00'),
      ev(r.id, 'notification_failed', '2026-10-01T10:00:02+00:00'),
      ev(r.id, 'request_reviewed', '2026-10-01T10:05:00+00:00', { approved: true, approver: 'ana' }),
      ev(r.id, 'run_finished', '2026-10-01T10:05:00+00:00', { status: 'completed' }),
    ]
    const ops = operations([r], events)
    expect(ops.failures).toEqual([])
    expect(ops.agents[0].failed).toBe(0)
  })

  it('finds an amount far from the usual when the usual never varies', () => {
    const usual = Array.from({ length: 9 }, (_, i) =>
      run({ amount: '49.00', decided_by: 'rules', counterparty: `c${i}`, created_at: `2026-10-0${i + 1}T10:00:00+00:00` }),
    )
    const huge = run({ amount: '490000.00', decided_by: 'rules', counterparty: 'x' })
    expect(exceptions([...usual, huge], {}).some((x) => x.run.id === huge.id && x.kind === 'far from the usual')).toBe(true)
    // And finds nothing odd when every amount is the same.
    expect(exceptions(usual, {}).filter((x) => x.kind === 'far from the usual')).toEqual([])
  })

  it('tests an amount against the limits of its own agent only', () => {
    const mine = run({ agent: 'payables', amount: '95', decided_by: 'rules' })
    const other = run({ agent: 'expenses', amount: '95', decided_by: 'rules' })
    const found = exceptions([mine, other], { payables: [100], expenses: [5000] })
    expect(found.filter((x) => x.kind === 'under a limit').map((x) => x.run.id)).toEqual([mine.id])
  })

  it('never adds money of two currencies into one figure', () => {
    const usd = run({ amount: '100', currency: 'USD', decided_by: 'rules' })
    const brl = [run({ amount: '900', currency: 'BRL', decided_by: 'rules' }), run({ amount: '50', currency: 'BRL', decided_by: 'rules' })]
    const draft = run({ action: 'draft', decided_by: 'rules' })
    const all = [usd, ...brl, draft]
    expect(currenciesOf(all)).toEqual(['BRL', 'USD'])
    const shown = inCurrency(all, 'BRL')
    expect(shown).toHaveLength(3)
    expect(flow(shown)[0].amount).toBe(950)
  })

  it('does not round 59.5 minutes up to "60 min"', () => {
    expect(span(3_570_000)).toBe('1 h')
  })
})

describe('the graph of the Lab', () => {
  it('draws every line a forwarded request is said to follow', () => {
    const rules: RoutingRule[] = [
      { id: 'r1', name: 'Big', enabled: true, then: 'review', route: [{ group: 'leads', approvals: 1 }], when: {} },
    ]
    const r = run({
      decided_by: 'bob',
      approvals: [{ approved: true, approver: 'bob' }],
      routing: { verdict: 'REVIEW', rule: { id: 'r1', name: 'Big' }, route: [{ group: 'finance', approvals: 1 }] },
    })
    const events = [ev(r.id, 'rule_applied', '2026-10-01T10:00:00+00:00', { rule: { id: 'r1' }, verdict: 'REVIEW' })]
    const lab = build([{ id: 'payables', name: 'P' }], rules, ['leads', 'finance'], [r], events)
    const drawn = new Set(lab.edges.map((e) => `${e.from}>${e.to}`))
    const way = follow(r, rules, events)
    expect([...way.edges].filter((e) => !drawn.has(e))).toEqual([])
    const out = lab.edges.filter((e) => e.from === 'rule:r1' && e.kind === 'flow').reduce((a, e) => a + e.count, 0)
    expect(out).toBe(lab.nodes.find((x) => x.id === 'rule:r1')!.count)
  })
})

describe('rules', () => {
  it('never turns a template for two people into a rule for one', () => {
    const writeOff = TEMPLATES.find((x) => x.rules.some((r) => r.approvals === 2 && r.then === 'review'))!
    const alone = [{ name: 'finance', members: ['ana'] }]
    const asks = rulesOf(writeOff, alone, (s) => s).filter((r) => r.then === 'review')
    expect(Math.max(...asks.map((r) => r.route[0].approvals))).toBe(2)
    expect(lacks(writeOff, alone)).toBe(2)
    expect(lacks(writeOff, [])).toBe(2)
    expect(lacks(writeOff, [{ name: 'finance', members: ['ana', 'bia'] }])).toBeNull()
  })

  it('does not list a rule that leaves an agent out as being about that agent', () => {
    const rule = { when: {}, match: { all: [{ field: 'agent', op: 'is_not' as const, value: 'buyer' }] } }
    expect(agentsOf(rule, ['support', 'buyer', 'payables'])).toEqual(['support', 'payables'])
  })

})

describe('what is shown', () => {
  it('says the year of a date in another year', () => {
    expect(when('2027-10-07T12:00:00Z', new Date('2026-10-07T12:00:00Z'))).toMatch(/27/)
  })

  it('sees the same amount that went through alone before as a twin', () => {
    const related = [{ run_id: 'a', at: '2026-10-01T10:00:00+00:00', action: 'money_out', amount: '100.00', outcome: 'allowed' }]
    expect(sameAmountBefore(related, 'b', '100')).not.toBeNull()
  })

  it('never shows an amount as another amount', () => {
    setLang('en')
    expect(money('999999999.9999', 'BRL')).toContain('999,999,999.9999')
    expect(money('0.01', 'JPY')).toContain('0.01')
    expect(money('1840.00')).toBe('$1,840.00')
    expect(money('0.000001')).toBe('$0.000001')
    // A figure worked out here is rounded as usual.
    expect(money(100 / 3)).toBe('$33.33')
    expect(money(0)).toBe('$0.00')
  })

  it('puts the reasons the server writes in the language of the page', () => {
    setLang('pt-BR')
    try {
      expect(tr('Sent back by ana: The invoice number is missing')).toBe('Devolvido por ana: The invoice number is missing')
      expect(tr('Replaced by a new request (run_ab12).')).toBe('Substituído por um novo pedido (run_ab12).')
      expect(tr('Rejected by ana.silva. falta o pedido')).toBe('Rejeitado por ana.silva. falta o pedido')
      expect(tr('Approved by ana for 60 USD instead of 100 USD.')).toBe('Aprovado por ana para 60 USD em vez de 100 USD.')
      expect(tr('Approved by ana.silva.')).toBe('Aprovado por ana.silva.')
    } finally {
      setLang('en')
    }
  })
})
