// Agents to start from. A recipe is not an agent: it is the work one does, the rules that go
// with it, and the request it sends, for your own agent to copy.
import { TEMPLATES, type Template } from './templates'

export interface Recipe {
  // The name the agent sends as `agent`, and the name of its key.
  id: string
  name: string
  who: string
  does: string
  // The kind of action its requests are.
  action: string
  // Templates that cover the problems of this work.
  templates: string[]
  // A request as the agent would send it.
  sample: { summary: string; amount: string; recipient: string; fields: Record<string, string> }
}

export const RECIPES: Recipe[] = [
  {
    id: 'payables',
    name: 'Accounts payable agent',
    who: 'Finance, owners',
    does: 'Asks before paying a supplier\'s invoice.',
    action: 'money_out',
    templates: ['duplicate-invoice', 'new-vendor', 'no-po', 'no-receipt', 'bank-changed', 'payables-ladder'],
    sample: {
      summary: 'Pay invoice INV-2041 from Acme Supplies',
      amount: '1840.00',
      recipient: 'billing@acme.example',
      fields: { kind: 'vendor_payment', invoice_number: 'INV-2041', po_number: 'PO-778', receipt_confirmed: 'yes', bank_changed: 'no' },
    },
  },
  {
    id: 'purchasing',
    name: 'Purchasing agent',
    who: 'Purchasing, managers',
    does: 'Asks before placing an order or starting a subscription.',
    action: 'money_out',
    templates: ['off-list', 'blocked-category', 'new-software', 'split-purchase', 'under-limit'],
    sample: {
      summary: 'Start the yearly plan of a design tool',
      amount: '480.00',
      recipient: 'sales@designtool.example',
      fields: { kind: 'purchase', category: 'software', approved_vendor: 'no', recurring: 'yes', first_purchase: 'yes' },
    },
  },
  {
    id: 'billing',
    name: 'Billing agent',
    who: 'Billing, sales',
    does: 'Asks before sending or cancelling an invoice, or issuing a credit note.',
    action: 'customer_facing',
    templates: ['off-contract', 'invoice-discount', 'credit-no-reason', 'cancel-sent'],
    sample: {
      summary: 'Send invoice 2026-118 to Northwind',
      amount: '5200.00',
      recipient: 'ap@northwind.example',
      fields: { kind: 'invoice', matches_contract: 'yes', discount_pct: '15' },
    },
  },
  {
    id: 'collections',
    name: 'Collections agent',
    who: 'Accounts receivable',
    does: 'Asks before chasing a customer, agreeing new terms or writing off a debt.',
    action: 'customer_facing',
    templates: ['over-credit', 'write-off'],
    sample: {
      summary: 'Write off the overdue balance of Lakeside Cafe',
      amount: '310.00',
      recipient: 'owner@lakeside.example',
      fields: { kind: 'write_off', days_past_due: '120', reason: 'customer closed' },
    },
  },
  {
    id: 'deal_desk',
    name: 'Deal desk agent',
    who: 'Sales, commercial leads',
    does: 'Asks before offering a discount, longer terms or a special condition.',
    action: 'customer_facing',
    templates: ['discount-ladder', 'long-terms'],
    sample: {
      summary: 'Offer 25% off the annual plan to Globex',
      amount: '9000.00',
      recipient: 'buyer@globex.example',
      fields: { kind: 'quote', discount_pct: '25', payment_terms_days: '45', deal_id: 'D-5531' },
    },
  },
  {
    id: 'payouts',
    name: 'Commissions and payouts agent',
    who: 'Sales operations, marketplaces',
    does: 'Asks before paying a commission, an affiliate or a seller.',
    action: 'money_out',
    templates: ['commission-unpaid', 'partner-no-tax', 'big-commission', 'refund-after-commission'],
    sample: {
      summary: 'Pay the September commission of Dana Reyes',
      amount: '1250.00',
      recipient: 'dana@partners.example',
      fields: { kind: 'commission', invoice_paid: 'yes', tax_id: '12-3456789', deal_id: 'D-5531' },
    },
  },
  {
    id: 'expenses',
    name: 'Expenses agent',
    who: 'Employees, finance',
    does: 'Asks before paying an employee back.',
    action: 'money_out',
    templates: ['no-receipt-expense', 'duplicate-receipt', 'monthly-per-person', 'sensitive-category'],
    sample: {
      summary: 'Pay back a client dinner to Sam Ortiz',
      amount: '132.40',
      recipient: 'sam@yourcompany.example',
      fields: { kind: 'reimbursement', category: 'meals', receipt_attached: 'yes', receipt_number: 'R-90412' },
    },
  },
  {
    id: 'subscriptions',
    name: 'Subscriptions agent',
    who: 'Subscription businesses',
    does: 'Asks before charging again, cancelling or refunding part of a period.',
    action: 'money_in',
    templates: ['charge-after-cancel'],
    sample: {
      summary: 'Retry the failed October charge of plan Pro',
      amount: '49.00',
      recipient: 'lee@customer.example',
      fields: { kind: 'charge', cancellation_requested: 'no', retry_count: '2' },
    },
  },
  {
    id: 'disputes',
    name: 'Disputes agent',
    who: 'Support',
    does: 'Asks before accepting a claim or refunding during a dispute.',
    action: 'money_out',
    templates: ['dispute-open', 'delivered-claim', 'no-return', 'same-order-twice', 'over-original'],
    sample: {
      summary: 'Refund order 88213 after an item-not-received claim',
      amount: '74.90',
      recipient: 'kim@customer.example',
      fields: { kind: 'refund', order_id: '88213', reason: 'item_not_received', delivery_status: 'delivered', dispute_open: 'no' },
    },
  },
  {
    id: 'fiscal_br',
    name: 'Tax checks agent (Brazil)',
    who: 'Tax team, accountants',
    does: 'Checks the nota fiscal, the withholdings and the CNPJ before a supplier is paid.',
    action: 'money_out',
    templates: ['no-nota', 'boleto-cnpj', 'pix-changed', 'cnpj-inactive', 'no-withholding', 'unknown-nota'],
    sample: {
      summary: 'Pagar a NF 4471 da Limpeza Total Ltda',
      amount: '2300.00',
      recipient: 'financeiro@limpezatotal.example',
      fields: { kind: 'vendor_payment', nfe_key: '3526...4471', supplier_status: 'ativa', is_service: 'yes', withholding_checked: 'no', boleto_matches_supplier: 'yes' },
    },
  },
]

/** Every string of the recipes a person reads, for the translations to cover. */
export const RECIPE_TEXTS: string[] = RECIPES.flatMap((r) => [r.name, r.who, r.does])

export const templatesOf = (recipe: Recipe): Template[] =>
  recipe.templates.map((id) => TEMPLATES.find((t) => t.id === id)!).filter(Boolean)

/** The request of a recipe as the body of POST /requests. */
export function body(recipe: Recipe): string {
  const { summary, amount, recipient, fields } = recipe.sample
  return JSON.stringify(
    { agent: recipe.id, action: recipe.action, summary, amount, currency: 'USD', recipient, fields },
    null,
    2,
  )
}
