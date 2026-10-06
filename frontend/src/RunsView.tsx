import { Play, Plus } from 'lucide-react'
import { useState } from 'react'
import { api } from './api'
import { budgetUsage, clock, money, STATUS } from './lib'
import { RunDetail } from './RunDetail'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type { AuditEvent, Catalog, Mandate, Run, ToolkitInfo } from './types'
import { Button, Meter, Pill, Sheet } from './ui'

interface Props {
  runs: Run[]
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onError: (message: string) => void
}

const FILTERS = {
  All: () => true,
  'Needs you': (r: Run) => r.status === 'awaiting_approval',
  Paid: (r: Run) => r.status === 'paid',
  Blocked: (r: Run) => r.status === 'denied' || r.status === 'failed',
} satisfies Record<string, (r: Run) => boolean>
type Filter = keyof typeof FILTERS

const NEW_TASK = 'new'

type AgentKind = 'buyer' | 'merchant'
const AGENTS: [AgentKind, string][] = [
  ['buyer', 'Buying agent'],
  ['merchant', 'Merchant support agent'],
]

/** Master-detail: runs on the left, the selected run or the task picker on the right. */
export function RunsView({ runs, events, mandates, catalog, toolkit, onError }: Props) {
  // null follows the newest run; NEW_TASK shows the task picker.
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('All')
  const [mandateId, setMandateId] = useState('')
  const active = mandates.filter((m) => !m.revoked)
  const mandate = active.find((m) => m.id === mandateId) ?? active[0]
  const selected =
    selectedId === NEW_TASK ? undefined : (runs.find((r) => r.id === selectedId) ?? runs[0])
  const visible = runs.filter(FILTERS[filter])

  async function start(kind: AgentKind, task: string, scenario: string | null) {
    if (kind === 'buyer' && !mandate) return
    try {
      const run =
        kind === 'buyer'
          ? await api.startRun({ task, mandate_id: mandate!.id, scenario })
          : await api.startToolkitRun({ task, scenario })
      setFilter('All')
      setSelectedId(run.id)
    } catch (e) {
      onError((e as Error).message)
    }
  }

  return (
    <div className="grid gap-6 lg:h-full lg:grid-cols-[21rem_1fr]">
      <aside className="flex min-h-0 flex-col gap-4 pt-6 lg:pb-6">
        {mandate && (
          <Sheet className="shrink-0 p-4">
            {active.length > 1 ? (
              <label className="block text-sm text-muted">
                Spending under
                <select
                  className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 font-semibold text-ink"
                  value={mandate.id}
                  onChange={(e) => setMandateId(e.target.value)}
                >
                  {active.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <h2 className="font-semibold">{mandate.name}</h2>
            )}
            <Budget mandate={mandate} runs={runs} />
          </Sheet>
        )}

        <Sheet className="flex max-h-96 min-h-0 flex-col overflow-hidden lg:max-h-none lg:flex-1">
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-4">
            <h2 className="font-semibold">Runs</h2>
            <Button
              variant="primary"
              className="py-1.5"
              onClick={() => setSelectedId(NEW_TASK)}
            >
              <Plus className="size-4" aria-hidden /> New task
            </Button>
          </div>
          <div className="flex shrink-0 gap-1 border-b border-line px-3 py-3" role="tablist">
            {(Object.keys(FILTERS) as Filter[]).map((f) => {
              const count = runs.filter(FILTERS[f]).length
              return (
                <button
                  key={f}
                  role="tab"
                  aria-selected={filter === f}
                  onClick={() => setFilter(f)}
                  className="rounded-full px-2.5 py-1 text-xs font-semibold text-muted hover:text-brand-deep aria-selected:bg-brand-soft aria-selected:text-brand-deep"
                >
                  {f}
                  {f !== 'All' && count > 0 && <span className="ml-1 font-normal">{count}</span>}
                </button>
              )
            })}
          </div>
          {visible.length === 0 ? (
            <p className="p-4 text-sm text-muted">
              {runs.length === 0
                ? 'No runs yet. Give the agent its first task.'
                : 'No runs match this filter.'}
            </p>
          ) : (
            <ul className="scroll-thin min-h-0 flex-1 divide-y divide-line overflow-y-auto">
              {visible.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => setSelectedId(r.id)}
                    aria-current={r.id === selected?.id}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-paper aria-[current=true]:bg-brand-soft"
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
      </aside>

      <section className="scroll-thin min-h-0 pb-6 lg:overflow-y-auto lg:pt-6 lg:pr-1">
        {selected?.kind === 'toolkit' ? (
          <ToolkitRunDetail
            key={selected.id}
            run={selected}
            events={events.filter((e) => e.run_id === selected.id)}
            risk={toolkit?.risk ?? {}}
            onError={onError}
          />
        ) : selected ? (
          <RunDetail
            key={selected.id}
            run={selected}
            events={events.filter((e) => e.run_id === selected.id)}
            mandate={mandates.find((m) => m.id === selected.mandate_id)}
            merchants={catalog?.merchants ?? []}
            onError={onError}
          />
        ) : (
          <NewTask mandate={mandate} catalog={catalog} toolkit={toolkit} onStart={start} />
        )}
      </section>
    </div>
  )
}

function NewTask({
  mandate,
  catalog,
  toolkit,
  onStart,
}: {
  mandate?: Mandate
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  onStart: (kind: AgentKind, task: string, scenario: string | null) => void
}) {
  const [kind, setKind] = useState<AgentKind>('buyer')
  const [task, setTask] = useState('')
  const buyer = kind === 'buyer'
  const scenarios = (buyer ? catalog?.scenarios : toolkit?.scenarios) ?? []
  const policy = toolkit?.policy

  return (
    <Sheet className="p-6 sm:p-8">
      <h2 className="text-2xl font-extrabold tracking-tight text-brand-deep">
        Give an agent a task
      </h2>

      <div className="mt-4 inline-flex rounded-full border border-line p-1" role="tablist">
        {AGENTS.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={kind === id}
            onClick={() => setKind(id)}
            className="rounded-full px-4 py-1.5 text-sm font-semibold text-muted hover:text-brand-deep aria-selected:bg-brand-deep aria-selected:text-white"
          >
            {label}
          </button>
        ))}
      </div>

      {buyer ? (
        <p className="mt-4 max-w-[70ch] text-muted">
          {mandate
            ? `Buys things and pays for them under "${mandate.name}". Each of these ends differently.`
            : 'This agent has no budget yet. Sign a mandate under Mandates first.'}
        </p>
      ) : (
        <p className="mt-4 max-w-[70ch] text-muted">
          Works on a shop's PayPal account through the official PayPal Agent Toolkit, with
          MandatePay Guard in front of every call.
          {policy &&
            ` It may refund up to ${money(policy.auto_refund_below, policy.currency)} on its own and only email ${
              policy.allowed_recipient_domains?.join(', ') ?? 'anyone'
            }.`}
          {toolkit && ` PayPal data here: ${toolkit.source}.`}
        </p>
      )}

      {(!buyer || mandate) && (
        <>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {scenarios.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => onStart(kind, s.task, s.id)}
                  className="pressable flex h-full w-full items-start gap-3 rounded-xl border border-line bg-white p-4 text-left hover:border-brand hover:bg-brand-soft/40"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                    <Play className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{s.label}</span>
                    <span className="mt-0.5 line-clamp-3 block text-sm text-muted">{s.task}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <form
            className="mt-8 border-t border-line pt-6"
            onSubmit={(e) => {
              e.preventDefault()
              if (task.trim()) onStart(kind, task.trim(), null)
              setTask('')
            }}
          >
            <label className="block font-semibold" htmlFor="task">
              Or write your own
            </label>
            <p className="text-sm text-muted">
              {buyer
                ? 'A real model reads the merchant pages and decides what to buy.'
                : 'A real model reads your message as if a customer sent it and picks PayPal actions.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <input
                id="task"
                value={task}
                onChange={(e) => setTask(e.target.value)}
                placeholder={
                  buyer
                    ? 'Buy a 2 hour GPU burst on CloudHost'
                    : 'My order never arrived, refund dispute PP-D-27803'
                }
                className="min-w-0 flex-1 rounded-full border border-line bg-white px-4 py-2.5 text-sm"
              />
              <Button type="submit" variant="primary" disabled={!task.trim()}>
                Send to agent
              </Button>
            </div>
          </form>
        </>
      )}
    </Sheet>
  )
}

function Budget({ mandate, runs }: { mandate: Mandate; runs: Run[] }) {
  const used = budgetUsage(runs, mandate.id)
  return (
    <div className="mt-3 space-y-2.5">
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
