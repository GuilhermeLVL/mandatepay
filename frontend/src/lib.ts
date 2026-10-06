import type { AuditEvent, Decision, Mandate, RunStatus, SpendIntent } from './types'

export function money(amount: string | number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(amount))
}

export function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour12: false })
}

/** True for things that just happened, so only live arrivals animate, not history. */
export function isFresh(iso: string | undefined, windowMs = 2500, now = Date.now()): boolean {
  return iso !== undefined && now - Date.parse(iso) < windowMs
}

export type Tone = 'neutral' | 'ok' | 'hold' | 'stop'

export const STATUS: Record<RunStatus, { label: string; tone: Tone }> = {
  running: { label: 'Agent working', tone: 'neutral' },
  resuming: { label: 'Resuming', tone: 'neutral' },
  awaiting_approval: { label: 'Waiting for you', tone: 'hold' },
  paid: { label: 'Paid', tone: 'ok' },
  denied: { label: 'Blocked', tone: 'stop' },
  failed: { label: 'Failed', tone: 'stop' },
}

export interface DiffRow {
  label: string
  requested: string
  allowed: string
  ok: boolean
}

/** What the agent asked for next to what the mandate allows, one row per limit. */
export function spendDiff(intent: SpendIntent, decision: Decision, mandate: Mandate): DiffRow[] {
  const failed = new Set(decision.rules.filter((r) => r.outcome !== 'ALLOW').map((r) => r.rule))
  const c = intent.currency
  const after = (spent: string) => money(Number(spent) + Number(intent.amount), c)
  const rows: DiffRow[] = [
    {
      label: 'Merchant',
      requested: intent.merchant_id,
      allowed: mandate.allowed_merchants.join(', ') || 'none',
      ok: !failed.has('merchant_allowlist') && !failed.has('merchant_registry'),
    },
    {
      label: 'Auto-approve limit',
      requested: money(intent.amount, c),
      allowed: `up to ${money(mandate.auto_approve_below, c)}`,
      ok: !failed.has('auto_approve_threshold'),
    },
    {
      label: 'Per-purchase cap',
      requested: money(intent.amount, c),
      allowed: `up to ${money(mandate.max_per_transaction, c)}`,
      ok: !failed.has('per_transaction_cap'),
    },
    {
      label: 'Spent today after this',
      requested: after(decision.spent_today),
      allowed: `up to ${money(mandate.daily_budget, c)}`,
      ok: !failed.has('daily_budget'),
    },
    {
      label: 'Mandate total after this',
      requested: after(decision.spent_total),
      allowed: `up to ${money(mandate.total_budget, c)}`,
      ok: !failed.has('total_budget'),
    },
  ]
  if (decision.quoted_amount !== null) {
    rows.splice(1, 0, {
      label: 'Listed price',
      requested: money(intent.amount, c),
      allowed: `${money(decision.quoted_amount, c)} (+${Number(mandate.price_tolerance_pct)}%)`,
      ok: !failed.has('price_drift'),
    })
  }
  return rows
}

/** Plain-language line for one audit event in a run's timeline. */
export function describeEvent(e: AuditEvent): { title: string; detail?: string; tone: Tone } {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = e.payload as Record<string, any>
  switch (e.type) {
    case 'run_started':
      return { title: 'Task handed to the agent', detail: p.task, tone: 'neutral' }
    case 'agent_planning':
      return { title: 'Agent is choosing what to buy', tone: 'neutral' }
    case 'spend_intent':
      return {
        title: `Agent wants to pay ${money(p.amount, p.currency)} to ${p.payee ?? p.merchant_id}`,
        detail: p.justification,
        tone: 'neutral',
      }
    case 'risk_decision': {
      const failed = (p.rules as { outcome: string }[]).filter((r) => r.outcome !== 'ALLOW').length
      const rules = `${failed} rule${failed === 1 ? '' : 's'}`
      if (p.verdict === 'ALLOW') return { title: 'Firewall cleared it: every rule passed', tone: 'ok' }
      if (p.verdict === 'REVIEW')
        return { title: `Firewall paused it: ${rules} need a human`, tone: 'hold' }
      return { title: `Firewall blocked it: ${rules} failed`, tone: 'stop' }
    }
    case 'approval_requested':
      return { title: 'Agent frozen until someone decides', tone: 'hold' }
    case 'human_decision':
      return p.approved
        ? { title: `Approved by ${p.approver}`, detail: p.note || undefined, tone: 'ok' }
        : { title: `Rejected by ${p.approver}`, detail: p.note || undefined, tone: 'stop' }
    case 'payment_executed':
      return {
        title: `${money(p.amount, p.currency)} paid via ${p.provider}`,
        detail: `Payment ${p.provider_payment_id} (${p.provider_status})`,
        tone: 'ok',
      }
    case 'payment_blocked':
      return { title: 'No money moved', detail: p.reason, tone: 'stop' }
    case 'payment_failed':
      return { title: 'Payment provider refused the payment', detail: p.error, tone: 'stop' }
    case 'run_failed':
      return { title: 'Run crashed', detail: p.error, tone: 'stop' }
    case 'run_finished':
      return { title: 'Run closed', tone: 'neutral' }
    default:
      return { title: e.type.replaceAll('_', ' '), tone: 'neutral' }
  }
}
