// What the history says about the control itself: how much goes through alone, what the rules
// stop, how long people take, where the money concentrates and what is out of line. All of it
// is worked out from the requests and the log already on the page.
import { agentId, byPerson, requestParty } from './lib'
import type { AuditEvent, Run } from './types'

export type Path =
  | 'alone'
  | 'approved'
  | 'rejected'
  | 'returned'
  | 'expired'
  | 'blocked'
  | 'waiting'
  | 'failed'
  | 'running'
  | 'replaced'
// 'replaced' is left out: a request sent again is the same piece of work as its copy, and the
// copy is the one that counts.
export const PATHS: Path[] = ['alone', 'approved', 'waiting', 'rejected', 'returned', 'expired', 'blocked', 'failed', 'running']

/** How a request ended, or where it stands. */
export function pathOf(run: Run): Path {
  if (run.status === 'awaiting_approval') return 'waiting'
  if (run.status === 'failed') return 'failed'
  // Three ways the server ends a request with a no that are not a person rejecting it.
  if (run.superseded_by) return 'replaced'
  if (run.status === 'denied' && run.returned) return 'returned'
  if (run.status === 'denied' && run.decided_by === 'timeout') return 'expired'
  if (run.status === 'denied') return byPerson(run) ? 'rejected' : 'blocked'
  if (run.status === 'paid' || run.status === 'completed') return byPerson(run) ? 'approved' : 'alone'
  return 'running'
}

/** The money a request is about, as a number; null when it moves none. */
export function amountOf(run: Run): number | null {
  const value =
    run.kind === 'toolkit'
      ? (run.current?.facts.amount ?? run.amount)
      : run.kind === 'request'
        ? // A yes to less than was asked moved the smaller amount.
          (run.approved_amount ?? run.amount)
        : run.intent?.amount
  const number = value == null || value === '' ? NaN : Number(value)
  return Number.isFinite(number) ? number : null
}

export const agentOf = agentId

/** The currency a request is in. */
export const currencyOf = (run: Run): string =>
  run.currency ?? run.intent?.currency ?? run.current?.facts.currency ?? 'USD'

/** The currencies the requests with money are in, the most used first. */
export function currenciesOf(runs: Run[]): string[] {
  const count = new Map<string, number>()
  for (const run of runs) if (amountOf(run) != null) count.set(currencyOf(run), (count.get(currencyOf(run)) ?? 0) + 1)
  return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([currency]) => currency)
}

/**
 * The requests a figure of money may be worked out from: those in one currency, and those that
 * move no money. Reais and dollars added together are not an amount of anything.
 */
export function inCurrency(runs: Run[], currency: string): Run[] {
  return runs.filter((r) => amountOf(r) == null || currencyOf(r) === currency)
}
// A yes the agent then could not carry out moved no money.
const wentThrough = (run: Run) =>
  (pathOf(run) === 'alone' || pathOf(run) === 'approved') && run.outcome?.executed !== false
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

/** Requests of one agent, or all, started within the last `days`; all of them when null. */
export function within(runs: Run[], days: number | null, agent: string | null, now = Date.now()): Run[] {
  const since = days == null ? -Infinity : now - days * 86_400_000
  return runs.filter(
    (r) => new Date(r.created_at).getTime() >= since && (agent == null || agentOf(r) === agent),
  )
}

export interface Step {
  path: Path
  count: number
  amount: number
}

/** Where every request went: how many took each path, and how much money. */
export function flow(runs: Run[]): Step[] {
  return PATHS.map((path) => {
    const taken = runs.filter((r) => pathOf(r) === path)
    return { path, count: taken.length, amount: sum(taken.map((r) => amountOf(r) ?? 0)) }
  }).filter((step) => step.count > 0)
}

/** The share of answered requests that went through with nobody looking; null with none. */
export function aloneShare(runs: Run[]): number | null {
  const answered = runs.filter((r) => !['waiting', 'running', 'failed', 'replaced'].includes(pathOf(r)))
  return answered.length ? answered.filter((r) => pathOf(r) === 'alone').length / answered.length : null
}

export interface RuleUse {
  id: string
  name: string
  // Requests the rule sent to a person, and what the person then said.
  stopped: number
  approved: number
  rejected: number
  waiting: number
  // Requests the rule refused or let through by itself.
  denied: number
  allowed: number
  // Approved anyway, out of those a person answered. Not a false-positive rate: the person
  // can be wrong too. Null until someone answered.
  reversed: number | null
}

/** What each rule did, and how often people approved what it stopped. */
export function rulesReport(runs: Run[], events: AuditEvent[]): RuleUse[] {
  const byId = new Map(runs.map((r) => [r.id, r]))
  const rows = new Map<string, RuleUse>()
  const seen = new Set<string>()
  for (const e of events) {
    if (e.type !== 'rule_applied' || !e.run_id) continue
    const run = byId.get(e.run_id)
    const { rule, verdict } = e.payload as { rule?: { id?: string; name?: string }; verdict?: string }
    if (!run || !rule?.id || seen.has(`${e.run_id}:${rule.id}`)) continue
    seen.add(`${e.run_id}:${rule.id}`)
    const row =
      rows.get(rule.id) ??
      ({ id: rule.id, name: rule.name ?? rule.id, stopped: 0, approved: 0, rejected: 0, waiting: 0, denied: 0, allowed: 0, reversed: null } satisfies RuleUse)
    rows.set(rule.id, row)
    if (verdict === 'DENY') row.denied += 1
    else if (verdict === 'ALLOW') row.allowed += 1
    else {
      row.stopped += 1
      const path = pathOf(run)
      if (path === 'approved') row.approved += 1
      else if (path === 'rejected' || path === 'returned') row.rejected += 1
      else if (path === 'waiting') row.waiting += 1
    }
  }
  for (const row of rows.values()) {
    const answered = row.approved + row.rejected
    row.reversed = answered ? row.approved / answered : null
  }
  return [...rows.values()].sort((a, b) => b.stopped + b.denied + b.allowed - (a.stopped + a.denied + a.allowed))
}

/** The value below which the given share of `values` falls. */
export function percentile(values: number[], share: number): number | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(share * sorted.length) - 1))]
}

export const AGES = [
  { id: 'under 1 hour', below: 3_600_000 },
  { id: '1 to 4 hours', below: 4 * 3_600_000 },
  { id: '4 to 24 hours', below: 24 * 3_600_000 },
  { id: 'over a day', below: Infinity },
] as const

export interface Waits {
  // How long each request that waits has waited, by age.
  ages: { id: string; count: number }[]
  oldest: { run: Run; ms: number } | null
  // From the moment a person was asked to the last answer, in milliseconds.
  median: number | null
  p90: number | null
  answered: number
}

const ANSWERS = new Set(['human_decision', 'tool_call_reviewed', 'approval_recorded', 'request_reviewed'])

/** How long requests wait for a person: those waiting now, and those already answered. */
export function waits(runs: Run[], events: AuditEvent[], now = Date.now()): Waits {
  const asked = new Map<string, number>()
  const answered = new Map<string, number>()
  for (const e of events) {
    if (!e.run_id) continue
    const at = new Date(e.ts).getTime()
    if (e.type === 'approval_requested' && !asked.has(e.run_id)) asked.set(e.run_id, at)
    if (ANSWERS.has(e.type)) answered.set(e.run_id, at)
  }
  const open = runs
    .filter((r) => pathOf(r) === 'waiting')
    .map((run) => ({ run, ms: now - (asked.get(run.id) ?? new Date(run.created_at).getTime()) }))
  const took = runs
    .filter((r) => pathOf(r) !== 'waiting' && asked.has(r.id) && answered.has(r.id))
    .map((r) => answered.get(r.id)! - asked.get(r.id)!)
    .filter((ms) => ms >= 0)
  let floor = 0
  const ages = AGES.map((age) => {
    const count = open.filter((o) => o.ms >= floor && o.ms < age.below).length
    floor = age.below
    return { id: age.id, count }
  })
  return {
    ages,
    oldest: open.length ? open.reduce((a, b) => (b.ms > a.ms ? b : a)) : null,
    median: percentile(took, 0.5),
    p90: percentile(took, 0.9),
    answered: took.length,
  }
}

export interface Share {
  party: string
  amount: number
  count: number
  // This one and every larger one together, as a share of all the money.
  cumulative: number
}

/** Who received the money that went through, largest first, with the running share. */
export function pareto(runs: Run[]): Share[] {
  const totals = new Map<string, { amount: number; count: number }>()
  for (const run of runs.filter(wentThrough)) {
    const amount = amountOf(run)
    const party = requestParty(run)
    if (!amount || !party) continue
    const row = totals.get(party) ?? { amount: 0, count: 0 }
    totals.set(party, { amount: row.amount + amount, count: row.count + 1 })
  }
  const all = sum([...totals.values()].map((t) => t.amount))
  let running = 0
  return [...totals.entries()]
    .sort((a, b) => b[1].amount - a[1].amount)
    .map(([party, t]) => {
      running += t.amount
      return { party, ...t, cumulative: all ? running / all : 0 }
    })
}

export type Oddity = 'twice' | 'under a limit' | 'far from the usual'
export interface Exception {
  run: Run
  kind: Oddity
  // What it is compared with: the earlier request, the limit, or the usual amount.
  against: string
}

/** The middle value. */
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * How far a value is from the usual, in a way one extreme value cannot hide: the modified
 * z-score of Iglewicz and Hoaglin, 0.6745 × (x − median) ÷ MAD. Null when the values do not
 * vary enough to say.
 */
export function modifiedZ(value: number, values: number[]): number | null {
  if (values.length < 8) return null
  const mid = median(values)
  const away = values.map((v) => Math.abs(v - mid))
  const mad = median(away)
  if (mad) return (0.6745 * (value - mid)) / mad
  // More than half the values are the same, so the median deviation is zero: the same authors
  // then use the mean deviation, which one value far away does move.
  const mean = away.reduce((a, b) => a + b, 0) / away.length
  return mean ? (value - mid) / (1.253314 * mean) : null
}

const NEAR = 0.9
const FAR = 3.5
const TWICE_WITHIN = 30 * 86_400_000

/**
 * Requests worth a second look: the same amount to the same party twice within 30 days, an
 * amount just under a limit of its own agent (from 90% of it), and an amount far from what is
 * usual. `limits` holds the limits of each agent by its id.
 */
export function exceptions(runs: Run[], limits: Record<string, number[]>): Exception[] {
  const found: Exception[] = []
  runs = runs.filter((r) => pathOf(r) !== 'replaced')
  const through = runs.filter(wentThrough).filter((r) => amountOf(r))
  const oldestFirst = [...through].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const last = new Map<string, Run>()
  for (const run of oldestFirst) {
    const key = `${(requestParty(run) ?? '').toLowerCase()}|${amountOf(run)}`
    const earlier = last.get(key)
    if (
      earlier &&
      requestParty(run) &&
      new Date(run.created_at).getTime() - new Date(earlier.created_at).getTime() <= TWICE_WITHIN
    )
      found.push({ run, kind: 'twice', against: earlier.id })
    last.set(key, run)
  }
  // Amounts differ by multiples, not by sums: ten times the usual is what stands out, so
  // they are compared on a logarithmic scale.
  const amounts = through.map((r) => amountOf(r)!)
  const logs = amounts.map(Math.log10)
  for (const run of runs) {
    const amount = amountOf(run)
    if (!amount) continue
    const limit = (limits[agentOf(run)] ?? [])
      .filter((l) => l > 0 && amount >= l * NEAR && amount < l)
      .sort((a, b) => a - b)[0]
    if (limit != null) found.push({ run, kind: 'under a limit', against: String(limit) })
    const z = wentThrough(run) ? modifiedZ(Math.log10(amount), logs) : null
    if (z != null && z > FAR) found.push({ run, kind: 'far from the usual', against: String(median(amounts)) })
  }
  return found.sort((a, b) => b.run.created_at.localeCompare(a.run.created_at))
}

export interface AgentLine {
  agent: string
  total: number
  alone: number | null
  // Approved, out of what a person answered.
  approvedShare: number | null
  average: number | null
}

/** The same few numbers for each agent, to set side by side. */
export function byAgent(runs: Run[]): AgentLine[] {
  // The two that ship always show; one the owner registered shows once it has asked something.
  const agents = [...new Set(['support', 'buyer', ...runs.map(agentOf)])]
  return agents.map((agent) => {
    const own = runs.filter((r) => agentOf(r) === agent && pathOf(r) !== 'replaced')
    const approved = own.filter((r) => pathOf(r) === 'approved').length
    const rejected = own.filter((r) => pathOf(r) === 'rejected' || pathOf(r) === 'returned').length
    const amounts = own.map(amountOf).filter((a): a is number => a != null && a > 0)
    return {
      agent,
      total: own.length,
      alone: aloneShare(own),
      approvedShare: approved + rejected ? approved / (approved + rejected) : null,
      average: amounts.length ? sum(amounts) / amounts.length : null,
    }
  })
}

/** Requests by day of the week (Monday first) and hour, in the time of whoever is looking. */
export function heat(runs: Run[]): number[][] {
  const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
  for (const run of runs) {
    const at = new Date(run.created_at)
    grid[(at.getDay() + 6) % 7][at.getHours()] += 1
  }
  return grid
}

/**
 * What an auditor would test among the requests that went through alone: monetary unit
 * sampling. The total is cut into `size` equal intervals and the request holding the middle
 * unit of each one is taken, so a larger request is more likely to be picked. The start is
 * fixed, not random, so the same history gives the same sample.
 */
export function sample(runs: Run[], size: number): { picked: Run[]; total: number; interval: number } {
  const pool = runs
    .filter((r) => pathOf(r) === 'alone' && (amountOf(r) ?? 0) > 0)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
  const total = sum(pool.map((r) => amountOf(r)!))
  const n = Math.min(size, pool.length)
  if (!n) return { picked: [], total, interval: 0 }
  const interval = total / n
  const picked: Run[] = []
  let running = 0
  let next = interval / 2
  for (const run of pool) {
    running += amountOf(run)!
    if (running >= next) {
      picked.push(run)
      // A request larger than the interval is taken once, however many units fall in it.
      while (next <= running) next += interval
    }
  }
  return { picked, total, interval }
}

export const BENFORD_NEEDS = 100

/**
 * The first digit of every amount against what Benford's law expects, log10(1 + 1/d). Null
 * with too few amounts to say anything.
 */
export function benford(runs: Run[]): { digit: number; share: number; expected: number }[] | null {
  const digits = runs
    .map(amountOf)
    .filter((a): a is number => a != null && a > 0)
    .map((a) => Number(String(a).replace(/[^1-9]/g, '')[0]))
    .filter((d) => d >= 1)
  if (digits.length < BENFORD_NEEDS) return null
  return [1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => ({
    digit,
    share: digits.filter((d) => d === digit).length / digits.length,
    expected: Math.log10(1 + 1 / digit),
  }))
}

/** A length of time in the largest unit that fits: "3 min", "2 h", "4 d". */
export function span(ms: number): string {
  if (ms < 60_000) return `${Math.max(1, Math.round(ms / 1000))} s`
  // Rounded first, so 59.5 minutes is an hour and not "60 min".
  if (Math.round(ms / 60_000) < 60) return `${Math.round(ms / 60_000)} min`
  if (Math.round(ms / 3_600_000) < 24) return `${Math.round(ms / 3_600_000)} h`
  return `${Math.round(ms / 86_400_000)} d`
}
