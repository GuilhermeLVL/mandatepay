import { describe, expect, it } from 'vitest'
import { isTest, type Node, type Test } from './conditions'
import { exact as pt } from '@/i18n/phrases.pt-BR'
import { PACKS, PACK_TEXTS, PEOPLE_NEEDED, PROFILE_IDS, PROFILES, aloneBelow, packRules, times, usual, type LadderName } from './packs'
import { TEMPLATES } from './templates'

const GROUPS = [
  { name: 'Support', members: ['ana'] },
  { name: 'Finance', members: ['bia', 'leo'] },
]
const ANSWERS = { ticket: 80, currency: 'usd', group: 'Support' }
const same = (text: string) => text
const named: LadderName = (key, v) => `${key}:${v.from}:${v.to}:${v.currency}:${v.months}`

const leaves = (node: Node): Test[] => (isTest(node) ? [node] : ('all' in node ? node.all : node.any).flatMap(leaves))

describe('packs', () => {
  it('names only templates that exist, once each', () => {
    const known = new Set(TEMPLATES.map((x) => x.id))
    for (const pack of PACKS) {
      expect(pack.templates.filter((id) => !known.has(id))).toEqual([])
      expect(new Set(pack.templates).size).toBe(pack.templates.length)
    }
  })

  it.each(PACKS.flatMap((pack) => PROFILE_IDS.map((profile) => [pack.id, profile] as const)))(
    '%s, %s: every rule stops or refuses, observes and is marked as a template',
    (id, profile) => {
      const pack = PACKS.find((x) => x.id === id)!
      const rules = packRules(pack, profile, ANSWERS, GROUPS, same, named)
      expect(rules.length).toBeGreaterThan(0)
      for (const rule of rules) {
        expect(rule.then).not.toBe('allow')
        expect(rule.observe).toBe(true)
        expect(rule.origin).toBe('template')
        expect(rule.match).toBeTruthy()
      }
      expect(new Set(rules.map((rule) => rule.name)).size).toBe(rules.length)
    },
  )

  it('sizes the ladder from a usual sale and names the currency on every amount', () => {
    const [two, one, other, newcomer] = packRules(PACKS[0], 'careful', ANSWERS, GROUPS, same, named)
    expect(two.name).toBe('pair:80:160:USD:3')
    expect(leaves(two.match!)).toContainEqual({ field: 'amount', op: 'gte', value: '160' })
    expect(leaves(one.match!)).toEqual([
      { field: 'action', op: 'is', value: 'money_out' },
      { field: 'currency', op: 'is', value: 'USD' },
      { field: 'amount', op: 'gte', value: '80' },
      { field: 'amount', op: 'lt', value: '160' },
    ])
    expect(leaves(other.match!)).toContainEqual({ field: 'currency', op: 'is_not', value: 'USD' })
    expect(leaves(newcomer.match!)).toContainEqual({ field: 'customer.months', op: 'lt', value: 3 })
    for (const rule of [two, one]) expect(leaves(rule.match!).some((t) => t.field === 'currency')).toBe(true)
  })

  it('sends a rule for two people to a group that has two', () => {
    const [two, one] = packRules(PACKS[0], 'balanced', ANSWERS, GROUPS, same, named)
    expect(two.route).toEqual([{ group: 'Finance', approvals: PEOPLE_NEEDED }])
    expect(one.route).toEqual([{ group: 'Support', approvals: 1 }])
    const [again] = packRules(PACKS[0], 'balanced', { ...ANSWERS, group: 'Finance' }, GROUPS, same, named)
    expect(again.route[0].group).toBe('Finance')
  })

  it('gets looser from careful to fast, and never lets the two bands meet', () => {
    const from = (profile: (typeof PROFILE_IDS)[number]) => PROFILES[profile].one
    expect(from('careful')).toBeLessThan(from('balanced'))
    expect(from('balanced')).toBeLessThan(from('fast'))
    for (const profile of PROFILE_IDS) expect(PROFILES[profile].two).toBeGreaterThan(PROFILES[profile].one)
    // A usual sale of less than one unit still gives two different amounts.
    const [two, one] = packRules(PACKS[0], 'careful', { ...ANSWERS, ticket: 0.2 }, GROUPS, same, named)
    expect(leaves(two.match!).find((t) => t.field === 'amount')!.value).not.toBe(
      leaves(one.match!).find((t) => t.op === 'gte' && t.field === 'amount')!.value,
    )
  })

  it('adds a rule for new customers only where the profile asks and refunds are the subject', () => {
    const count = (pack: number, profile: (typeof PROFILE_IDS)[number]) =>
      packRules(PACKS[pack], profile, ANSWERS, GROUPS, same, named).filter((r) => r.name.startsWith('newcomer')).length
    expect([count(0, 'careful'), count(0, 'fast'), count(2, 'careful')]).toEqual([1, 0, 0])
  })

  it('a pack with no ladder is its templates alone', () => {
    const brazil = PACKS.find((x) => x.id === 'brazil')!
    expect(packRules(brazil, 'careful', ANSWERS, GROUPS, same, named)).toHaveLength(brazil.templates.length)
  })

  it('says what the agent could refund alone without making a rule of it', () => {
    expect(aloneBelow('careful', 80)).toBeNull()
    expect(aloneBelow('balanced', 80)).toBe('20')
    expect(aloneBelow('fast', 80)).toBe('80')
    expect(times(0.2, 1)).toBe('1')
  })

  it('is written in Portuguese too', () => {
    for (const text of PACK_TEXTS) expect(pt[text], text).toBeTruthy()
  })

  it('finds the middle amount of what was asked', () => {
    expect(usual([])).toBeNull()
    expect(usual([null, 'x', 0, -4])).toBeNull()
    expect(usual(['10', 30, '20'])).toBe(20)
    expect(usual([10, 20, 30, 1000])).toBe(25)
  })
})
