import { describe, expect, it } from 'vitest'
import { setLang } from '../i18n'
import { describeEvent, isFresh, money, sameAmountBefore, spendDiff, statusOf, when } from './lib'
import type { Decision, Mandate, Run, SpendIntent } from './types'

// Formats depend on the interface language; these tests are about the English ones.
setLang('en')

const mandate = {
  allowed_merchants: ['datafeed', 'cloudhost'],
  auto_approve_below: '20',
  max_per_transaction: '300',
  daily_budget: '400',
  total_budget: '1000',
  price_tolerance_pct: '5',
} as Mandate

const intent = { merchant_id: 'cloudhost', amount: '240.00', currency: 'USD' } as SpendIntent

const decision = (failed: string[], quoted: string | null = '240.00'): Decision => ({
  verdict: failed.length ? 'REVIEW' : 'ALLOW',
  rules: failed.map((rule) => ({ rule, outcome: 'REVIEW', message: '' })),
  quoted_amount: quoted,
  spent_today: '100',
  spent_total: '500',
  merchant_purchases_last_hour: 0,
  decided_at: '2026-10-06T12:00:00Z',
})

describe('money', () => {
  it('formats decimal strings', () => expect(money('1240.5')).toBe('$1,240.50'))
})

describe('spendDiff', () => {
  it('flags only the limits whose rule failed', () => {
    const rows = spendDiff(intent, decision(['auto_approve_threshold']), mandate)
    expect(rows.filter((r) => !r.ok).map((r) => r.label)).toEqual(['Auto-approve limit'])
  })

  it('projects budgets including this purchase', () => {
    const rows = spendDiff(intent, decision([]), mandate)
    expect(rows.find((r) => r.label === 'Spent today after this')?.requested).toBe('$340.00')
    expect(rows.find((r) => r.label === 'Budget total after this')?.requested).toBe('$740.00')
  })

  it('omits the listed price row when there is no trusted quote', () => {
    const labels = spendDiff(intent, decision([], null), mandate).map((r) => r.label)
    expect(labels).not.toContain('Listed price')
  })
})

describe('isFresh', () => {
  const now = Date.parse('2026-10-06T12:00:10Z')
  it('is true only inside the window', () => {
    expect(isFresh('2026-10-06T12:00:09Z', 2500, now)).toBe(true)
    expect(isFresh('2026-10-06T12:00:01Z', 2500, now)).toBe(false)
    expect(isFresh(undefined, 2500, now)).toBe(false)
  })
})

describe('describeEvent', () => {
  it('counts failed rules in a blocked decision', () => {
    const event = {
      type: 'risk_decision',
      payload: {
        verdict: 'DENY',
        rules: [{ outcome: 'DENY' }, { outcome: 'REVIEW' }, { outcome: 'ALLOW' }],
      },
    }
    expect(describeEvent(event as never)).toEqual({
      title: 'The rules blocked it: 2 rules failed',
      tone: 'stop',
    })
  })
})

describe('how a request is named and labelled', () => {
  const base = { id: 'r', created_at: '', task: 't', mandate_id: 'm' } as Run

  it('keeps Blocked for the rules and says Rejected when a person said no', () => {
    expect(statusOf({ ...base, status: 'denied' }).label).toBe('Blocked')
    expect(statusOf({ ...base, status: 'denied', reason: 'Rejected by ana. Too high' }).label).toBe(
      'Rejected',
    )
    expect(statusOf({ ...base, status: 'paid' }).label).toBe('Paid')
  })

  it('shows the day for anything that is not from today', () => {
    const now = new Date('2026-10-07T12:00:00')
    expect(when('2026-10-07T09:05:00', now)).toMatch(/^0?9:05/)
    expect(when('2026-10-06T09:05:00', now)).toMatch(/6/)
    expect(when('2026-10-06T09:05:00', now)).not.toBe(when('2026-10-07T09:05:00', now))
  })

  it('notices the same amount already approved for the same party', () => {
    const related = [
      { run_id: 'a', at: '2026-10-07T09:00:00Z', amount: '240.00', outcome: 'Approved' },
      { run_id: 'b', at: '2026-10-07T08:00:00Z', amount: '499.00', outcome: 'Blocked' },
    ]
    expect(sameAmountBefore(related, 'r', '240')).toEqual({ at: '2026-10-07T09:00:00Z' })
    expect(sameAmountBefore(related, 'r', '499')).toBeNull()
    expect(sameAmountBefore(related, 'a', '240')).toBeNull()
    expect(sameAmountBefore(related, 'r', null)).toBeNull()
  })
})
