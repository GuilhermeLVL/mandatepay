import { describe, expect, it } from 'vitest'
import { setLang } from './i18n'
import { describeEvent, isFresh, money, spendDiff } from './lib'
import type { Decision, Mandate, SpendIntent } from './types'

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
    expect(rows.find((r) => r.label === 'Mandate total after this')?.requested).toBe('$740.00')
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
