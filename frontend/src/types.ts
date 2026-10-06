export type Verdict = 'ALLOW' | 'REVIEW' | 'DENY'
export type RunStatus = 'running' | 'resuming' | 'awaiting_approval' | 'paid' | 'denied' | 'failed'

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

export interface Catalog {
  merchants: Merchant[]
  scenarios: { id: string; label: string; task: string }[]
}

export interface ChainStatus {
  valid: boolean
  broken_at_seq: number | null
  public_key: string
}
