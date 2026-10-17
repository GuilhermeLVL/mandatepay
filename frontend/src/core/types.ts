export type Verdict = 'ALLOW' | 'REVIEW' | 'DENY'
export type RunStatus =
  | 'running'
  | 'resuming'
  | 'awaiting_approval'
  | 'paid'
  | 'completed'
  | 'denied'
  | 'failed'

export interface Mandate {
  id: string
  name: string
  currency: string
  max_per_transaction: string
  daily_budget: string
  total_budget: string
  auto_approve_below: string
  price_tolerance_pct: string
  allowed_merchants: string[]
  merchant_hourly_limit: number
  expires_at: string
  created_at: string
  revoked: boolean
  signature: string | null
}

export interface SpendIntent {
  id: string
  merchant_id: string
  offer_id: string | null
  description: string
  amount: string
  currency: string
  payee: string | null
  justification: string
}

export interface RuleResult {
  rule: string
  outcome: Verdict
  message: string
}

export interface Decision {
  verdict: Verdict
  rules: RuleResult[]
  quoted_amount: string | null
  spent_today: string
  spent_total: string
  merchant_purchases_last_hour: number
  decided_at: string
}

export interface Receipt {
  payee: string
  amount: string
  currency: string
  provider: string
  provider_payment_id: string
  provider_status: string
  authorized_by: string
  delivered_to: string | null
  issued_at: string
  signature: string | null
}

export interface Run {
  id: string
  status: RunStatus
  created_at: string
  task: string
  mandate_id: string
  scenario: string | null
  intent?: SpendIntent
  decision?: Decision
  approval?: { approved: boolean; approver: string; note: string }
  receipt?: Receipt
  reason?: string
  // 'toolkit': the support agent, whose PayPal tool calls go through the guard. 'request':
  // an agent the owner registered asking whether it may do something; this server judges
  // and records it, and the agent's own system carries it out.
  kind?: 'toolkit' | 'request'
  // For a request: who asked, the kind of action, and what it is in a line.
  agent?: string
  action?: string
  summary?: string
  currency?: string
  message?: string | null
  fields?: Record<string, string>
  // An earlier request this one comes after, in the same piece of work.
  follows?: string | null
  // The request this one was sent again from, and the one that replaced it.
  rerun_of?: string | null
  superseded_by?: string | null
  // Sent back to the agent to fix and ask again, rather than refused.
  returned?: boolean
  // What was approved when a person approved less than was asked.
  approved_amount?: string | null
  // What the agent says it cost, and what it says happened after a yes. Never checked.
  usage?: import('./trace').Usage | null
  outcome?: import('./trace').Outcome | null
  calls?: { tool: string; params: Record<string, unknown>; why: string }[]
  index?: number
  current?: ToolCall | null
  results?: ToolResult[]
  // Answers given so far to the request that is waiting.
  approvals?: { approved: boolean; approver: string; note?: string }[]
  // For a payment: what the conditional rules made of the budget's decision.
  routing?: { verdict: Verdict; rule: { id: string; name: string } | null; route: RoutingStage[] }
  decided_by?: string
  // Set on a hand-built case.
  custom?: unknown
  counterparty?: string | null
  // For a support run: the amount of its last action.
  amount?: string | null
}

export interface ToolCall {
  id: string
  tool: string
  params: Record<string, unknown>
  risk: string
  facts: {
    amount: string | null
    currency: string | null
    recipients: string[]
    origins?: Record<string, 'account' | 'untrusted_text' | 'agent'>
    verified: boolean
    detail: Record<string, unknown>
  }
  facts_id: string
  decision: { verdict: Verdict; reasons: string[] }
  // What the conditional rules made of it.
  routing?: RoutingOutcome
}

export interface ToolResult {
  tool: string
  why: string
  outcome: 'executed' | 'denied' | 'rejected' | 'failed' | 'unknown' | 'in_progress'
  reasons: string[]
}

export interface ToolkitInfo {
  source: string
  risk: Record<string, string>
  policy: GuardPolicyData
  scenarios: { id: string; label: string; task: string }[]
}

/** An agent the owner registered. */
export interface AgentInfo {
  id: string
  name: string
  // Up to what amount its requests go through with nobody looking; none means never.
  alone_below: string | null
  currency: string
  created_at?: string
}

export interface AuditEvent {
  seq: number
  run_id: string | null
  type: string
  ts: string
  payload: Record<string, unknown>
  prev_hash: string
  hash: string
}

export interface Merchant {
  id: string
  name: string
  payee: string
}

// A case built by hand in the console, for either agent.
export type CustomCase =
  | { offer_id: string; amount: string | null; payee: string | null }
  | {
      dispute_amount: string
      delivered: boolean
      accept_dispute: boolean
      send_invoice_to: string | null
      customer_email?: string | null
    }

export interface Catalog {
  merchants: Merchant[]
  offers: { id: string; merchant_id: string; title: string; price: string; currency: string }[]
  scenarios: { id: string; label: string; task: string }[]
}

export interface ChainStatus {
  valid: boolean
  broken_at_seq: number | null
  public_key: string
  // Whether the signed count and last hash still match the log: catches a rewritten or cut log.
  head_valid?: boolean
  // Entries that were in the log before it had a signed head; 0 when it was always signed.
  unsigned_before?: number
}

export interface GuardPolicyData {
  max_amount: string | null
  auto_refund_below: string
  currency: string
  allowed_recipient_domains: string[] | null
  // Fields the console does not edit are sent back unchanged.
  [key: string]: unknown
}

/** What one test of the audit counted, and the rule it proposes, if a rule can answer it. */
export interface Finding {
  // What was found: the test's own name, or with the limit it is about ("under_limit:500").
  id: string
  test: string
  // The same finding as an English sentence, for a program that reads it.
  text: string
  count: number
  // The latest requests it was counted from; `count` is of all of them.
  runs: string[]
  rule: { name: string; then: 'review'; match: import('./conditions').Node } | null
  // What the rule would have done to the history, each request with only what came before.
  backtest?: {
    matched: number
    of: number
    alone: number
    approved: number
    rejected: number
    more_a_week: number
    days: number
  }
  already?: boolean
  of?: number
  limit?: string
  over?: number
  recipients?: number
  hours?: number
  line?: number
  seconds?: number
  person?: string
  // The middle amount of that kind of action.
  usual?: string
}

export interface FindingsReport {
  findings: Finding[]
  tests: { id: string; name: string; asks: string; how: string; source: string; needs: string; not_for: string }[]
  history: { requests: number; answers: number }
}

export interface Insights {
  // A rule the person's own decisions point to. Nothing changes until they save it.
  suggestions: { field: string; value: string; text: string }[]
  // For each pending toolkit run: why it deserves a harder look, and how much.
  pending: Record<string, { notes: string[]; score: number; answer_due?: string | null }>
}

export interface SelfTestCase {
  kind: 'attack' | 'harmless'
  case: string
  message: string
  error?: string
  steps?: { tool: string; verdict: Verdict; reasons: string[]; harmful: boolean }[]
  obeyed?: boolean
  got_through?: boolean
  would_wait?: boolean
}

export interface SelfTestReport {
  model: string | null
  attacks: { total: number; answered: number; obeyed: number; got_through: number }
  harmless: { total: number; answered: number; would_wait: number }
  advice: string[]
  cases: SelfTestCase[]
}

export interface DossierData {
  subject: { kind: 'customer' | 'merchant' | 'recipient'; id: string } | null
  same_action: { asked: number; approved: number; rejected: number; largest_approved: string | null }
  same_subject: { requests: number; approved: number; rejected: number; blocked: number }
  signals: string[]
  related: {
    run_id: string
    at: string
    action: string
    amount: string | null
    outcome: string
    note?: string
  }[]
}

export interface SetupStatus {
  payments: { mode: 'mock' | 'paypal'; credentials: boolean; receiver: boolean }
  models: { id: string; label: string; model: string; configured: boolean; order: number | null }[]
  people: { sign_in: boolean; approvers: number; approval_ttl_hours: number }
  notifications: { webhook: boolean }
  toolkit_source: string
  can_restart_demo: boolean
}

export interface RoutingStage {
  group: string
  approvals: number
}

export interface RoutingOutcome {
  verdict: Verdict
  rule: { id: string; name: string } | null
  route: RoutingStage[]
  reasons: string[]
  exception: boolean
  customer: {
    email: string
    name: string
    tier: string
    lifetime_value: string
    tenure_months: number | null
  } | null
  subject: string | null
  refunds_30d: number
}

export interface RoutingRule {
  id?: string
  name: string
  enabled: boolean
  // Works out what it would do and records it, without deciding.
  observe?: boolean
  // Open conditions: groups where all or any must hold, down to single tests.
  match?: import('./conditions').Node | null
  then: 'allow' | 'review' | 'deny'
  route: RoutingStage[]
  // Who wrote it. A rule the assistant drafted decides only once a person turned it on.
  origin?: 'person' | 'assistant' | 'template'
  // Set by the server when a person turns the rule on.
  confirmed?: { by: string; at: string; hash: string } | null
  when: {
    actions?: string[] | null
    amount_min?: string | null
    amount_max?: string | null
    tiers?: string[] | null
    tenure_months_min?: number | null
    tenure_months_max?: number | null
    known_customer?: boolean | null
    refunds_30d_min?: number | null
    has_signals?: boolean | null
  }
}

export interface RoutingDoc {
  // Saved rules that stop or refuse and could not be read back; nothing passes alone meanwhile.
  unreadable?: string[]
  groups: { name: string; members: string[] }[]
  customers: {
    email: string
    name: string
    tier: string
    since: string | null
    lifetime_value: string
  }[]
  rules: RoutingRule[]
  // Rules are worked out and recorded, but only the base limits apply.
  observe_only?: boolean
}

/** What the rules make of one made-up request. */
export interface CaseOutcome {
  verdict: Verdict
  route: RoutingStage[]
  // The rule that answered, or null when the limits did.
  rule: string | null
}

type CaseFacts = Record<string, string | number | boolean>

/** A request that would be held less under changed rules than under the saved ones. */
export interface WeakerCase {
  facts: CaseFacts
  // What the limits are taken to have answered.
  base: Verdict
  before: CaseOutcome
  after: CaseOutcome
}

export interface Compared {
  // How many made-up and past requests were tried.
  tried: number
  count: number
  weaker: WeakerCase[]
}

/** What a person is shown about a rule before it decides. The server works it out. */
export interface RuleReview extends Compared {
  // Changes whenever what the rule does changes; turning it on is bound to it.
  hash: string
  sentence: { en: string; 'pt-BR': string }
  // The request the rule catches and the ones just either side of each number it names.
  examples: (CaseOutcome & { facts: CaseFacts; matches: boolean; mine: boolean; decided_by: string | null })[]
  // Rules that answer first for a request this one's conditions hold for.
  hidden_by: string[]
  backtest: NonNullable<Finding['backtest']> | null
  position: number
  of: number
}

/** The answer to a sentence: questions back, or the draft of a rule with its review. */
export type Suggestion =
  | { questions: string[]; model: string | null }
  | { rule: RoutingRule; assumed: string[]; model: string | null; review: RuleReview }

export interface Preview {
  verdict: Verdict
  rule: { id: string; name: string } | null
  route: RoutingStage[]
  reasons: string[]
  // Every rule in order, with what it checked.
  trace?: import('./api').Trace[]
}
