import { describe, expect, it } from 'vitest'
import { configChanges } from './changes'
import type { AuditEvent } from './types'

let seq = 0
const event = (type: string, payload: Record<string, unknown>): AuditEvent => ({
  seq: ++seq,
  run_id: null,
  type,
  ts: `2026-10-07T10:00:${String(seq).padStart(2, '0')}Z`,
  payload,
  prev_hash: '',
  hash: '',
})
const rule = (name: string, enabled = true, then = 'review') => ({ name, enabled, then })

describe('configChanges', () => {
  it('says what a save of the rules changed, by name, newest first', () => {
    const events = [
      event('run_started', {}),
      event('routing_changed', {
        by: 'ana',
        rules: [rule('A'), rule('B')],
        groups: { Finance: ['ana'] },
        customers: 3,
      }),
      event('routing_changed', {
        by: 'gui',
        rules: [rule('A', false), rule('C'), rule('B', true, 'deny')],
        groups: { Finance: ['ana', 'gui'], Legal: [] },
        customers: 4,
      }),
    ]
    const [latest, first] = configChanges(events)
    expect(first.details).toEqual([])
    expect(latest.by).toBe('gui')
    expect(latest.customers).toEqual([3, 4])
    expect(latest.details).toEqual([
      { what: 'rule', verb: 'off', name: 'A' },
      { what: 'rule', verb: 'added', name: 'C' },
      { what: 'rule', verb: 'changed', name: 'B' },
      { what: 'group', verb: 'changed', name: 'Finance' },
      { what: 'group', verb: 'added', name: 'Legal' },
    ])
  })

  it('names removed rules and groups', () => {
    const events = [
      event('routing_changed', { rules: [rule('A')], groups: { Finance: [] }, customers: 1 }),
      event('routing_changed', { rules: [], groups: {}, customers: 1 }),
    ]
    expect(configChanges(events)[0].details).toEqual([
      { what: 'rule', verb: 'removed', name: 'A' },
      { what: 'group', verb: 'removed', name: 'Finance' },
    ])
    expect(configChanges(events)[0].customers).toBeNull()
  })

  it('is not fooled by names that exist on every object', () => {
    const events = [
      event('constructor', {}),
      event('toString', {}),
      event('routing_changed', { rules: [], groups: {}, customers: 0 }),
      event('routing_changed', {
        rules: [rule('constructor')],
        groups: { toString: ['ana'], constructor: [] },
        customers: 0,
      }),
    ]
    const changes = configChanges(events)
    expect(changes.map((c) => c.kind)).toEqual(['rules', 'rules'])
    expect(changes[0].details).toEqual([
      { what: 'rule', verb: 'added', name: 'constructor' },
      { what: 'group', verb: 'added', name: 'toString' },
      { what: 'group', verb: 'added', name: 'constructor' },
    ])
  })

  it('keeps the other kinds of change and compares nothing across a restart', () => {
    const events = [
      event('routing_changed', { rules: [rule('A')], groups: {}, customers: 0 }),
      event('guard_policy_changed', { auto_refund_below: '35' }),
      event('key_created', { name: 'ci', by: 'ana' }),
      event('demo_reset', {}),
      event('routing_changed', { rules: [rule('Z')], groups: {}, customers: 0 }),
    ]
    const changes = configChanges(events)
    expect(changes.map((c) => c.kind)).toEqual(['rules', 'reset', 'key_created', 'limits', 'rules'])
    expect(changes[0].details).toEqual([])
    expect(changes[2]).toMatchObject({ name: 'ci', by: 'ana' })
  })
})
