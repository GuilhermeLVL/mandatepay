// The conditions of a rule: what a test can read, how the editor holds them, and how they are
// sent. The server takes a tree (`all` / `any` groups of tests); the editor shows one level of
// it: a list where every line must hold, and a line can be a group where any one is enough.
import type { RoutingRule } from './types'

export type FieldType = 'money' | 'number' | 'text' | 'choice' | 'bool'
export type Op =
  | 'is'
  | 'is_not'
  | 'in'
  | 'not_in'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'contains'
  | 'starts_with'
  | 'ends_with'
  | 'exists'
  | 'seen_before'
export type Value = string | number | boolean | string[] | null

export interface Test {
  field: string
  op: Op
  value: Value
}
export type Node = Test | { all: Node[] } | { any: Node[] }
/** One line of the editor: a test, or a group of tests of which any one is enough. */
export type Row = Test | { any: Test[] }

export interface FieldInfo {
  name: string
  type: FieldType
  ops: Op[]
  choices: string[] | null
  custom: boolean
  seen: number | null
  samples: string[]
}

const NUMERIC: Op[] = ['gte', 'lte', 'gt', 'lt', 'is', 'is_not']
// A text can hold a number (a discount, a count of days): the last four read it as one.
const TEXT: Op[] = [
  'is',
  'is_not',
  'in',
  'not_in',
  'contains',
  'starts_with',
  'ends_with',
  'exists',
  'gt',
  'gte',
  'lt',
  'lte',
]
const CHOICE: Op[] = ['is', 'is_not', 'in', 'not_in']
export const OPS: Record<FieldType, Op[]> = {
  money: NUMERIC,
  number: NUMERIC,
  text: TEXT,
  choice: CHOICE,
  bool: ['is'],
}

const field = (name: string, type: FieldType, choices: string[] | null = null): FieldInfo => ({
  name,
  type,
  ops: OPS[type],
  choices,
  custom: false,
  seen: null,
  samples: [],
})

/** What a rule can look at when the server has not said yet. The server's list wins. */
export const BUILT_IN: FieldInfo[] = [
  field('action', 'choice', [
    'money_out',
    'customer_facing',
    'money_in',
    'ledger',
    'destructive',
    'draft',
    'read',
    'payment',
  ]),
  field('amount', 'money'),
  field('currency', 'text'),
  field('agent', 'choice', ['support', 'buyer']),
  field('recipient', 'text'),
  field('customer.known', 'bool'),
  field('customer.tier', 'choice', ['standard', 'premium', 'enterprise']),
  field('customer.months', 'number'),
  field('customer.lifetime_value', 'money'),
  field('refunds_30d', 'number'),
  field('recipient.first_time', 'bool'),
  field('recipient.count_24h', 'number'),
  field('recipient.count_7d', 'number'),
  field('recipient.count_30d', 'number'),
  field('recipient.sum_7d', 'money'),
  field('recipient.sum_30d', 'money'),
  field('recipient.same_amount_30d', 'number'),
  field('signals', 'bool'),
  field('time.hour', 'number'),
  field('time.weekday', 'choice', ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']),
]

export const FIELD_LABEL: Record<string, string> = {
  action: 'Kind of action',
  amount: 'Amount',
  currency: 'Currency',
  agent: 'Agent',
  recipient: 'Who receives',
  'customer.known': 'In the customer directory',
  'customer.tier': 'Customer category',
  'customer.months': 'Months as a customer',
  'customer.lifetime_value': 'Paid so far',
  refunds_30d: 'Refunds in the last 30 days',
  'recipient.first_time': 'First time we pay this recipient',
  'recipient.count_24h': 'Payments to this recipient in 24 hours',
  'recipient.count_7d': 'Payments to this recipient in 7 days',
  'recipient.count_30d': 'Payments to this recipient in 30 days',
  'recipient.sum_7d': 'Paid to this recipient in 7 days',
  'recipient.sum_30d': 'Paid to this recipient in 30 days',
  'recipient.same_amount_30d': 'Payments of this same amount to this recipient in 30 days',
  signals: 'Message looks manipulated',
  'time.hour': 'Hour of the day (UTC)',
  'time.weekday': 'Day of the week (UTC)',
}

/** The kinds of action, as a person reads them. */
export const ACTION_LABEL: Record<string, string> = {
  money_out: 'A refund or a payout',
  customer_facing: 'Something a customer receives',
  money_in: 'Capturing a payment',
  ledger: 'Changing what a customer owes',
  destructive: 'Cancelling or deleting',
  draft: 'A draft',
  read: 'Reading from PayPal',
  payment: 'A purchase by the buying agent',
}

export const OP_LABEL: Record<Op, string> = {
  is: 'is',
  is_not: 'is not',
  in: 'is one of',
  not_in: 'is none of',
  gt: 'above',
  gte: 'from',
  lt: 'below',
  lte: 'up to',
  contains: 'contains',
  starts_with: 'starts with',
  ends_with: 'ends with',
  exists: 'is present',
  seen_before: 'was sent before',
}

export const CUSTOM_PREFIX = 'fields.'
export const isTest = (node: unknown): node is Test =>
  typeof node === 'object' && node !== null && 'field' in node
const isAny = (node: unknown): node is { any: Node[] } =>
  typeof node === 'object' && node !== null && 'any' in node
const isAll = (node: unknown): node is { all: Node[] } =>
  typeof node === 'object' && node !== null && 'all' in node

/** The field as the catalog knows it; a custom field nobody has sent yet is text. */
export function infoOf(name: string, catalog: FieldInfo[]): FieldInfo {
  return (
    catalog.find((f) => f.name === name) ?? {
      ...field(name, 'text'),
      ...(name.startsWith(CUSTOM_PREFIX) ? { ops: [...TEXT, 'seen_before' as const] } : {}),
      custom: name.startsWith(CUSTOM_PREFIX),
    }
  )
}

/** A fresh test on a field: its first operator and an empty value of the right shape. */
export function blank(name: string, catalog: FieldInfo[]): Test {
  const info = infoOf(name, catalog)
  const value: Value =
    info.type === 'bool' ? true : info.type === 'choice' ? (info.choices?.[0] ?? '') : ''
  // An amount or a count is most often a threshold: "from" is the comparison to start with.
  const numeric = info.type === 'money' || info.type === 'number'
  const op = numeric && info.ops.includes('gte') ? 'gte' : info.ops[0]
  return { field: name, op, value }
}

/** The same test under another operator, with its value reshaped where the operator needs it. */
export function withOp(test: Test, op: Op): Test {
  const many = op === 'in' || op === 'not_in'
  if (op === 'exists' || op === 'seen_before') return { ...test, op, value: true }
  if (many) return { ...test, op, value: Array.isArray(test.value) ? test.value : list(test.value) }
  return { ...test, op, value: Array.isArray(test.value) ? (test.value[0] ?? '') : test.value }
}

/** What someone typed as several values, separated by commas. */
export function list(text: Value): string[] {
  if (Array.isArray(text)) return text
  return String(text ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
}

type When = RoutingRule['when']

/** The nine fixed conditions of older rules, as tests. */
export function fromLegacy(when: When): Test[] {
  const tests: Test[] = []
  const add = (name: string, op: Op, value: Value) => tests.push({ field: name, op, value })
  if (when.actions?.length)
    add('action', when.actions.length === 1 ? 'is' : 'in', when.actions.length === 1 ? when.actions[0] : when.actions)
  if (when.amount_min != null) add('amount', 'gte', String(when.amount_min))
  if (when.amount_max != null) add('amount', 'lte', String(when.amount_max))
  if (when.tiers?.length)
    add('customer.tier', when.tiers.length === 1 ? 'is' : 'in', when.tiers.length === 1 ? when.tiers[0] : when.tiers)
  if (when.tenure_months_min != null) add('customer.months', 'gte', when.tenure_months_min)
  if (when.tenure_months_max != null) add('customer.months', 'lte', when.tenure_months_max)
  if (when.known_customer != null) add('customer.known', 'is', when.known_customer)
  if (when.refunds_30d_min != null) add('refunds_30d', 'gte', when.refunds_30d_min)
  if (when.has_signals != null) add('signals', 'is', when.has_signals)
  return tests
}

/**
 * The lines the editor shows for a rule, older conditions first. `deep` says the rule holds
 * groups inside groups, which the form cannot show: such a rule is edited as code.
 */
export function toRows(rule: Pick<RoutingRule, 'when' | 'match'>): { rows: Row[]; deep: boolean } {
  const rows: Row[] = fromLegacy(rule.when ?? {})
  let deep = false
  const take = (node: Node) => {
    if (isTest(node)) rows.push(node)
    else if (isAny(node) && node.any.every(isTest)) rows.push({ any: node.any as Test[] })
    else if (isAll(node)) node.all.forEach(take)
    else deep = true
  }
  const top = rule.match
  if (top) {
    if (isAll(top)) {
      // A group of all inside the top one is the form's own shape only one level down.
      for (const child of top.all) {
        if (isAll(child)) deep = true
        else take(child)
      }
    } else take(top)
  }
  return { rows, deep }
}

/** A test with nothing to compare against says nothing: it is left out when the rule is sent. */
function filled(test: Test): boolean {
  if (test.op === 'exists' || test.op === 'seen_before') return true
  if (Array.isArray(test.value)) return test.value.length > 0
  return test.value !== '' && test.value != null
}

/** What is sent as `match`, or null when no line says anything. */
export function toMatch(rows: Row[]): Node | null {
  const nodes: Node[] = []
  for (const row of rows) {
    if (isTest(row)) {
      if (filled(row)) nodes.push(clean(row))
    } else {
      const tests = row.any.filter(filled).map(clean)
      if (tests.length === 1) nodes.push(tests[0])
      else if (tests.length > 1) nodes.push({ any: tests })
    }
  }
  return nodes.length ? { all: nodes } : null
}

/** Numbers typed into a box arrive as text; a number field sends a number. */
function clean(test: Test): Test {
  if (typeof test.value === 'string' && /^(customer\.months|refunds_30d|time\.hour|recipient\.count_\w+)$/.test(test.field))
    return { ...test, value: Number(test.value) }
  return test
}

// 'support' and 'buyer' ship with the server; any other is one the owner registered.
export type AgentId = string

/**
 * The agents a rule can apply to, read from what it tests: the agent itself, or the kind of
 * action (a purchase is the buying agent's, everything else the support agent's). A rule that
 * tests neither applies to both.
 */
export function agentsOf(
  rule: Pick<RoutingRule, 'when' | 'match'>,
  // Every agent there is, for a rule that names none.
  all: AgentId[] = ['support', 'buyer'],
): AgentId[] {
  const tests = toRows(rule).rows.filter(isTest)
  const values = (name: string) =>
    tests
      .filter((t) => t.field === name && (t.op === 'is' || t.op === 'in'))
      .flatMap((t) => list(t.value))
  const named = values('agent')
  if (named.length) return [...new Set(named)]
  // "Every agent but this one" is about the others.
  const left = tests.filter((t) => t.field === 'agent' && (t.op === 'is_not' || t.op === 'not_in')).flatMap((t) => list(t.value))
  if (left.length) all = all.filter((a) => !left.includes(a))
  const actions = values('action')
  if (!actions.length) return all
  // A purchase is only ever the buying agent's; any other action is anyone else's.
  const others = all.filter((a) => a !== 'buyer')
  return [
    ...(actions.some((a) => a !== 'payment') ? others : []),
    ...(actions.includes('payment') && all.includes('buyer') ? ['buyer'] : []),
  ]
}

/** Fields of the business that a line tests. Whoever sends the request writes them. */
export function suppliedByRequest(rows: Row[]): string[] {
  const tests = rows.flatMap((row) => (isTest(row) ? [row] : row.any))
  return [...new Set(tests.map((t) => t.field).filter((name) => name.startsWith(CUSTOM_PREFIX)))]
}

/** An exception has to say which actions it is for and cap the amount, on lines that must hold. */
export function bounded(rows: Row[]): boolean {
  const tests = rows.filter(isTest).filter(filled)
  const names = tests.some((t) => t.field === 'action' && (t.op === 'is' || t.op === 'in'))
  const caps = tests.some((t) => t.field === 'amount' && (t.op === 'lte' || t.op === 'lt'))
  return names && caps
}

/** How much a rule asks before something goes ahead: nothing, a number of people, or never. */
function asks(rule: RoutingRule): number {
  if (rule.then === 'deny') return Infinity
  if (rule.then === 'allow') return 0
  return Math.max(1, rule.route.reduce((sum, step) => sum + step.approvals, 0))
}

/** The actions and the amounts a rule is about, and whether it says anything beyond those. */
function reach(rule: Pick<RoutingRule, 'when' | 'match'>) {
  const { rows, deep } = toRows(rule)
  let actions: string[] | null = null
  let from = -Infinity
  let to = Infinity
  let more = deep
  for (const row of rows) {
    if (!isTest(row) || !filled(row)) {
      more ||= !isTest(row)
      continue
    }
    const amount = Number(row.value)
    if (row.field === 'action' && (row.op === 'is' || row.op === 'in')) actions = list(row.value)
    else if (row.field === 'amount' && (row.op === 'gte' || row.op === 'gt')) from = Math.max(from, amount)
    else if (row.field === 'amount' && (row.op === 'lte' || row.op === 'lt')) to = Math.min(to, amount)
    else more = true
  }
  return { actions, from, to, more }
}

/**
 * The rules further down that ask for more than `rule` does and that `rule`, tried first,
 * would answer in their place. Only said of a rule about actions and amounts alone: with any
 * other condition the two overlap in ways this cannot tell, and a warning that is often wrong
 * is one nobody reads.
 */
export function outranked(rule: RoutingRule, below: RoutingRule[]): RoutingRule[] {
  if (!rule.enabled || rule.observe) return []
  const mine = reach(rule)
  if (mine.more) return []
  return below.filter((other) => {
    if (!other.enabled || other.observe || asks(other) <= asks(rule)) return false
    const theirs = reach(other)
    const sameAction =
      !mine.actions || !theirs.actions || mine.actions.some((action) => theirs.actions!.includes(action))
    return sameAction && mine.from <= theirs.to && theirs.from <= mine.to
  })
}
