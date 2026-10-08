import { describe, expect, it } from 'vitest'
import { operations } from './ops'
import type { AuditEvent, Run } from './types'

let seq = 0
const at = (run: Run, seconds: number, type: string, payload: Record<string, unknown> = {}): AuditEvent => ({
  seq: (seq += 1), run_id: run.id, type, ts: new Date(Date.UTC(2026, 9, 7, 10, 0, seconds)).toISOString(), payload, prev_hash: '', hash: '',
})
const ask = (id: string, status: Run['status'], more: Record<string, unknown> = {}): Run =>
  ({ id, status, created_at: `2026-10-07T10:00:0${id.length}Z`, task: 't', mandate_id: '', scenario: null, kind: 'request', agent: 'payables', ...more }) as Run

describe('operations', () => {
  it('says how each agent is running: failures, the usual time, and the cost it reports', () => {
    const quick = ask('a', 'completed', { usage: { cost: '0.02', input_tokens: 500, output_tokens: 50 } })
    const slow = ask('bb', 'completed', { usage: { cost: '0.04' }, outcome: { executed: false, error: 'bank refused' } })
    const open = ask('ccc', 'awaiting_approval')
    const buying = { ...ask('dddd', 'failed'), kind: undefined, agent: undefined, reason: 'No model.' } as Run
    const events = [
      at(quick, 0, 'run_started'), at(quick, 2, 'run_finished', { status: 'completed' }),
      at(slow, 0, 'run_started'), at(slow, 10, 'run_finished', { status: 'completed' }), at(slow, 12, 'request_outcome', { executed: false, error: 'bank refused' }),
      at(open, 0, 'run_started'), at(open, 5, 'approval_requested'),
      at(buying, 0, 'run_started'), at(buying, 1, 'run_failed', { error: 'No model.' }),
    ]
    const ops = operations([quick, slow, open, buying], events)
    const payables = ops.agents.find((a) => a.agent === 'payables')!
    // The one still waiting is not part of the usual time.
    expect(payables).toMatchObject({ total: 3, failed: 1, typical: 7000, tokens: 550 })
    expect(payables.cost).toBeCloseTo(0.06)
    expect(ops.agents.find((a) => a.agent === 'buyer')).toMatchObject({ total: 1, failed: 1, cost: null })
    expect(ops.failures.map((f) => [f.run.id, f.where, f.error])).toEqual([
      ['dddd', 'The request failed', 'No model.'],
      ['bb', 'The agent reported what it did', 'bank refused'],
    ])
  })

  it('lists the requests whose message was written to steer the agent', () => {
    const clean = ask('a', 'completed')
    const steered = ask('bb', 'awaiting_approval')
    const ops = operations([clean, steered], [
      at(clean, 0, 'request_decided', { signals: [] }),
      at(steered, 0, 'request_decided', { signals: ['hidden_text'] }),
    ])
    expect(ops.steered).toEqual([steered])
  })
})
