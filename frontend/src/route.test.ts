import { describe, expect, it } from 'vitest'
import { provenance } from './lib'
import { format, parse } from './route'
import type { Run } from './types'

describe('route', () => {
  it('reads the start page, the console and a screen inside it', () => {
    expect(parse('')).toEqual({ console: false, view: 'home', id: null })
    expect(parse('#console')).toEqual({ console: true, view: 'home', id: null })
    expect(parse('#console/run/run_1')).toEqual({ console: true, view: 'run', id: 'run_1' })
    expect(parse('#console/learn/paypal')).toEqual({ console: true, view: 'learn', id: 'paypal' })
  })

  it('opens the inbox for an address it does not know', () => {
    expect(parse('#console/nowhere')).toEqual({ console: true, view: 'home', id: null })
    expect(parse('#console/approvals')).toEqual({ console: true, view: 'home', id: null })
  })

  it('opens one request inside the inbox', () => {
    expect(format('home', 'run_1')).toBe('#console/inbox/run_1')
    expect(parse('#console/inbox/run_1')).toEqual({ console: true, view: 'home', id: 'run_1' })
  })

  it('writes addresses it can read back', () => {
    expect(format('home')).toBe('#console')
    expect(parse(format('run', 'run 1/x'))).toEqual({ console: true, view: 'run', id: 'run 1/x' })
  })
})

describe('provenance', () => {
  const base = { id: 'r', status: 'paid', created_at: '', task: '', mandate_id: 'm' } as Run

  it('says who wrote the request', () => {
    expect(provenance({ ...base, scenario: 'auto_approve' }, '').agent).toBe('script')
    expect(provenance({ ...base, scenario: null, custom: {} }, '').agent).toBe('hand')
    expect(provenance({ ...base, scenario: null }, '').agent).toBe('model')
  })

  it('gives the PayPal id of a sandbox payment and none for a simulated one', () => {
    const receipt = { provider: 'paypal', provider_payment_id: 'ABC' } as Run['receipt']
    expect(provenance({ ...base, scenario: null, receipt }, '')).toMatchObject({
      paypal: 'sandbox',
      reference: 'ABC',
    })
    const mock = { provider: 'mock', provider_payment_id: 'x' } as Run['receipt']
    expect(provenance({ ...base, scenario: null, receipt: mock }, '').paypal).toBe('simulated')
    expect(provenance({ ...base, scenario: null }, '').paypal).toBe('none')
  })

  it('counts a support order as real only when the sandbox is connected', () => {
    const run = {
      ...base,
      kind: 'toolkit',
      scenario: null,
      results: [{ tool: 'create_order', why: '', outcome: 'executed', reasons: [] }],
    } as Run
    expect(provenance(run, 'sandbox orders, simulated disputes and invoices').paypal).toBe('sandbox')
    expect(provenance(run, 'simulated').paypal).toBe('simulated')
    expect(provenance({ ...run, results: [] }, 'simulated').paypal).toBe('none')
  })
})
