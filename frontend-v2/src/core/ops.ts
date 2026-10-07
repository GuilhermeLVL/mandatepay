// How the agents are running: what failed and where, how long requests take, what the agents
// say they cost, and which requests carried a message written to steer the agent.
import { median } from './analysis'
import { agentId } from './lib'
import { steps, summary } from './trace'
import type { AuditEvent, Run } from './types'

export interface AgentOps {
  agent: string
  total: number
  failed: number
  // Start to end of a request that is over, in milliseconds; waiting for a person included.
  typical: number | null
  cost: number | null
  tokens: number | null
}
export interface Failure {
  run: Run
  // The step that failed, in the words of the trace, and what it said.
  where: string
  error: string | null
}
export interface Operations {
  agents: AgentOps[]
  failures: Failure[]
  steered: Run[]
}

const over = (run: Run) => !['running', 'resuming', 'awaiting_approval'].includes(run.status)
const signalled = (e: AuditEvent) => {
  const signals = (e.payload as { signals?: unknown }).signals
  return Array.isArray(signals) ? signals.length > 0 : signals === true
}

export function operations(runs: Run[], events: AuditEvent[]): Operations {
  const own = new Map<string, AuditEvent[]>()
  for (const e of events) if (e.run_id) own.set(e.run_id, [...(own.get(e.run_id) ?? []), e])
  const rows = new Map<string, { runs: number; failed: number; took: number[]; cost: number[]; tokens: number[] }>()
  const failures: Failure[] = []
  const steered: Run[] = []
  for (const run of runs) {
    const mine = own.get(run.id) ?? []
    const list = steps(run, mine)
    const sum = summary(run, list)
    const id = agentId(run)
    const row = rows.get(id) ?? { runs: 0, failed: 0, took: [], cost: [], tokens: [] }
    rows.set(id, row)
    row.runs += 1
    if (over(run) && list.length > 1) row.took.push(sum.total)
    if (sum.cost != null) row.cost.push(sum.cost)
    if (sum.tokens != null) row.tokens.push(sum.tokens)
    if (sum.failed) {
      row.failed += 1
      const step = list.find((s) => s.level === 'error')
      const said = step?.facts.find(([label]) => label === 'Error' || label === 'Why')?.[1]
      failures.push({ run, where: step?.label ?? 'The request failed', error: said ?? run.reason ?? null })
    }
    if (mine.some(signalled)) steered.push(run)
  }
  const add = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) : null)
  return {
    agents: [...rows.entries()].map(([agent, r]) => ({
      agent,
      total: r.runs,
      failed: r.failed,
      typical: r.took.length ? median(r.took) : null,
      cost: add(r.cost),
      tokens: add(r.tokens),
    })),
    failures: failures.sort((a, b) => b.run.created_at.localeCompare(a.run.created_at)),
    steered: steered.sort((a, b) => b.created_at.localeCompare(a.created_at)),
  }
}
