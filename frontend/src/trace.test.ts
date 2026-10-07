import { describe, expect, it } from 'vitest'
import { exact as es } from './i18n/es'
import { exact as pt } from './i18n/pt-BR'
import { TRACE_LABELS, steps, summary } from './trace'
import type { AuditEvent, Run } from './types'

const run = { id: 'r', status: 'completed', created_at: '2026-10-07T10:00:00Z', task: 't', mandate_id: '', scenario: null, kind: 'request' } as Run
let seq = 0
const at = (seconds: number, type: string, payload: Record<string, unknown> = {}, id = 'r'): AuditEvent => ({
  seq: (seq += 1), run_id: id, type, ts: new Date(Date.UTC(2026, 9, 7, 10, 0, seconds)).toISOString(), payload, prev_hash: '', hash: '',
})

describe('trace', () => {
  it('lists the steps of one request in order, with the time between them', () => {
    const events = [
      at(0, 'run_started'),
      at(1, 'request_decided', { verdict: 'REVIEW', reasons: ['Too much.', 'No recipient.'] }),
      at(1, 'approval_requested'),
      at(1, 'run_started', {}, 'other'),
      at(61, 'request_reviewed', { approved: true, approver: 'ana', note: 'ok' }),
      at(62, 'run_finished', { status: 'completed', reason: 'Approved by ana.' }),
    ]
    const list = steps(run, events)
    expect(list.map((s) => s.type)).toEqual(['run_started', 'request_decided', 'approval_requested', 'request_reviewed', 'run_finished'])
    expect(list.map((s) => s.sincePrevious)).toEqual([0, 1000, 0, 60000, 1000])
    expect(list[3]).toMatchObject({ level: 'ok', sinceStart: 61000 })
    expect(list[3].facts).toEqual([['By', 'ana'], ['Answer', 'approved', true], ['Note', 'ok']])
    expect(list[1].facts).toEqual([['Verdict', 'Needs approval', true], ['Why', 'Too much. No recipient.', true]])
    expect(list[4].facts[0]).toEqual(['Status', 'Done', true])
    const sum = summary(run, list)
    expect(sum).toMatchObject({ total: 62000, waited: 60000, failed: false, cost: null })
  })

  it('marks what failed and adds up what the agent says it cost', () => {
    const traced = { ...run, usage: { model: 'm-1', input_tokens: 900, output_tokens: 100, cost: '0.02' }, outcome: { executed: false, error: 'bank refused', usage: { cost: '0.01' } } } as Run
    const list = steps(traced, [at(0, 'run_started'), at(1, 'request_outcome', { executed: false, error: 'bank refused' })])
    expect(list[1]).toMatchObject({ level: 'error' })
    expect(list[1].facts).toEqual([['Carried out', 'no', true], ['Error', 'bank refused']])
    const sum = summary(traced, list)
    expect(sum.failed).toBe(true)
    expect(sum.cost).toBeCloseTo(0.03)
    expect(sum).toMatchObject({ tokens: 1000, model: 'm-1' })
  })

  it('shows a rejection, a return and a refusal by the rules as stops', () => {
    const list = steps(run, [
      at(0, 'rule_applied', { verdict: 'DENY', rule: { name: 'Never' } }),
      at(1, 'request_reviewed', { approved: false, returned: true, approver: 'bo', note: 'fix the amount' }),
      at(2, 'run_finished', { status: 'denied' }),
    ])
    expect(list.map((s) => s.level)).toEqual(['stop', 'stop', 'stop'])
    expect(list[1].facts).toContainEqual(['Answer', 'sent back', true])
    expect(list[0].facts).toEqual([['Verdict', 'Never allowed', true], ['Rule', 'Never']])
  })

  it('names every kind of step in the three languages', () => {
    for (const label of TRACE_LABELS) {
      expect(pt[label], label).toBeTruthy()
      expect(es[label], label).toBeTruthy()
    }
  })
})
