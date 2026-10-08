// What happened to one request, step by step: what came in, what the rules and people did,
// what went out, how long each part took and what it cost. Read from the log.
import { ACTION_LABEL } from './conditions'
import { STATUS } from './lib'
import type { AuditEvent, Run, RunStatus } from './types'

// A label, its value, and whether the value is a word of this app (shown in the reader's
// language) rather than text of the business or of the agent (shown as it is).
export type Fact = [label: string, value: string, word?: boolean]

const VERDICT: Record<string, string> = { ALLOW: 'Goes through alone', REVIEW: 'Needs approval', DENY: 'Never allowed' }

export type Level = 'info' | 'wait' | 'ok' | 'stop' | 'error'
export interface Step {
  seq: number
  at: string
  type: string
  label: string
  level: Level
  // Since the request started, and since the step before, in milliseconds.
  sinceStart: number
  sincePrevious: number
  // The few facts of the step worth a line: a verdict, a rule, a name, an error.
  facts: Fact[]
}

const LABEL: Record<string, [string, Level]> = {
  run_started: ['The request came in', 'info'],
  agent_planning: ['The agent is working out what to do', 'info'],
  agent_plan: ['The agent said what it wants to do', 'info'],
  spend_intent: ['The agent said what it wants to buy', 'info'],
  risk_decision: ['The signed budget was checked', 'info'],
  tool_call_read: ['The agent read from PayPal', 'info'],
  tool_call_decided: ['The limits of the agent were checked', 'info'],
  request_decided: ['The limits of the agent were checked', 'info'],
  rule_applied: ['A rule decided', 'info'],
  rule_observed: ['A rule that only observes would have acted', 'info'],
  rule_blocked: ['A rule would have let it through and was not allowed to', 'stop'],
  approval_requested: ['A person was asked', 'wait'],
  approval_recorded: ['A person approved one step', 'ok'],
  approval_forwarded: ['It was handed to another group', 'wait'],
  approval_expired: ['Nobody answered in time', 'stop'],
  human_decision: ['A person answered', 'info'],
  tool_call_reviewed: ['A person answered', 'info'],
  request_reviewed: ['A person answered', 'info'],
  request_superseded: ['It was replaced by a new request', 'stop'],
  payment_executed: ['The payment was made', 'ok'],
  payment_blocked: ['The payment was blocked', 'stop'],
  payment_failed: ['The payment failed', 'error'],
  payment_status: ['PayPal reported on the payment', 'info'],
  tool_call_executed: ['The action ran on PayPal', 'ok'],
  tool_call_blocked: ['The action was stopped', 'stop'],
  tool_call_replayed: ['The action had already run and was not repeated', 'info'],
  tool_call_failed: ['The action failed on PayPal', 'error'],
  tool_call_unknown: ['PayPal did not say whether the action ran', 'error'],
  notification_sent: ['A notice was sent', 'info'],
  notification_failed: ['A notice could not be sent', 'error'],
  request_outcome: ['The agent reported what it did', 'info'],
  run_finished: ['The request ended', 'info'],
  run_failed: ['The request failed', 'error'],
  run_recovered: ['The server came back and picked the request up again', 'info'],
}

/** What an entry of the log is, in words; an entry nobody named keeps its own. */
export const eventLabel = (type: string): string => LABEL[type]?.[0] ?? type.replaceAll('_', ' ')

const text = (value: unknown): string | null =>
  typeof value === 'string' && value ? value : typeof value === 'number' ? String(value) : null

/** The facts of a step that a person debugging wants on the line. */
function factsOf(type: string, p: Record<string, unknown>): Fact[] {
  const facts: Fact[] = []
  const word = (label: string, value: unknown, names: Record<string, string>) => {
    const shown = text(value)
    if (shown) facts.push(names[shown] ? [label, names[shown], true] : [label, shown])
  }
  const add = (label: string, value: unknown) => {
    const shown = text(value)
    if (shown) facts.push([label, shown.length > 160 ? `${shown.slice(0, 160)}…` : shown])
  }
  const rule = p.rule as { name?: string } | undefined
  word('Verdict', p.verdict ?? (p.decision as { verdict?: string } | undefined)?.verdict, VERDICT)
  if (type === 'rule_observed') word('Would be', p.would, VERDICT)
  add('Rule', rule?.name)
  word('Kind of action', p.tool ?? p.action, ACTION_LABEL)
  if (type !== 'run_started') add('Amount', p.amount)
  add('By', p.approver ?? p.by ?? p.started_by ?? p.reported_by)
  add('Group', p.group)
  if (type === 'approval_forwarded') {
    add('From', p.from)
    add('To', p.to)
  }
  if (typeof p.approved === 'boolean') facts.push(['Answer', p.returned ? 'sent back' : p.approved ? 'approved' : 'rejected', true])
  if (typeof p.executed === 'boolean') facts.push(['Carried out', p.executed ? 'yes' : 'no', true])
  add('Reference', p.reference ?? p.provider_payment_id)
  const status = text(p.status)
  if (status && status in STATUS) facts.push(['Status', STATUS[status as RunStatus].label, true])
  else add('Status', p.status ?? p.provider_status)
  add('Note', p.note)
  // The server's own sentences, which the page can put in its language.
  const why = text(p.reason ?? (Array.isArray(p.reasons) ? (p.reasons as unknown[]).filter(text).join(' ') : null))
  if (why) facts.push(['Why', why, true])
  add('Error', p.error)
  return facts
}

/** The steps of one request, oldest first. */
export function steps(run: Run, events: AuditEvent[]): Step[] {
  const own = events.filter((e) => e.run_id === run.id).sort((a, b) => a.seq - b.seq)
  const start = own.length ? new Date(own[0].ts).getTime() : 0
  let previous = start
  return own.map((e) => {
    const at = new Date(e.ts).getTime()
    const [label, base] = LABEL[e.type] ?? [e.type, 'info']
    const p = e.payload
    let level: Level = base
    if (typeof p.approved === 'boolean' && base === 'info') level = p.approved ? 'ok' : 'stop'
    if (e.type === 'request_outcome') level = p.executed ? 'ok' : 'error'
    if (e.type === 'run_finished') level = p.status === 'denied' ? 'stop' : p.status === 'failed' ? 'error' : 'ok'
    if ((e.type === 'rule_applied' || e.type.endsWith('_decided')) && (p.verdict ?? (p.decision as { verdict?: string })?.verdict) === 'DENY') level = 'stop'
    const step: Step = { seq: e.seq, at: e.ts, type: e.type, label, level, sinceStart: at - start, sincePrevious: at - previous, facts: factsOf(e.type, p) }
    previous = at
    return step
  })
}

export interface Usage {
  model?: string | null
  input_tokens?: number | null
  output_tokens?: number | null
  cost?: string | number | null
  cost_currency?: string
  duration_ms?: number | null
}
export interface Outcome {
  executed: boolean
  reference?: string | null
  error?: string | null
  at?: string
  usage?: Usage | null
}

export interface Summary {
  total: number
  // Time spent waiting for a person, out of the total.
  waited: number
  failed: boolean
  // What the agent says it cost to get here and to carry it out.
  cost: number | null
  currency: string
  tokens: number | null
  model: string | null
}

/** One request in a line: how long it took, how much of that was waiting, and what it cost. */
export function summary(run: Run, list: Step[]): Summary {
  const traced = run
  let waited = 0
  let asked: number | null = null
  for (const s of list) {
    if (s.type === 'approval_requested' && asked == null) asked = s.sinceStart
    else if (asked != null && s.level !== 'wait' && s.type !== 'notification_sent' && s.type !== 'notification_failed') {
      waited += s.sinceStart - asked
      asked = null
    }
  }
  const uses = [traced.usage, traced.outcome?.usage].filter((u): u is Usage => Boolean(u))
  const costs = uses.map((u) => Number(u.cost)).filter((n) => Number.isFinite(n) && n > 0)
  const tokens = uses.flatMap((u) => [u.input_tokens, u.output_tokens]).filter((n): n is number => typeof n === 'number')
  return {
    total: list.at(-1)?.sinceStart ?? 0,
    waited,
    // A notice that could not be sent is a problem of the notice, not of the request.
    failed:
      run.status === 'failed' ||
      traced.outcome?.executed === false ||
      list.some((s) => s.level === 'error' && s.type !== 'notification_failed'),
    cost: costs.length ? costs.reduce((a, b) => a + b, 0) : null,
    currency: uses.find((u) => u.cost_currency)?.cost_currency ?? 'USD',
    tokens: tokens.length ? tokens.reduce((a, b) => a + b, 0) : null,
    model: uses.find((u) => u.model)?.model ?? null,
  }
}

export const TRACE_LABELS: string[] = [...new Set(Object.values(LABEL).map(([label]) => label))]
