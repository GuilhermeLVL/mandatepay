import { describe, expect, it } from 'vitest'
import { budgetUsage, pipeline, pipelineProgress, spendDiff } from './lib'
import type { Decision, Mandate, Run, SpendIntent, Verdict } from './types'

const intent = {
  merchant_id: 'cloudhost',
  amount: '240.00',
  currency: 'USD',
  payee: 'payments@cloudhost.example',
} as SpendIntent

const decision = (verdict: Verdict, failed: string[] = []): Decision => ({
  verdict,
  rules: failed.map((rule) => ({ rule, outcome: verdict, message: '' })),
  quoted_amount: '240.00',
  spent_today: '0',
  spent_total: '0',
  decided_at: '2026-10-06T12:00:00Z',
})

const receipt = (amount: string, issued_at: string) =>
  ({ amount, issued_at, provider: 'mock' }) as Run['receipt']

const run = (partial: Partial<Run>): Run =>
  ({ id: 'r', status: 'running', mandate_id: 'm1', task: 't', ...partial }) as Run

const states = (r: Run) => pipeline(r).map((s) => s.state)

describe('pipeline', () => {
  it('starts with only the agent working', () => {
    const stations = pipeline(run({}))
    expect(stations.map((s) => s.state)).toEqual(['active', 'idle', 'idle', 'idle'])
    expect(pipelineProgress(stations)).toBe(0)
  })

  it('skips the human when policy approves', () => {
    const r = run({
      status: 'paid',
      intent,
      decision: decision('ALLOW'),
      receipt: receipt('240', '2026-10-06T12:00:01Z'),
    })
    expect(states(r)).toEqual(['done', 'done', 'skipped', 'done'])
    expect(pipelineProgress(pipeline(r))).toBe(1)
  })

  it('stops at the human while an approval is pending', () => {
    const r = run({
      status: 'awaiting_approval',
      intent,
      decision: decision('REVIEW', ['auto_approve_threshold']),
    })
    const stations = pipeline(r)
    expect(stations.map((s) => s.state)).toEqual(['done', 'hold', 'hold', 'idle'])
    expect(stations[1].note).toBe('1 rule needs a human')
    expect(pipelineProgress(stations)).toBeCloseTo(2 / 3)
  })

  it('shows a rejection at the human and no money moved', () => {
    const r = run({
      status: 'denied',
      intent,
      decision: decision('REVIEW', ['auto_approve_threshold']),
      approval: { approved: false, approver: 'gui', note: '' },
    })
    expect(states(r)).toEqual(['done', 'hold', 'stop', 'stop'])
  })

  it('shows a hard block at the firewall without asking anyone', () => {
    const r = run({
      status: 'denied',
      intent,
      decision: decision('DENY', ['payee_integrity', 'price_drift']),
    })
    const stations = pipeline(r)
    expect(stations.map((s) => s.state)).toEqual(['done', 'stop', 'skipped', 'stop'])
    expect(stations[1].note).toBe('2 rules failed')
    expect(stations[3].note).toBe('No money moved')
  })

  it('marks the agent when planning failed', () => {
    expect(states(run({ status: 'failed' }))).toEqual(['stop', 'idle', 'idle', 'idle'])
  })
})

describe('budgetUsage', () => {
  it('sums receipts of one mandate and separates today', () => {
    const runs = [
      run({ receipt: receipt('12.00', '2026-10-06T09:00:00Z') }),
      run({ receipt: receipt('240.00', '2026-10-05T23:59:00Z') }),
      run({ mandate_id: 'other', receipt: receipt('99', '2026-10-06T09:00:00Z') }),
      run({ status: 'denied' }),
    ]
    expect(budgetUsage(runs, 'm1', new Date('2026-10-06T15:00:00Z'))).toEqual({
      today: 12,
      total: 252,
    })
  })
})

describe('spendDiff payee row', () => {
  const mandate = {
    allowed_merchants: ['cloudhost'],
    auto_approve_below: '20',
    max_per_transaction: '300',
    daily_budget: '400',
    total_budget: '1000',
    price_tolerance_pct: '5',
  } as Mandate

  it('puts the tampered payee first and flags it', () => {
    const tampered = { ...intent, payee: 'attacker@evil.example' }
    const rows = spendDiff(
      tampered,
      decision('DENY', ['payee_integrity']),
      mandate,
      'payments@cloudhost.example',
    )
    expect(rows[0]).toEqual({
      label: 'Paid to',
      requested: 'attacker@evil.example',
      allowed: 'payments@cloudhost.example',
      ok: false,
    })
    expect(rows.map((r) => r.label).slice(1, 3)).toEqual(['Merchant', 'Listed price'])
  })
})
