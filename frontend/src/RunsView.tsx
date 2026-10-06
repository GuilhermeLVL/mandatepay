import { Play } from 'lucide-react'
import { useState } from 'react'
import { api } from './api'
import { budgetUsage, clock, money, STATUS } from './lib'
import type { AuditEvent, Catalog, Mandate, Run } from './types'
import { RunDetail } from './RunDetail'
import { Button, Meter, Pill, Sheet } from './ui'

interface Props {
  runs: Run[]
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  onError: (message: string) => void
}

export function RunsView({ runs, events, mandates, catalog, onError }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const active = mandates.filter((m) => !m.revoked)
  const [mandateId, setMandateId] = useState('')
  const [task, setTask] = useState('')
  const mandate = active.find((m) => m.id === mandateId) ?? active[0]
  const selected = runs.find((r) => r.id === selectedId) ?? runs[0]

  async function start(taskText: string, scenario: string | null) {
    if (!mandate) return
    try {
      const run = await api.startRun({ task: taskText, mandate_id: mandate.id, scenario })
      setSelectedId(run.id)
      setTask('')
    } catch (e) {
      onError((e as Error).message)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
      <div className="space-y-6">
        <Sheet className="p-4">
          <h2 className="font-semibold">Give the agent a task</h2>
          {active.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No active mandate. Create one under Mandates before the agent can spend.
            </p>
          ) : (
            <>
              <label className="mt-3 block text-sm text-muted">
                Spending under
                <select
                  className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-ink"
                  value={mandate?.id}
                  onChange={(e) => setMandateId(e.target.value)}
                >
                  {active.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              {mandate && <Budget mandate={mandate} runs={runs} />}
              <ul className="mt-4 space-y-2">
                {catalog?.scenarios.map((s) => (
                  <li key={s.id}>
                    <button
                      onClick={() => start(s.task, s.id)}
                      className="pressable flex w-full items-start gap-3 rounded-xl border border-line bg-white p-3 text-left hover:border-brand hover:bg-brand-soft/40"
                    >
                      <Play className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                      <span>
                        <span className="block text-sm font-semibold">{s.label}</span>
                        <span className="block text-sm text-muted">{s.task}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <form
                className="mt-4 border-t border-line pt-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (task.trim()) start(task.trim(), null)
                }}
              >
                <label className="block text-sm text-muted" htmlFor="task">
                  Or write your own task and let a real model plan it
                </label>
                <textarea
                  id="task"
                  rows={2}
                  value={task}
                  onChange={(e) => setTask(e.target.value)}
                  placeholder="Buy a 2 hour GPU burst on CloudHost"
                  className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm"
                />
                <Button type="submit" disabled={!task.trim()} className="mt-2 w-full">
                  Send task to agent
                </Button>
              </form>
            </>
          )}
        </Sheet>

        <Sheet>
          <h2 className="border-b border-line px-4 py-3 font-semibold">Runs</h2>
          {runs.length === 0 ? (
            <p className="p-4 text-sm text-muted">Nothing yet. Pick a task above to start one.</p>
          ) : (
            <ul className="divide-y divide-line">
              {runs.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => setSelectedId(r.id)}
                    aria-current={r.id === selected?.id}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-paper/60 aria-[current=true]:bg-brand-soft"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{r.task}</span>
                      <span className="text-xs text-muted">
                        {clock(r.created_at)}
                        {r.intent && `, ${money(r.intent.amount, r.intent.currency)}`}
                      </span>
                    </span>
                    <Pill tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Pill>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      </div>

      {selected ? (
        <RunDetail
          run={selected}
          events={events.filter((e) => e.run_id === selected.id)}
          mandate={mandates.find((m) => m.id === selected.mandate_id)}
          merchants={catalog?.merchants ?? []}
          onError={onError}
        />
      ) : (
        <Sheet className="grid place-items-center p-12 text-center text-muted">
          <p className="max-w-sm">
            Every payment the agent attempts shows up here: what it asked for, which rules it hit,
            and who let the money through.
          </p>
        </Sheet>
      )}
    </div>
  )
}

function Budget({ mandate, runs }: { mandate: Mandate; runs: Run[] }) {
  const used = budgetUsage(runs, mandate.id)
  return (
    <div className="mt-3 space-y-2.5 rounded-xl bg-paper p-3">
      <Meter
        label="Spent today"
        value={used.today}
        max={Number(mandate.daily_budget)}
        currency={mandate.currency}
      />
      <Meter
        label="Spent in total"
        value={used.total}
        max={Number(mandate.total_budget)}
        currency={mandate.currency}
      />
      <p className="text-xs text-muted">
        Pays without asking up to {money(mandate.auto_approve_below, mandate.currency)} per
        purchase.
      </p>
    </div>
  )
}
