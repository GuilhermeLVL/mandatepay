// Rules for problems seen before, named the way the person who has the problem says it. A
// template only fills in the editor, or adds rules that observe: nothing decides until the
// person says so.
import { CUSTOM_PREFIX, isTest, type Node, type Op, type Test, type Value } from './conditions'
import type { RoutingRule } from './types'

export type Area = 'support' | 'payables' | 'billing' | 'sales' | 'expenses' | 'brazil'

export const AREAS: { id: Area; label: string }[] = [
  { id: 'support', label: 'Support and refunds' },
  { id: 'payables', label: 'Purchasing and payables' },
  { id: 'billing', label: 'Billing and collections' },
  { id: 'sales', label: 'Sales' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'brazil', label: 'Brazil' },
]

export interface TemplateRule {
  // A rule of a set has its own name; a lone one takes the title of the template.
  name?: string
  then: RoutingRule['then']
  // How many people of the group, when it needs approval.
  approvals: number
  match: Node
}

export interface Template {
  id: string
  area: Area
  title: string
  text: string
  // One rule opens in the editor; several are added together, observing.
  rules: TemplateRule[]
}

const t = (field: string, op: Op, value: Value): Test => ({ field, op, value })
const all = (...nodes: Node[]): Node => ({ all: nodes })
const any = (...nodes: Node[]): Node => ({ any: nodes })
const absent = (field: string): Test => t(field, 'exists', false)
// Holds unless the request says the good value. A request that leaves the field out is caught
// too: staying silent is not a way around the rule.
const unless = (field: string, good: string): Node => any(absent(field), t(field, 'is_not', good))

const REFUND = t('action', 'is', 'money_out')
// Money leaving, whoever sends it: a refund or payout by the support agent, or a purchase.
const OUT = t('action', 'in', ['money_out', 'payment'])

export const TEMPLATES: Template[] = [
  {
    id: 'big-refund',
    area: 'support',
    title: 'The agent gave back too much money',
    text: 'From an amount you choose, a refund stops and asks a group.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('amount', 'gte', '100')) }],
  },
  {
    id: 'repeat-refund',
    area: 'support',
    title: 'The same customer asks for a refund every week',
    text: 'Counts the refunds a customer got in 30 days and sends the next one to a person.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('refunds_30d', 'gte', 3)) }],
  },
  {
    id: 'steered',
    area: 'support',
    title: 'The customer message gave orders to the agent',
    text: 'A message with hidden text or instructions always stops for a person.',
    rules: [{ then: 'review', approvals: 1, match: all(t('signals', 'is', true)) }],
  },
  {
    id: 'stranger',
    area: 'support',
    title: 'A refund for someone we do not know',
    text: 'A customer who is not in your directory never gets a refund without a person.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('customer.known', 'is', false)) }],
  },
  {
    id: 'newcomer',
    area: 'support',
    title: 'New customers get a closer look',
    text: 'In the first months, every refund goes to a group.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('customer.months', 'lte', 3)) }],
  },
  {
    id: 'dispute-open',
    area: 'support',
    title: 'We refunded and then lost the dispute too',
    text: 'A refund on a payment that has a dispute open is refused: the customer would be paid twice.',
    rules: [{ then: 'deny', approvals: 1, match: all(REFUND, t('fields.dispute_open', 'is', 'yes')) }],
  },
  {
    id: 'delivered-claim',
    area: 'support',
    title: '"It never arrived", but tracking says delivered',
    text: 'A claim of an item not received on an order marked as delivered goes to a person.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('fields.reason', 'is', 'item_not_received'), t('fields.delivery_status', 'is', 'delivered')) }],
  },
  {
    id: 'no-return',
    area: 'support',
    title: 'Money went back before the product did',
    text: 'When a return is required, the refund waits for a person until the return has arrived.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('fields.return_required', 'is', 'yes'), unless('fields.return_received', 'yes')) }],
  },
  {
    id: 'goodwill',
    area: 'support',
    title: 'The agent hands out courtesy refunds',
    text: 'A refund given as a courtesy, with nothing wrong in the order, asks a person first.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('fields.reason', 'is', 'goodwill')) }],
  },
  {
    id: 'after-hours',
    area: 'support',
    title: 'Refunds go out when nobody is watching',
    text: 'At night and on weekends, every refund waits for a person. Hours are in UTC.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, any(t('time.hour', 'lt', 8), t('time.hour', 'gte', 20), t('time.weekday', 'in', ['sat', 'sun']))) }],
  },
  {
    id: 'over-original',
    area: 'support',
    title: 'A refund larger than what was paid',
    text: 'A refund above the amount of the original payment is refused.',
    rules: [{ then: 'deny', approvals: 1, match: all(REFUND, t('fields.over_original', 'is', 'yes')) }],
  },
  {
    id: 'same-order-twice',
    area: 'support',
    title: 'The same order was refunded twice',
    text: 'A refund for an order number that already came in another request goes to a person.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('fields.order_id', 'seen_before', true)) }],
  },
  {
    id: 'refund-ladder',
    area: 'support',
    title: 'Nobody knows who approves which refund',
    text: 'An approval ladder by amount: one person for the middle band, two for the top one.',
    rules: [
      { name: 'Refunds from 100 to 500: one person', then: 'review', approvals: 1, match: all(REFUND, t('amount', 'gte', '100'), t('amount', 'lt', '500')) },
      { name: 'Refunds from 500: two people', then: 'review', approvals: 2, match: all(REFUND, t('amount', 'gte', '500')) },
    ],
  },
  {
    id: 'no-po',
    area: 'payables',
    title: 'We paid for something nobody ordered',
    text: 'A payment that comes without a purchase order number stops for a person.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, absent('fields.po_number')) }],
  },
  {
    id: 'no-receipt',
    area: 'payables',
    title: 'We paid before the goods arrived',
    text: 'Order, receipt, invoice: a payment waits for a person unless receipt is confirmed.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, unless('fields.receipt_confirmed', 'yes')) }],
  },
  {
    id: 'bank-changed',
    area: 'payables',
    title: 'The supplier\'s bank details changed by email',
    text: 'A payment to bank details changed recently needs two people. Call the supplier on the number you already had.',
    rules: [{ then: 'review', approvals: 2, match: all(OUT, t('fields.bank_changed', 'is', 'yes')) }],
  },
  {
    id: 'under-limit',
    area: 'payables',
    title: 'Amounts land just under the approval limit',
    text: 'An amount in the band right under your limit gets a look. Set the band to your own limit.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, t('amount', 'gte', '450'), t('amount', 'lt', '500')) }],
  },
  {
    id: 'off-list',
    area: 'payables',
    title: 'People buy outside the approved suppliers',
    text: 'A payment to a supplier that is not on the approved list goes to purchasing.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, unless('fields.approved_vendor', 'yes')) }],
  },
  {
    id: 'blocked-category',
    area: 'payables',
    title: 'Money leaves for things we never buy',
    text: 'A payment in a category you forbid is refused. Change the list to your own.',
    rules: [{ then: 'deny', approvals: 1, match: all(OUT, t('fields.category', 'in', ['gift_cards', 'crypto', 'gambling'])) }],
  },
  {
    id: 'new-software',
    area: 'payables',
    title: 'Subscriptions pile up without anyone deciding',
    text: 'The first payment of something that renews by itself asks a person.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, t('fields.recurring', 'is', 'yes'), t('fields.first_purchase', 'is', 'yes')) }],
  },
  {
    id: 'big-purchase',
    area: 'payables',
    title: 'Large purchases need two people',
    text: 'From an amount you choose, a purchase needs two approvals, even inside the budget.',
    rules: [{ then: 'review', approvals: 2, match: all(t('action', 'is', 'payment'), t('amount', 'gte', '200')) }],
  },
  {
    id: 'duplicate-invoice',
    area: 'payables',
    title: 'We paid the same invoice twice',
    text: 'A payment for an invoice number already sent in the last year goes to a person, who can tell a repeat from a second try.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, t('fields.invoice_number', 'seen_before', true)) }],
  },
  {
    id: 'split-purchase',
    area: 'payables',
    title: 'One purchase is split to stay under the limit',
    text: 'The third payment to the same recipient in a week, once the week adds up to your limit, asks a person.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, t('recipient.count_7d', 'gte', 2), t('recipient.sum_7d', 'gte', '500')) }],
  },
  {
    id: 'new-vendor',
    area: 'payables',
    title: 'The first payment to a supplier nobody checked',
    text: 'The first time money goes to a recipient, a person looks at it.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, t('recipient.first_time', 'is', true)) }],
  },
  {
    id: 'payables-ladder',
    area: 'payables',
    title: 'One person can pay any amount alone',
    text: 'An approval ladder for payments: one person from 1,000, two people from 5,000.',
    rules: [
      { name: 'Payments from 1,000 to 5,000: one person', then: 'review', approvals: 1, match: all(OUT, t('amount', 'gte', '1000'), t('amount', 'lt', '5000')) },
      { name: 'Payments from 5,000: two people', then: 'review', approvals: 2, match: all(OUT, t('amount', 'gte', '5000')) },
    ],
  },
  {
    id: 'off-contract',
    area: 'billing',
    title: 'The invoice does not match the contract',
    text: 'An invoice whose amount differs from what was agreed is checked before it is sent.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.kind', 'is', 'invoice'), t('fields.matches_contract', 'is', 'no')) }],
  },
  {
    id: 'invoice-discount',
    area: 'billing',
    title: 'Discounts appear on invoices without approval',
    text: 'An invoice with a discount above a percentage you choose asks a person.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.kind', 'is', 'invoice'), t('fields.discount_pct', 'gt', '10')) }],
  },
  {
    id: 'credit-no-reason',
    area: 'billing',
    title: 'Credit notes with no reason written down',
    text: 'A credit note that does not say why is refused.',
    rules: [{ then: 'deny', approvals: 1, match: all(t('fields.kind', 'is', 'credit_note'), absent('fields.reason')) }],
  },
  {
    id: 'over-credit',
    area: 'billing',
    title: 'We keep selling to customers who do not pay',
    text: 'A new order or invoice for a customer over the credit limit, or long overdue, goes to a person.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.kind', 'in', ['invoice', 'order']), any(t('fields.over_credit_limit', 'is', 'yes'), t('fields.days_past_due', 'gt', '60'))) }],
  },
  {
    id: 'write-off',
    area: 'billing',
    title: 'A debt was written off and nobody approved',
    text: 'Writing off what a customer owes always needs two people.',
    rules: [{ then: 'review', approvals: 2, match: all(t('fields.kind', 'is', 'write_off')) }],
  },
  {
    id: 'cancel-sent',
    area: 'billing',
    title: 'An invoice already sent was cancelled quietly',
    text: 'Cancelling an invoice the customer already received asks a person.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.kind', 'is', 'invoice_cancel'), t('fields.invoice_status', 'is', 'sent')) }],
  },
  {
    id: 'charge-after-cancel',
    area: 'billing',
    title: 'We charged a customer who had cancelled',
    text: 'A charge on a subscription the customer asked to cancel is refused.',
    rules: [{ then: 'deny', approvals: 1, match: all(t('fields.kind', 'is', 'charge'), t('fields.cancellation_requested', 'is', 'yes')) }],
  },
  {
    id: 'long-terms',
    area: 'sales',
    title: 'Payment terms get longer with every deal',
    text: 'Terms longer than your standard number of days ask finance.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.payment_terms_days', 'gt', '30')) }],
  },
  {
    id: 'commission-unpaid',
    area: 'sales',
    title: 'Commission paid on a sale the customer never paid',
    text: 'A commission waits for a person unless the customer\'s invoice is paid.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.kind', 'is', 'commission'), unless('fields.invoice_paid', 'yes')) }],
  },
  {
    id: 'refund-after-commission',
    area: 'sales',
    title: 'The sale was refunded and the commission stayed',
    text: 'A refund on a sale that already paid commission goes to a person, who can recover it.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('fields.commission_paid', 'is', 'yes')) }],
  },
  {
    id: 'partner-no-tax',
    area: 'sales',
    title: 'We pay partners we never registered',
    text: 'A payout to a partner or affiliate with no tax number on file is refused.',
    rules: [{ then: 'deny', approvals: 1, match: all(t('fields.kind', 'in', ['commission', 'payout']), absent('fields.tax_id')) }],
  },
  {
    id: 'big-commission',
    area: 'sales',
    title: 'A commission came out wrong and large',
    text: 'From an amount you choose, a commission needs two people.',
    rules: [{ then: 'review', approvals: 2, match: all(t('fields.kind', 'is', 'commission'), t('amount', 'gte', '1000')) }],
  },
  {
    id: 'discount-ladder',
    area: 'sales',
    title: 'Every deal closes with a bigger discount',
    text: 'A discount ladder: one person from 10%, two people from 20%.',
    rules: [
      { name: 'Discount from 10% to 20%: one person', then: 'review', approvals: 1, match: all(t('fields.discount_pct', 'gte', '10'), t('fields.discount_pct', 'lt', '20')) },
      { name: 'Discount from 20%: two people', then: 'review', approvals: 2, match: all(t('fields.discount_pct', 'gte', '20')) },
    ],
  },
  {
    id: 'no-receipt-expense',
    area: 'expenses',
    title: 'Expenses are paid back with no receipt',
    text: 'From an amount you choose, an expense with no receipt attached goes to a person.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.kind', 'is', 'reimbursement'), t('amount', 'gte', '75'), unless('fields.receipt_attached', 'yes')) }],
  },
  {
    id: 'weekend-spend',
    area: 'expenses',
    title: 'Company money is spent on weekends',
    text: 'Money going out on a Saturday or Sunday asks a person. Days are in UTC.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, t('time.weekday', 'in', ['sat', 'sun'])) }],
  },
  {
    id: 'sensitive-category',
    area: 'expenses',
    title: 'Meals and gifts go through like anything else',
    text: 'An expense in a category you want to see goes to the manager.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.kind', 'is', 'reimbursement'), t('fields.category', 'in', ['meals', 'entertainment', 'gifts'])) }],
  },
  {
    id: 'duplicate-receipt',
    area: 'expenses',
    title: 'The same receipt is claimed twice',
    text: 'An expense with a receipt number already sent goes to a person.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.kind', 'is', 'reimbursement'), t('fields.receipt_number', 'seen_before', true)) }],
  },
  {
    id: 'monthly-per-person',
    area: 'expenses',
    title: 'One person\'s expenses keep growing',
    text: 'Once what was paid back to the same person in 30 days reaches an amount you choose, the next one asks a person.',
    rules: [{ then: 'review', approvals: 1, match: all(t('fields.kind', 'is', 'reimbursement'), t('recipient.sum_30d', 'gte', '1000')) }],
  },
  {
    id: 'nota-window',
    area: 'brazil',
    title: 'Refund after the invoice can no longer be cancelled',
    text: 'A refund after the hours you set since the nota fiscal was authorised goes to the tax team: it needs a return nota. Check the deadline of your state.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('fields.nfe_hours', 'gt', '24')) }],
  },
  {
    id: 'no-nota',
    area: 'brazil',
    title: 'We pay suppliers with no nota fiscal',
    text: 'A payment that comes without the key of a nota fiscal stops for a person.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, absent('fields.nfe_key')) }],
  },
  {
    id: 'boleto-cnpj',
    area: 'brazil',
    title: 'The boleto was tampered with',
    text: 'A boleto whose beneficiary is not the supplier\'s own CNPJ is refused.',
    rules: [{ then: 'deny', approvals: 1, match: all(OUT, t('fields.boleto_matches_supplier', 'is', 'no')) }],
  },
  {
    id: 'pix-changed',
    area: 'brazil',
    title: '"Our Pix key has changed"',
    text: 'A payment to a Pix key that changed recently needs two people. Confirm with the supplier through the usual contact.',
    rules: [{ then: 'review', approvals: 2, match: all(OUT, t('fields.pix_key_changed', 'is', 'yes')) }],
  },
  {
    id: 'cnpj-inactive',
    area: 'brazil',
    title: 'We paid a company whose CNPJ is not active',
    text: 'A payment to a supplier whose registration is suspended, unfit, closed or void is refused.',
    rules: [{ then: 'deny', approvals: 1, match: all(OUT, t('fields.supplier_status', 'in', ['suspensa', 'inapta', 'baixada', 'nula'])) }],
  },
  {
    id: 'no-withholding',
    area: 'brazil',
    title: 'We forgot to withhold tax on a service',
    text: 'A payment for a service waits for the tax team unless the withholdings were checked.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, t('fields.is_service', 'is', 'yes'), unless('fields.withholding_checked', 'yes')) }],
  },
  {
    id: 'pix-other-account',
    area: 'brazil',
    title: 'A Pix refund asked to another account',
    text: 'A refund that would not go back to whoever paid is refused.',
    rules: [{ then: 'deny', approvals: 1, match: all(REFUND, t('fields.refund_to_original', 'is', 'no')) }],
  },
  {
    id: 'unknown-nota',
    area: 'brazil',
    title: 'A nota fiscal for a purchase we never made',
    text: 'A payment tied to a nota you marked as unknown or not carried out goes to the tax team.',
    rules: [{ then: 'review', approvals: 1, match: all(OUT, t('fields.manifestacao', 'in', ['desconhecimento', 'nao_realizada'])) }],
  },
  {
    id: 'regret-window',
    area: 'brazil',
    title: 'Refunds long after the seven days',
    text: 'Inside the seven days of the right of regret the refund follows your limits; after them it asks a person.',
    rules: [{ then: 'review', approvals: 1, match: all(REFUND, t('fields.days_since_delivery', 'gt', '7')) }],
  },
]

/** Every string of the templates a person reads, for the translations to cover. */
export const TEMPLATE_TEXTS: string[] = [
  ...AREAS.map((a) => a.label),
  ...TEMPLATES.flatMap((x) => [x.title, x.text, ...x.rules.flatMap((r) => (r.name ? [r.name] : []))]),
]

const tests = (node: Node): Test[] =>
  isTest(node) ? [node] : ('all' in node ? node.all : node.any).flatMap(tests)

/** The fields of the business a template reads: what the agent has to send for it to work. */
export function needs(template: Template): string[] {
  const names = template.rules.flatMap((r) => tests(r.match)).map((x) => x.field)
  return [...new Set(names.filter((n) => n.startsWith(CUSTOM_PREFIX)).map((n) => n.slice(CUSTOM_PREFIX.length)))]
}

/**
 * The rules a template stands for, ready to save: named in the person's language by `say`,
 * routed to the first group large enough, and only observing, so that what each would do
 * shows before it decides. With `agent`, each rule is about that agent alone. A rule keeps the
 * number of people its template says: with no group that large the server refuses it, which is
 * better than a rule for two people that quietly asks for one (see `lacks`).
 */
export function rulesOf(
  template: Template,
  groups: { name: string; members: string[] }[],
  say: (s: string) => string,
  agent?: string,
): RoutingRule[] {
  return template.rules.map((rule) => {
    const group = groups.find((g) => g.members.length >= rule.approvals) ?? groups[0]
    const own = 'all' in rule.match ? rule.match.all : [rule.match]
    return {
      name: say(rule.name ?? template.title),
      enabled: true,
      observe: true,
      origin: 'template',
      then: rule.then,
      when: {},
      match: agent ? all(t('agent', 'is', agent), ...own) : rule.match,
      route: rule.then === 'review' && group ? [{ group: group.name, approvals: rule.approvals }] : [],
    }
  })
}

/**
 * How many people a template needs in one group when no group has that many; null when the
 * groups there are will do. One person needs no group: anyone answers.
 */
export function lacks(template: Template, groups: { name: string; members: string[] }[]): number | null {
  const most = Math.max(0, ...template.rules.filter((r) => r.then === 'review').map((r) => r.approvals))
  return most > 1 && !groups.some((g) => g.members.length >= most) ? most : null
}

/** Templates of one area, or all, that say `text` somewhere in what `say` makes of them. */
export function find(area: Area | 'all', text: string, say: (s: string) => string): Template[] {
  const wanted = text.trim().toLowerCase()
  return TEMPLATES.filter(
    (x) =>
      (area === 'all' || x.area === area) &&
      (!wanted || `${say(x.title)} ${say(x.text)} ${needs(x).join(' ')}`.toLowerCase().includes(wanted)),
  )
}
