import { describe, expect, it } from 'vitest'
import type { RoutingRule } from './types'
import {
  outranked,
  BUILT_IN,
  agentsOf,
  blank,
  bounded,
  fromLegacy,
  list,
  suppliedByRequest,
  toMatch,
  toRows,
  withOp,
  type Row,
} from './conditions'

describe('conditions', () => {
  it('reads the fixed conditions of an older rule as tests', () => {
    const tests = fromLegacy({
      actions: ['money_out'],
      amount_min: '100',
      tiers: ['premium', 'enterprise'],
      tenure_months_max: 3,
      known_customer: false,
      has_signals: true,
    })
    expect(tests).toEqual([
      { field: 'action', op: 'is', value: 'money_out' },
      { field: 'amount', op: 'gte', value: '100' },
      { field: 'customer.tier', op: 'in', value: ['premium', 'enterprise'] },
      { field: 'customer.months', op: 'lte', value: 3 },
      { field: 'customer.known', op: 'is', value: false },
      { field: 'signals', op: 'is', value: true },
    ])
  })

  it('shows older conditions and the tree together, and says when a rule is too deep for the form', () => {
    const flat = toRows({
      when: { amount_max: '50' },
      match: {
        all: [
          { field: 'fields.team', op: 'is', value: 'marketing' },
          { any: [{ field: 'time.hour', op: 'lt', value: 8 }, { field: 'time.hour', op: 'gt', value: 19 }] },
        ],
      },
    })
    expect(flat.deep).toBe(false)
    expect(flat.rows).toEqual([
      { field: 'amount', op: 'lte', value: '50' },
      { field: 'fields.team', op: 'is', value: 'marketing' },
      { any: [{ field: 'time.hour', op: 'lt', value: 8 }, { field: 'time.hour', op: 'gt', value: 19 }] },
    ])
    const deep = toRows({
      when: {},
      match: { any: [{ all: [{ field: 'amount', op: 'gt', value: '1' }] }, { field: 'signals', op: 'is', value: true }] },
    })
    expect(deep.deep).toBe(true)
  })

  it('sends only the lines that say something', () => {
    const rows: Row[] = [
      { field: 'amount', op: 'gte', value: '' },
      { field: 'customer.months', op: 'lte', value: '3' },
      { any: [{ field: 'recipient', op: 'ends_with', value: '@client.com' }, { field: 'recipient', op: 'is', value: '' }] },
      { any: [] },
      { field: 'fields.team', op: 'exists', value: true },
    ]
    expect(toMatch(rows)).toEqual({
      all: [
        { field: 'customer.months', op: 'lte', value: 3 },
        { field: 'recipient', op: 'ends_with', value: '@client.com' },
        { field: 'fields.team', op: 'exists', value: true },
      ],
    })
    expect(toMatch([{ field: 'amount', op: 'gte', value: '' }])).toBeNull()
  })

  it('reshapes the value when the operator changes', () => {
    const one = { field: 'recipient', op: 'is' as const, value: 'a@x.com, b@x.com' }
    expect(withOp(one, 'in').value).toEqual(['a@x.com', 'b@x.com'])
    expect(withOp({ ...one, op: 'in', value: ['a', 'b'] }, 'is').value).toBe('a')
    expect(withOp(one, 'exists').value).toBe(true)
    expect(list(' a ,, b ')).toEqual(['a', 'b'])
  })

  it('starts a test with the first operator of its field', () => {
    expect(blank('amount', BUILT_IN)).toEqual({ field: 'amount', op: 'gte', value: '' })
    expect(blank('signals', BUILT_IN)).toEqual({ field: 'signals', op: 'is', value: true })
    expect(blank('fields.team', BUILT_IN)).toEqual({ field: 'fields.team', op: 'is', value: '' })
  })

  it('tells which agents a rule is about', () => {
    expect(agentsOf({ when: { actions: ['money_out'] }, match: null })).toEqual(['support'])
    expect(agentsOf({ when: { actions: ['payment'] }, match: null })).toEqual(['buyer'])
    expect(agentsOf({ when: {}, match: { field: 'signals', op: 'is', value: true } })).toEqual([
      'support',
      'buyer',
    ])
    expect(
      agentsOf({ when: {}, match: { all: [{ field: 'action', op: 'in', value: ['payment', 'ledger'] }] } }),
    ).toEqual(['support', 'buyer'])
    // Naming the agent wins over what the action suggests.
    expect(
      agentsOf({ when: { actions: ['money_out'] }, match: { field: 'agent', op: 'is', value: 'buyer' } }),
    ).toEqual(['buyer'])
  })

  it('finds the fields a request supplies for itself, inside groups too', () => {
    const rows: Row[] = [
      { field: 'amount', op: 'lte', value: '10' },
      { any: [{ field: 'fields.vip', op: 'is', value: 'yes' }, { field: 'signals', op: 'is', value: false }] },
      { field: 'fields.vip', op: 'exists', value: true },
      { field: 'fields.team', op: 'is', value: 'x' },
    ]
    expect(suppliedByRequest(rows)).toEqual(['fields.vip', 'fields.team'])
    expect(suppliedByRequest([rows[0]])).toEqual([])
  })

  it('knows when an exception is bounded: an action and a cap, on lines that must hold', () => {
    const action = { field: 'action', op: 'is' as const, value: 'money_out' }
    const cap = { field: 'amount', op: 'lte' as const, value: '100' }
    expect(bounded([action, cap])).toBe(true)
    expect(bounded([action])).toBe(false)
    expect(bounded([action, { any: [cap, { field: 'signals', op: 'is', value: false }] }])).toBe(false)
    expect(bounded([action, { ...cap, value: '' }])).toBe(false)
  })
})

describe('outranked', () => {
  const rule = (then: RoutingRule['then'], from: string | null, approvals = 1, more: Partial<RoutingRule> = {}) =>
    ({
      name: `${then} from ${from}`,
      enabled: true,
      then,
      route: then === 'review' ? [{ group: 'Finance', approvals }] : [],
      when: { actions: ['money_out'], amount_min: from },
      ...more,
    }) as RoutingRule

  it('names the stricter rule a broad one would answer for', () => {
    const two = rule('review', '1000', 2)
    expect(outranked(rule('review', '100'), [two])).toEqual([two])
    expect(outranked(rule('review', '100'), [rule('deny', '5000')])).toHaveLength(1)
  })

  it('says nothing when the rule below asks for no more, or is about something else', () => {
    expect(outranked(rule('review', '100', 2), [rule('review', '1000', 2)])).toEqual([])
    const invoices = rule('review', '1000', 2, { when: { actions: ['customer_facing'], amount_min: '1000' } })
    expect(outranked(rule('review', '100'), [invoices])).toEqual([])
    const small = rule('review', null, 2, { when: { actions: ['money_out'], amount_max: '50' } })
    expect(outranked(rule('review', '100'), [small])).toEqual([])
  })

  it('says nothing of a rule that only observes, is off, or has other conditions', () => {
    const two = rule('review', '1000', 2)
    expect(outranked(rule('review', '100', 1, { observe: true }), [two])).toEqual([])
    expect(outranked(rule('review', '100', 1, { enabled: false }), [two])).toEqual([])
    const tiered = rule('review', '100', 1, { when: { actions: ['money_out'], amount_min: '100', tiers: ['premium'] } })
    expect(outranked(tiered, [two])).toEqual([])
    expect(outranked(rule('review', '100'), [{ ...two, observe: true }])).toEqual([])
  })
})
