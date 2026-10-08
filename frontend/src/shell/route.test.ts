import { describe, expect, it } from 'vitest'
import { format, parse } from './route'

describe('addresses', () => {
  it('opens the start page when there is nothing after the #', () => {
    expect(parse('')).toEqual({ landing: true, section: 'decide', parts: [] })
    expect(parse('#')).toMatchObject({ landing: true })
  })

  it('reads a section, an id and a view of it', () => {
    expect(parse('#/decide')).toEqual({ landing: false, section: 'decide', parts: [] })
    expect(parse('#/history/run_1/path')).toEqual({ landing: false, section: 'history', parts: ['run_1', 'path'] })
    expect(parse('#/agents/buyer/test')).toMatchObject({ section: 'agents', parts: ['buyer', 'test'] })
  })

  it('opens what is waiting for an address it does not know', () => {
    expect(parse('#/nowhere/at/all')).toEqual({ landing: false, section: 'decide', parts: [] })
  })

  it('writes what it reads', () => {
    for (const hash of ['#/decide', '#/history/run_1/path', '#/rules/people', '#/guide/paypal', '#/_kit']) {
      const route = parse(hash)
      expect(format(route.section, ...route.parts)).toBe(hash)
    }
  })

  it('keeps an id with a slash or a space in one piece', () => {
    const hash = format('agents', 'contas a pagar/2')
    expect(hash).toBe('#/agents/contas%20a%20pagar%2F2')
    expect(parse(hash).parts).toEqual(['contas a pagar/2'])
  })

  it('does not break on an address that is not valid', () => {
    expect(parse('#/history/%E0%A4%A').parts).toEqual(['%E0%A4%A'])
  })
})

describe('addresses of the old console', () => {
  const cases: [string, string][] = [
    ['#console', '#/decide'],
    ['#console/inbox/run_1', '#/decide/run_1'],
    ['#console/activity', '#/history'],
    ['#console/activity/run_1', '#/history/run_1'],
    ['#console/activity/analysis', '#/history/insights'],
    ['#console/run/run_1', '#/history/run_1'],
    ['#console/audit', '#/history/log'],
    ['#console/lab', '#/rules/map'],
    ['#console/lab/run_1', '#/history/run_1/path'],
    ['#console/test', '#/agents'],
    ['#console/test/support', '#/agents/support/test'],
    ['#console/rules/buyer', '#/rules/buyer'],
    ['#console/agents/payables', '#/agents/payables'],
    ['#console/setup', '#/settings'],
    ['#console/learn/paypal', '#/guide/paypal'],
    ['#console/what', '#/decide'],
  ]
  it.each(cases)('%s opens %s', (old, now) => {
    const route = parse(old)
    expect(route.landing).toBe(false)
    expect(format(route.section, ...route.parts)).toBe(now)
  })
})
