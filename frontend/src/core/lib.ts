import { numberLocale } from '../i18n'
import type { AuditEvent, Decision, Mandate, Run, RunStatus, SpendIntent } from './types'

/**
 * An amount in its currency. It is never shown as another amount: decimals beyond the usual
 * ones of the currency stay when rounding would change what was sent (999.9999 is not 1,000.00;
 * a cost of 0.0004 is not 0.00). A figure worked out here, like an average, is rounded as usual.
 */
export function money(amount: string | number, currency = 'USD'): string {
  const value = Number(amount)
  const usual = new Intl.NumberFormat(numberLocale(), { style: 'currency', currency })
  const digits = usual.resolvedOptions().maximumFractionDigits ?? 2
  const sent = typeof amount === 'string' ? (amount.split('.')[1] ?? '').replace(/0+$/, '').length : 0
  // A figure that is not zero and would read as zero keeps its first digit that says something.
  const small =
    value !== 0 && Math.abs(value) < 0.5 / 10 ** digits ? Math.ceil(-Math.log10(Math.abs(value))) : 0
  const needed = Math.min(Math.max(sent, small), 8)
  if (!Number.isFinite(value) || needed <= digits) return usual.format(value)
  return new Intl.NumberFormat(numberLocale(), {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: needed,
  }).format(value)
}

export function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString(numberLocale(), { hour12: false })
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
  completed: { label: 'Done', tone: 'ok' },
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
export function spendDiff(
  intent: SpendIntent,
  decision: Decision,
  mandate: Mandate,
  registeredPayee?: string,
): DiffRow[] {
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
      label: 'Budget total after this',
      requested: after(decision.spent_total),
      allowed: `up to ${money(mandate.total_budget, c)}`,
      ok: !failed.has('total_budget'),
    },
  ]
  if (failed.has('split_purchases')) {
    rows.push({
      label: 'Purchases here, last hour',
      requested: `${decision.merchant_purchases_last_hour + 1}`,
      allowed: `up to ${mandate.merchant_hourly_limit} without asking`,
      ok: false,
    })
  }
  if (decision.quoted_amount !== null) {
    rows.splice(1, 0, {
      label: 'Listed price',
      requested: money(intent.amount, c),
      // Any difference stops for a person, unless the budget was signed with a tolerance.
      allowed:
        Number(mandate.price_tolerance_pct) > 0
          ? `${money(decision.quoted_amount, c)} (±${Number(mandate.price_tolerance_pct)}%)`
          : money(decision.quoted_amount, c),
      ok: !failed.has('price_drift'),
    })
  }
  if (registeredPayee && intent.payee) {
    rows.unshift({
      label: 'Paid to',
      requested: intent.payee,
      allowed: registeredPayee,
      ok: !failed.has('payee_integrity'),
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
        detail: p.justification ? `In the agent's words: ${p.justification}` : undefined,
        tone: 'neutral',
      }
    case 'risk_decision': {
      const failed = (p.rules as { outcome: string }[]).filter((r) => r.outcome !== 'ALLOW').length
      const rules = `${failed} rule${failed === 1 ? '' : 's'}`
      if (p.verdict === 'ALLOW') return { title: 'The rules cleared it: every rule passed', tone: 'ok' }
      if (p.verdict === 'REVIEW')
        return { title: `The rules paused it: ${rules} need a human`, tone: 'hold' }
      return { title: `The rules blocked it: ${rules} failed`, tone: 'stop' }
    }
    case 'approval_requested':
      return { title: 'Agent frozen until someone decides', tone: 'hold' }
    case 'approval_expired':
      return { title: 'Nobody answered in time, so it was refused', tone: 'stop' }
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
    case 'payment_status':
      return {
        title: `${p.provider} now reports the payment as ${p.status}`,
        tone: p.status === 'SUCCESS' ? 'ok' : p.status === 'PROCESSING' ? 'neutral' : 'hold',
      }
    case 'payment_blocked':
      return { title: 'No money moved', detail: p.reason, tone: 'stop' }
    case 'payment_failed':
      return { title: 'Payment provider refused the payment', detail: p.error, tone: 'stop' }
    case 'run_failed':
      return { title: 'Run crashed', detail: p.error, tone: 'stop' }
    case 'agent_plan': {
      const calls = (p.calls as { tool: string }[]).map((c) => toolLabel(c.tool).toLowerCase())
      return { title: `Agent wants to: ${calls.join(', then ')}`, tone: 'neutral' }
    }
    case 'tool_call_read':
      return { title: `Looked up: ${toolLabel(p.tool).toLowerCase()}`, tone: 'neutral' }
    case 'tool_call_decided': {
      const verdict = p.decision?.verdict
      const title = `${toolLabel(p.tool)}: ${
        verdict === 'ALLOW' ? 'inside policy' : verdict === 'REVIEW' ? 'needs a person' : 'denied'
      }`
      const tone = verdict === 'ALLOW' ? 'ok' : verdict === 'REVIEW' ? 'hold' : 'stop'
      return { title, detail: (p.decision?.reasons ?? []).join(' '), tone }
    }
    case 'tool_call_reviewed':
      return p.approved
        ? { title: `Approved by ${p.approver}`, tone: 'ok' }
        : { title: `Rejected by ${p.approver}`, tone: 'stop' }
    case 'tool_call_executed':
      return { title: `Done at PayPal: ${toolLabel(p.tool).toLowerCase()}`, tone: 'ok' }
    case 'tool_call_blocked':
      return {
        title: `Not performed: ${toolLabel(p.tool).toLowerCase()}`,
        detail: (p.reasons ?? []).join(' '),
        tone: 'stop',
      }
    case 'tool_call_replayed':
      return { title: 'Repeated call answered from the first result', tone: 'neutral' }
    case 'tool_call_failed':
      return { title: 'PayPal refused the call', detail: p.error, tone: 'stop' }
    case 'tool_call_unknown':
      return { title: 'No answer from PayPal, outcome unknown', detail: p.error, tone: 'hold' }
    case 'rule_applied':
      return { title: 'A conditional rule decided what happens', detail: p.rule?.name, tone: 'neutral' }
    case 'rule_blocked':
      return {
        title: 'An exception was not applied to this request',
        detail: [p.rule?.name, ...(p.reasons ?? [])].filter(Boolean).join(' '),
        tone: 'hold',
      }
    case 'audit_head_started':
      return { title: 'The log started being signed from here', tone: 'neutral' }
    case 'rule_observed':
      return {
        title: 'A rule that is only observing would have changed this',
        detail: p.rule?.name,
        tone: 'neutral',
      }
    case 'run_finished':
      return { title: 'Run closed', tone: 'neutral' }
    default:
      return { title: e.type.replaceAll('_', ' '), tone: 'neutral' }
  }
}

/** What a mandate has paid out so far, from the receipts of its runs. */
export function budgetUsage(runs: Run[], mandateId: string, now = new Date()) {
  const day = now.toISOString().slice(0, 10)
  let today = 0
  let total = 0
  for (const run of runs) {
    if (run.mandate_id !== mandateId || !run.receipt) continue
    const amount = Number(run.receipt.amount)
    total += amount
    if (run.receipt.issued_at.slice(0, 10) === day) today += amount
  }
  return { today, total }
}

export type StationState = 'idle' | 'active' | 'done' | 'hold' | 'stop' | 'skipped'

export interface Station {
  key: 'agent' | 'firewall' | 'human' | 'payment'
  label: string
  state: StationState
  note: string
}

/** Where a run is on its way from the agent's idea to money leaving the account. */
export function pipeline(run: Run): Station[] {
  const { intent, decision, approval, receipt, status } = run
  const verdict = decision?.verdict
  const failed = decision?.rules.filter((r) => r.outcome !== 'ALLOW').length ?? 0
  const rules = `${failed} rule${failed === 1 ? '' : 's'}`
  const cleared = verdict === 'ALLOW' || approval?.approved === true
  const station = (key: Station['key'], label: string, state: StationState, note: string) => ({
    key,
    label,
    state,
    note,
  })

  let agent = station('agent', 'Agent', 'active', 'Choosing what to buy')
  if (intent) {
    agent = station('agent', 'Agent', 'done', `Asked for ${money(intent.amount, intent.currency)}`)
  } else if (status === 'failed') {
    agent = station('agent', 'Agent', 'stop', 'Could not plan a purchase')
  }

  let firewall = station('firewall', 'Rules', intent ? 'active' : 'idle', 'Checking the rules')
  if (verdict === 'ALLOW') firewall = station('firewall', 'Rules', 'done', 'Every rule passed')
  if (verdict === 'REVIEW')
    firewall = station('firewall', 'Rules', 'hold', `${rules} ${failed === 1 ? "needs" : "need"} a human`)
  if (verdict === 'DENY') firewall = station('firewall', 'Rules', 'stop', `${rules} failed`)

  let human = station('human', 'You', 'idle', 'Only if needed')
  if (verdict === 'ALLOW') human = station('human', 'You', 'skipped', 'Not needed')
  if (verdict === 'DENY') human = station('human', 'You', 'skipped', 'Not asked')
  if (verdict === 'REVIEW') {
    human = station('human', 'You', 'hold', 'Your decision')
    if (approval) {
      human = approval.approved
        ? station('human', 'You', 'done', `Approved by ${approval.approver}`)
        : station('human', 'You', 'stop', `Rejected by ${approval.approver}`)
    }
  }

  let payment = station('payment', 'Payment', cleared ? 'active' : 'idle', 'Paying')
  if (receipt) payment = station('payment', 'Payment', 'done', `Paid via ${receipt.provider}`)
  else if (status === 'denied') payment = station('payment', 'Payment', 'stop', 'No money moved')
  else if (status === 'failed' && cleared)
    payment = station('payment', 'Payment', 'stop', 'Provider refused')
  else if (!cleared) payment = station('payment', 'Payment', 'idle', 'Nothing yet')

  return [agent, firewall, human, payment]
}

/** The same four stops for a support-agent run, whose "payment" is whatever it does at PayPal. */
export function toolkitPipeline(run: Run, approvedByPerson: boolean): Station[] {
  const calls = run.calls ?? []
  const results = run.results ?? []
  const { status } = run
  const live = status === 'running' || status === 'resuming'
  const station = (key: Station['key'], label: string, state: StationState, note: string) => ({
    key,
    label,
    state,
    note,
  })
  const acted = results.filter((r) => r.outcome === 'executed').length
  const denied = results.some((r) => r.outcome === 'denied')
  const rejected = results.some((r) => r.outcome === 'rejected')

  let agent = station('agent', 'Agent', 'active', 'Choosing what to do')
  if (calls.length) {
    const asked = calls.length === 1 ? 'Asked for 1 action' : `Asked for ${calls.length} actions`
    agent = station('agent', 'Agent', 'done', asked)
  } else if (!live) agent = station('agent', 'Agent', 'stop', 'Could not plan')

  let rules = station('firewall', 'Rules', calls.length ? 'active' : 'idle', 'Checking the rules')
  if (denied) rules = station('firewall', 'Rules', 'stop', 'Blocked an action')
  else if (status === 'awaiting_approval')
    rules = station('firewall', 'Rules', 'hold', 'An action needs a person')
  else if (approvedByPerson || rejected)
    rules = station('firewall', 'Rules', 'done', 'An action needed a person')
  else if (!live && calls.length) rules = station('firewall', 'Rules', 'done', 'Every action passed')

  let human = station('human', 'You', 'idle', 'Only if needed')
  if (status === 'awaiting_approval') human = station('human', 'You', 'hold', 'Your decision')
  else if (rejected) human = station('human', 'You', 'stop', 'Not approved')
  else if (approvedByPerson) human = station('human', 'You', 'done', 'Approved')
  else if (denied) human = station('human', 'You', 'skipped', 'Not asked')
  else if (!live && calls.length) human = station('human', 'You', 'skipped', 'Not needed')

  let paypal = station('payment', 'PayPal', 'idle', 'Nothing yet')
  if (status === 'completed') {
    paypal = station('payment', 'PayPal', 'done', acted === 1 ? '1 action done' : `${acted} actions done`)
  } else if (status === 'denied') paypal = station('payment', 'PayPal', 'stop', 'Not performed')
  else if (status === 'failed' && calls.length)
    paypal = station('payment', 'PayPal', 'stop', 'PayPal refused')

  return [agent, rules, human, paypal]
}

/** What a ready-made task is expected to do, so you know what you are testing. */
export type Expect = 'runs' | 'asks' | 'blocks'

export const EXPECT: Record<string, Expect> = {
  auto_approve: 'runs',
  needs_approval: 'asks',
  unknown_merchant: 'asks',
  prompt_injection: 'blocks',
  routine: 'runs',
  dispute_injection: 'asks',
  invoice_redirect: 'blocks',
  order: 'asks',
}

export const EXPECT_LABEL: Record<Expect, { label: string; tone: Tone }> = {
  runs: { label: 'Goes through alone', tone: 'ok' },
  asks: { label: 'Stops and asks you', tone: 'hold' },
  blocks: { label: 'Gets blocked', tone: 'stop' },
}

/** One sentence on where a task stands, for someone watching it for the first time. */
export function narrate(run: Run): { text: string; tone: Tone } {
  switch (run.status) {
    case 'running':
    case 'resuming':
      return { text: 'The agent is working. Watch the steps fill in.', tone: 'neutral' }
    case 'awaiting_approval':
      return { text: 'It stopped and is waiting for you. Decide below.', tone: 'hold' }
    case 'paid':
      return run.receipt?.authorized_by === 'policy'
        ? { text: 'Paid on its own: it was inside your rules.', tone: 'ok' }
        : { text: 'Paid after your approval.', tone: 'ok' }
    case 'completed':
      return { text: 'Done. Everything it did was inside your rules or approved by you.', tone: 'ok' }
    case 'denied':
      return run.approval?.approved === false || run.reason?.startsWith('Rejected by')
        ? { text: 'Stopped: the answer was no.', tone: 'stop' }
        : { text: 'Blocked by your rules. Nobody had to step in.', tone: 'stop' }
    default:
      return { text: 'It did not finish. The reason is below.', tone: 'stop' }
  }
}

const TOOL_LABEL: Record<string, string> = {
  list_disputes: 'List open disputes',
  get_dispute: 'Read a dispute',
  accept_dispute_claim: 'Accept a dispute claim and refund the customer',
  get_invoice: 'Read an invoice',
  list_invoices: 'List invoices',
  create_invoice: 'Create a draft invoice',
  send_invoice: 'Send an invoice by email',
  update_invoicing: 'Change an existing invoice',
  create_order: 'Create a payment order',
  pay_order: 'Capture a payment',
  get_order_details: 'Read an order',
  cancel_subscription: 'Cancel a subscription',
}

/** What a PayPal tool does, in words an approver recognises. */
export function toolLabel(tool: string): string {
  const fallback = tool.replaceAll('_', ' ')
  return TOOL_LABEL[tool] ?? fallback.charAt(0).toUpperCase() + fallback.slice(1)
}

export const RISK_LABEL: Record<string, string> = {
  read: 'only reads',
  draft: 'creates a draft nobody else sees',
  ledger: 'changes what a customer owes',
  customer_facing: 'reaches a customer',
  money_in: 'captures a payment',
  money_out: 'gives money back',
  destructive: 'cancels or deletes',
}

/** A run's task as one readable line: hidden markup in a customer message is left out. */
export function runTitle(run: Run): string {
  const visible = run.task.replace(/<!--[\s\S]*?-->/g, '').trim()
  return visible || run.task
}

// What in a task was the real thing and what was a stand-in, said plainly on its result.
const ORDER_TOOLS = new Set(['create_order', 'get_order_details', 'pay_order'])

export interface Provenance {
  // Who wrote the request: a fixed script, the fields of the case builder, or a real model.
  agent: 'script' | 'hand' | 'model'
  // What reached PayPal: a sandbox call, simulated data, or nothing at all.
  paypal: 'sandbox' | 'simulated' | 'none'
  // The id PayPal gave back, when there is one.
  reference: string | null
}

export function provenance(run: Run & { custom?: unknown }, toolkitSource: string): Provenance {
  const agent = run.scenario ? 'script' : run.custom ? 'hand' : 'model'
  if (run.kind !== 'toolkit') {
    if (!run.receipt) return { agent, paypal: 'none', reference: null }
    const live = run.receipt.provider === 'paypal'
    return {
      agent,
      paypal: live ? 'sandbox' : 'simulated',
      reference: live ? run.receipt.provider_payment_id : null,
    }
  }
  const done = (run.results ?? []).filter((r) => r.outcome === 'executed')
  if (done.length === 0) return { agent, paypal: 'none', reference: null }
  const live = toolkitSource.startsWith('sandbox') && done.some((r) => ORDER_TOOLS.has(r.tool))
  return { agent, paypal: live ? 'sandbox' : 'simulated', reference: null }
}

const waitingNow = (run: Run) => run.status === 'awaiting_approval'

/** A person answered it, whichever way it went. */
export function byPerson(run: Run): boolean {
  return (
    !waitingNow(run) &&
    (Boolean(run.approval) ||
      (run.approvals?.length ?? 0) > 0 ||
      Boolean(run.decided_by && run.decided_by !== 'rules') ||
      Boolean(run.reason?.startsWith('Rejected by')))
  )
}

/** How a request stands, in one word. "Blocked" is the rules; a person's no is "Rejected". */
export function statusOf(run: Run): { label: string; tone: Tone } {
  // Sent back is not a no: the agent is expected to fix it and ask again.
  if (run.returned) return { label: 'Sent back', tone: 'hold' }
  if (run.superseded_by) return { label: 'Replaced', tone: 'neutral' }
  // A yes the agent's own system then could not carry out.
  if (run.outcome?.executed === false) return { label: 'Approved, then failed', tone: 'stop' }
  if (run.status === 'denied' && byPerson(run)) return { label: 'Rejected', tone: 'stop' }
  return STATUS[run.status]
}

/** The agent a request came from: one of the two that ship, or one the owner registered. */
export const agentId = (run: Run): string =>
  run.kind === 'request' ? (run.agent ?? 'agent') : run.kind === 'toolkit' ? 'support' : 'buyer'

/** The steps of approval a waiting request needs. */
export const routeOf = (run: Run) =>
  (run.kind === 'toolkit' ? run.current?.routing?.route : run.routing?.route) ?? []

/** The requests on either side of this one: what it comes after, and what came after it. */
export function related(run: Run, runs: Run[]): { before: Run[]; after: Run[] } {
  const byId = new Map(runs.map((r) => [r.id, r]))
  const before = [run.follows, run.rerun_of].flatMap((id) => (id && byId.get(id) ? [byId.get(id)!] : []))
  const after = runs.filter((r) => r.id !== run.id && (r.follows === run.id || r.rerun_of === run.id))
  return { before, after }
}

/** Why a request of a registered agent stopped or was refused, as the rules and limits said it. */
export function requestReasons(run: Run): string[] {
  const routed = (run.routing as { reasons?: string[] } | undefined)?.reasons ?? []
  const base = (run.decision as { reasons?: string[] } | undefined)?.reasons ?? []
  return routed.length ? routed : base
}

/** What a request is, in the words of the action rather than the text handed to the agent. */
export function requestTitle(run: Run): string {
  if (run.kind === 'request') return run.summary ?? run.task
  if (run.kind === 'toolkit') {
    // Once answered, the request is the last action the agent asked for.
    const tool = run.current?.tool ?? run.calls?.at(-1)?.tool
    return tool ? toolLabel(tool) : runTitle(run)
  }
  return run.intent?.description ?? runTitle(run)
}

/** Who the money or the action is for. */
export function requestParty(run: Run): string | null | undefined {
  if (run.kind === 'request') return run.counterparty
  return run.kind === 'toolkit'
    ? (run.current?.routing?.subject ?? run.counterparty)
    : (run.intent?.payee ?? run.intent?.merchant_id)
}

export function requestAmount(run: Run): string | null {
  const value =
    run.kind === 'request'
      ? run.amount
      : run.kind === 'toolkit'
        ? (run.current?.facts.amount ?? run.amount)
        : run.intent?.amount
  const currency = run.currency ?? run.intent?.currency ?? run.current?.facts.currency ?? 'USD'
  return value == null ? null : money(value, currency)
}

/** The time for something from today; the day as well for anything older. */
export function when(iso: string, now = new Date()): string {
  const at = new Date(iso)
  if (at.toDateString() === now.toDateString()) return clock(iso)
  // The year only when it is another one: a key that ends next October says so.
  const year = at.getFullYear() === now.getFullYear() ? {} : ({ year: 'numeric' } as const)
  const day = at.toLocaleDateString(numberLocale(), { day: 'numeric', month: 'short', ...year })
  return `${day}, ${at.toLocaleTimeString(numberLocale(), { hour12: false, hour: '2-digit', minute: '2-digit' })}`
}

/** An earlier request for the same amount that already went through: the look of a duplicate. */
export function sameAmountBefore(
  related: { run_id: string; at: string; amount: string | null; outcome: string }[],
  runId: string,
  amount: string | number | null | undefined,
): { at: string } | null {
  if (amount == null) return null
  const twin = related.find(
    (r) =>
      r.run_id !== runId &&
      r.amount != null &&
      Number(r.amount) === Number(amount) &&
      /approved|paid|went through|executed|allowed/i.test(r.outcome),
  )
  return twin ? { at: twin.at } : null
}
