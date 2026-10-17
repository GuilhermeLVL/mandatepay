// Sets of rules for a kind of business, sized by how much risk it takes. A pack is made of
// the templates that already exist plus an approval ladder worked out from one number the
// person gives: what a usual sale is worth. Every rule a pack makes stops or refuses, starts
// by observing and goes last in the list, so adding a pack loosens nothing.
import type { Node, Test } from './conditions'
import { TEMPLATES, rulesOf } from './templates'
import type { RoutingRule } from './types'

export type Profile = 'careful' | 'balanced' | 'fast'
export const PROFILE_IDS: Profile[] = ['careful', 'balanced', 'fast']

/**
 * What each profile asks, in multiples of a usual sale. No standard gives these numbers:
 * they are a place to start, shown to the person as amounts before anything is added.
 */
export const PROFILES: Record<
  Profile,
  {
    // From this many usual sales, one person approves; from `two`, two people do.
    one: number
    two: number
    // Refunds to customers of fewer months than this go to a person. Null: no such rule.
    months: number | null
    // What the agent could refund alone, as a share of a usual sale. Said, never applied.
    alone: number
  }
> = {
  careful: { one: 1, two: 2, months: 3, alone: 0 },
  balanced: { one: 2, two: 5, months: 1, alone: 0.25 },
  fast: { one: 4, two: 10, months: null, alone: 1 },
}

export interface Pack {
  id: string
  title: string
  text: string
  // What the ladder is about: refunds only, or any money going out. Null: no ladder.
  money: 'refunds' | 'out' | null
  // Ids of the templates the pack adds as they are.
  templates: string[]
}

export const PACKS: Pack[] = [
  {
    id: 'shop',
    title: 'A shop that ships products',
    text: 'Refunds by size, repeat refunds, claims against tracking, returns, and orders refunded twice.',
    money: 'refunds',
    templates: ['repeat-refund', 'delivered-claim', 'no-return', 'over-original', 'same-order-twice', 'steered'],
  },
  {
    id: 'subscriptions',
    title: 'Subscriptions and software',
    text: 'Refunds by size, charges after a cancellation, cancelled invoices and discounts.',
    money: 'refunds',
    templates: ['repeat-refund', 'charge-after-cancel', 'cancel-sent', 'invoice-discount', 'steered'],
  },
  {
    id: 'marketplace',
    title: 'A marketplace that pays partners',
    text: 'Payouts by size, first payments, changed bank details and invoices paid twice.',
    money: 'out',
    templates: ['new-vendor', 'bank-changed', 'duplicate-invoice', 'steered'],
  },
  {
    id: 'services',
    title: 'Services and agencies',
    text: 'Payments by size, purchases with no order, invoices off contract and long payment terms.',
    money: 'out',
    templates: ['no-po', 'off-contract', 'long-terms', 'steered'],
  },
  {
    id: 'brazil',
    title: 'Brazil, on top of another pack',
    text: 'Changed Pix keys, Pix refunds to another account, tampered boletos, payments with no nota fiscal.',
    money: null,
    templates: ['pix-changed', 'pix-other-account', 'boleto-cnpj', 'no-nota', 'regret-window'],
  },
]

/** Every string of the packs a person reads, for the translations to cover. */
export const PACK_TEXTS: string[] = PACKS.flatMap((pack) => [pack.title, pack.text])

export interface PackAnswers {
  // What a usual sale is worth.
  ticket: number
  currency: string
  // The group that approves.
  group: string
}

/** The names of the rules of the ladder, said by the screen in the person's language. */
export type LadderName = (
  key: 'single' | 'pair' | 'currency' | 'newcomer',
  values: { from: string; to: string; currency: string; months: number },
) => string

const test = (field: string, op: Test['op'], value: Test['value']): Test => ({ field, op, value })
const all = (...nodes: Node[]): Node => ({ all: nodes })
const REFUND = test('action', 'is', 'money_out')
const OUT = test('action', 'in', ['money_out', 'payment'])

/** A number of usual sales as an amount: whole, and never nothing. */
export const times = (ticket: number, by: number): string => String(Math.max(1, Math.round(ticket * by)))

/** The amount a profile would let the agent refund alone, or null when that is nothing. */
export function aloneBelow(profile: Profile, ticket: number): string | null {
  const share = PROFILES[profile].alone
  return share > 0 ? times(ticket, share) : null
}

/** How many people of one group the pack needs. With no group that large it cannot be added. */
export const PEOPLE_NEEDED = 2

/**
 * The rules a pack stands for, ready to save: each one only observing, sent to the group
 * the person chose. Rules of the ladder name the currency, so an amount in another one is
 * not read as if it were in this one; a rule of its own sends every other currency to a person.
 */
export function packRules(
  pack: Pack,
  profile: Profile,
  answers: PackAnswers,
  groups: { name: string; members: string[] }[],
  say: (text: string) => string,
  name: LadderName,
): RoutingRule[] {
  const sizes = PROFILES[profile]
  const from = times(answers.ticket, sizes.one)
  // Above the first band even when a usual sale is worth less than one unit.
  const to = String(Math.max(Number(from) + 1, Math.round(answers.ticket * sizes.two)))
  const currency = answers.currency.trim().toUpperCase()
  const values = { from, to, currency, months: sizes.months ?? 0 }
  // The chosen group first; a rule for two people goes to it only when it has two.
  const chosen = groups.find((g) => g.name === answers.group)
  const ordered = chosen ? [chosen, ...groups.filter((g) => g !== chosen)] : groups
  const made = (title: string, approvals: number, match: Node): RoutingRule => {
    const group = ordered.find((g) => g.members.length >= approvals) ?? ordered[0]
    return {
      name: title,
      enabled: true,
      observe: true,
      origin: 'template',
      then: 'review',
      when: {},
      match,
      route: group ? [{ group: group.name, approvals }] : [],
    }
  }
  const rules: RoutingRule[] = []
  if (pack.money) {
    const kind = pack.money === 'refunds' ? REFUND : OUT
    const inCurrency = test('currency', 'is', currency)
    rules.push(
      made(name('pair', values), PEOPLE_NEEDED, all(kind, inCurrency, test('amount', 'gte', to))),
      made(name('single', values), 1, all(kind, inCurrency, test('amount', 'gte', from), test('amount', 'lt', to))),
      made(name('currency', values), 1, all(kind, test('currency', 'is_not', currency))),
    )
    if (pack.money === 'refunds' && sizes.months !== null)
      rules.push(made(name('newcomer', values), 1, all(REFUND, test('customer.months', 'lt', sizes.months))))
  }
  for (const id of pack.templates) {
    const template = TEMPLATES.find((x) => x.id === id)
    if (template) rules.push(...rulesOf(template, ordered, say).map((rule) => ({ ...rule, origin: 'template' as const })))
  }
  return rules
}

/** The middle amount of what was asked so far, to start the question from; null with none. */
export function usual(amounts: (string | number | null | undefined)[]): number | null {
  const known = amounts
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value) && value > 0)
    .sort((a, b) => a - b)
  if (!known.length) return null
  const mid = Math.floor(known.length / 2)
  return known.length % 2 ? known[mid] : (known[mid - 1] + known[mid]) / 2
}
