import { useState, type CSSProperties, type ReactNode } from 'react'
import { agentName, registeredAgents } from './agents'
import {
  aloneShare,
  amountOf,
  benford,
  BENFORD_NEEDS,
  byAgent,
  currenciesOf,
  currencyOf,
  exceptions,
  flow,
  heat,
  inCurrency,
  type Oddity,
  pareto,
  type Path,
  rulesReport,
  sample,
  span,
  waits,
  within,
} from './analysis'
import { money, requestParty, requestTitle, when, type Tone } from './lib'
import { operations } from './ops'
import type { AuditEvent, Mandate, Run } from './types'
import { Pill, Sheet, Tabs, TextLink } from './ui'

const PATH: Record<Path, { label: string; tone: string }> = {
  alone: { label: 'Went through alone', tone: 'bg-mint' },
  approved: { label: 'Approved by a person', tone: 'bg-brand' },
  waiting: { label: 'Waiting for a person', tone: 'bg-gold' },
  rejected: { label: 'Rejected by a person', tone: 'bg-stop/70' },
  returned: { label: 'Sent back to the agent', tone: 'bg-gold-deep' },
  expired: { label: 'Nobody answered in time', tone: 'bg-muted' },
  blocked: { label: 'Blocked by the rules', tone: 'bg-stop' },
  failed: { label: 'Failed', tone: 'bg-muted' },
  running: { label: 'Still running', tone: 'bg-muted/50' },
  // Never drawn: a replaced request counts as its copy.
  replaced: { label: 'Replaced by a new request', tone: 'bg-muted/50' },
}

const ODD: Record<Oddity, { label: string; tone: Tone }> = {
  twice: { label: 'Same amount, same party, twice', tone: 'stop' },
  'under a limit': { label: 'Just under a limit', tone: 'hold' },
  'far from the usual': { label: 'Far from the usual amount', tone: 'hold' },
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const PERIODS = { '7': 7, '30': 30, all: null } as const
type Period = keyof typeof PERIODS
type Part = 'overview' | 'rules' | 'money' | 'running' | 'audit'

const BARS =
  'grid grid-cols-[minmax(0,7.5rem)_minmax(2.5rem,1fr)_auto] items-center gap-x-3 gap-y-3 text-sm sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto]'
const percent = (share: number | null) => (share == null ? '–' : `${Math.round(share * 100)}%`)

/** One line of a ranked chart: a name, a bar as long as its share of the largest, a value. */
function Bar({
  label,
  value,
  ratio,
  tone = 'bg-brand',
  note,
}: {
  label: ReactNode
  value: ReactNode
  ratio: number
  tone?: string
  note?: ReactNode
}) {
  return (
    // The list is the grid, so every bar of a chart starts and ends at the same place.
    <li className="contents">
      <span className="sm:truncate">{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-paper">
        <span
          className={`meter-fill block h-full rounded-full ${tone}`}
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, ratio))})` }}
        />
      </span>
      <span translate="no" className="text-right font-semibold tabular-nums">
        {value}
        {note && <span className="ml-2 font-normal text-muted max-sm:hidden">{note}</span>}
      </span>
    </li>
  )
}

function Question({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <Sheet className="p-5">
      <h2 className="font-bold text-ink">{title}</h2>
      {note && <p className="mt-1 max-w-prose text-sm text-muted">{note}</p>}
      <div className="mt-3">{children}</div>
    </Sheet>
  )
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p translate="no" className="text-2xl font-bold text-ink tabular-nums">
        {value}
      </p>
      <p className="text-sm text-muted">{label}</p>
    </div>
  )
}

const Empty = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted">{children}</p>

/** A request as a line that opens it. */
function RunLine({ run, onSelect, children }: { run: Run; onSelect: (id: string) => void; children?: ReactNode }) {
  const amount = amountOf(run)
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(run.id)}
        className="pressable row flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3 py-2 text-left text-sm hover:bg-paper"
      >
        {children}
        <span className="min-w-0 flex-1 truncate">
          {requestTitle(run)}
          {requestParty(run) && (
            <span translate="no" className="text-muted">
              {' · '}
              {requestParty(run)}
            </span>
          )}
        </span>
        <span translate="no" className="text-muted">
          {when(run.created_at)}
        </span>
        <span translate="no" className="font-semibold tabular-nums">
          {amount == null ? '' : money(amount, currencyOf(run))}
        </span>
      </button>
    </li>
  )
}

/** What the history says about the control: paths, rules, waiting, money, and what to audit. */
export function AnalysisView({
  runs,
  events,
  mandates,
  onSelect,
}: {
  runs: Run[]
  events: AuditEvent[]
  mandates: Mandate[]
  onSelect: (id: string) => void
}) {
  const [part, setPart] = useState<Part>('overview')
  const [period, setPeriod] = useState<Period>('30')
  const [agent, setAgent] = useState('all')
  const [allOdd, setAllOdd] = useState(false)
  const [currency, setCurrency] = useState('')
  const asking = byAgent(runs).map((a) => a.agent)
  const inPeriod = within(runs, PERIODS[period], agent === 'all' ? null : agent)
  // One currency at a time: amounts in different currencies do not add up.
  const currencies = currenciesOf(inPeriod)
  const cur = currencies.includes(currency) ? currency : (currencies[0] ?? 'USD')
  const shown = currencies.length > 1 ? inCurrency(inPeriod, cur) : inPeriod

  const steps = flow(shown)
  const most = Math.max(1, ...steps.map((s) => s.count))
  const waiting = waits(shown, events)
  const agents = byAgent(shown)
  const rules = rulesReport(shown, events)
  const parties = pareto(shown)
  const grid = heat(shown)
  const hottest = Math.max(1, ...grid.flat())
  // Each agent against its own limits: the buying agent's budgets, and what a registered agent
  // may do alone.
  const limits: Record<string, number[]> = {
    buyer: mandates
      .filter((m) => !m.revoked)
      .flatMap((m) => [Number(m.auto_approve_below), Number(m.max_per_transaction)]),
    ...Object.fromEntries(registeredAgents().map((a) => [a.id, a.alone_below ? [Number(a.alone_below)] : []])),
  }
  const odd = exceptions(shown, limits)
  const audit = sample(shown, 5)
  const digits = benford(shown)
  const ops = operations(shown, events)
  const tallest = Math.max(0.01, ...(digits ?? []).flatMap((d) => [d.share, d.expected]))
  // A long list of things to look at is not looked at: the newest come first, the rest on request.
  const SHOWN = 12

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Tabs
          look="pill"
          label="What to look at"
          value={part}
          onChange={setPart}
          options={[
            { id: 'overview', label: 'Overview' },
            { id: 'rules', label: 'Rules', count: rules.length || undefined },
            { id: 'money', label: 'Money' },
            {
              id: 'running',
              label: 'Running',
              count: ops.failures.length || undefined,
              alert: ops.failures.length > 0,
            },
            { id: 'audit', label: 'Audit', count: odd.length || undefined, alert: odd.length > 0 },
          ]}
        />
        <span className="ml-auto flex max-w-full flex-wrap gap-x-4 gap-y-2">
          <div className="max-w-full">
            <Tabs
              look="pill"
              label="Period"
              value={period}
              onChange={setPeriod}
              options={[
                { id: '7', label: '7 days' },
                { id: '30', label: '30 days' },
                { id: 'all', label: 'All time' },
              ]}
            />
          </div>
          {currencies.length > 1 && (
            <div className="max-w-full">
              <Tabs
                look="pill"
                label="Currency"
                value={cur}
                onChange={setCurrency}
                options={currencies.map((id) => ({ id, label: id }))}
              />
            </div>
          )}
          <div className="max-w-full">
            <Tabs
              look="pill"
              label="Which agent"
              value={agent}
              onChange={setAgent}
              options={[
                { id: 'all', label: 'Every agent' },
                ...asking.map((id) => ({ id, label: agentName(id) })),
              ]}
            />
          </div>
        </span>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-sheet p-5 text-sm text-muted">No requests in this period.</p>
      ) : (
        <>
          {part === 'overview' && (
            <>
              <Question
                title="Where did every request go?"
                note="Each request ends on one of these paths. The amount is the money those requests were about."
              >
                <div className="mb-4 flex flex-wrap gap-x-10 gap-y-3">
                  <Stat label="requests" value={shown.length} />
                  <Stat label="went through with nobody looking" value={percent(aloneShare(shown))} />
                  <Stat label="waiting now" value={steps.find((s) => s.path === 'waiting')?.count ?? 0} />
                </div>
                <ul className={BARS}>
                  {steps.map((s) => (
                    <Bar
                      key={s.path}
                      label={PATH[s.path].label}
                      tone={PATH[s.path].tone}
                      ratio={s.count / most}
                      value={s.count}
                      note={s.amount ? money(s.amount, cur) : undefined}
                    />
                  ))}
                </ul>
              </Question>

              <Question
                title="How long do requests wait for a person?"
                note="From the moment a person was asked to the last answer."
              >
                <div className="mb-4 flex flex-wrap gap-x-10 gap-y-3">
                  <Stat label="half are answered within" value={waiting.median == null ? '–' : span(waiting.median)} />
                  <Stat label="nine in ten within" value={waiting.p90 == null ? '–' : span(waiting.p90)} />
                  <Stat label="answered" value={waiting.answered} />
                </div>
                {waiting.oldest ? (
                  <>
                    <p className="eyebrow mb-1">Waiting now, by how long</p>
                    <ul className={BARS}>
                      {waiting.ages.map((age) => (
                        <Bar
                          key={age.id}
                          label={age.id}
                          tone="bg-gold"
                          ratio={age.count / Math.max(1, ...waiting.ages.map((a) => a.count))}
                          value={age.count}
                        />
                      ))}
                    </ul>
                    <p className="eyebrow mt-3 mb-1">The oldest</p>
                    <ul className="-mx-3">
                      <RunLine run={waiting.oldest.run} onSelect={onSelect}>
                        <Pill tone="hold">
                          <span translate="no">{span(waiting.oldest.ms)}</span>
                        </Pill>
                      </RunLine>
                    </ul>
                  </>
                ) : (
                  <Empty>Nothing is waiting.</Empty>
                )}
              </Question>

              <Question title="Do the agents behave differently?" note="The same numbers for each agent, side by side.">
                <div className="grid gap-4 sm:grid-cols-2">
                  {agents.map((a) => (
                    <div key={a.agent} className="rounded-xl bg-paper p-4">
                      <p translate="no" className="font-bold">
                        {agentName(a.agent)}
                      </p>
                      <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                        <dt className="text-muted">Requests</dt>
                        <dd translate="no" className="text-right font-semibold tabular-nums">
                          {a.total}
                        </dd>
                        <dt className="text-muted">Went through alone</dt>
                        <dd translate="no" className="text-right font-semibold tabular-nums">
                          {percent(a.alone)}
                        </dd>
                        <dt className="text-muted">Approved, of what a person answered</dt>
                        <dd translate="no" className="text-right font-semibold tabular-nums">
                          {percent(a.approvedShare)}
                        </dd>
                        <dt className="text-muted">Average amount</dt>
                        <dd translate="no" className="text-right font-semibold tabular-nums">
                          {a.average == null ? '–' : money(a.average, cur)}
                        </dd>
                      </dl>
                    </div>
                  ))}
                </div>
              </Question>
            </>
          )}

          {part === 'rules' && (
            <Question
              title="Which rules stop what gets approved anyway?"
              note="For each rule: how many requests it sent to a person, and how many of those the person approved. A rule whose stops are nearly always approved may be too tight. This is not an error rate: the person can be wrong too."
            >
              {rules.length === 0 ? (
                <Empty>No rule with conditions decided a request in this period.</Empty>
              ) : (
                <div className="scroll-thin overflow-x-auto">
                  <table className="w-full min-w-[34rem] text-sm">
                    <thead>
                      <tr className="text-left text-xs text-muted">
                        <th className="py-1 pr-3 font-semibold">Rule</th>
                        <th className="px-2 py-1 text-right font-semibold">Stopped</th>
                        <th className="px-2 py-1 text-right font-semibold">Then approved</th>
                        <th className="px-2 py-1 text-right font-semibold">Then rejected</th>
                        <th className="px-2 py-1 text-right font-semibold">Refused</th>
                        <th className="py-1 pl-2 font-semibold">Approved anyway</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rules.map((r) => (
                        <tr key={r.id} className="border-t border-line">
                          <td translate="no" className="max-w-56 truncate py-2 pr-3 font-semibold">
                            {r.name}
                          </td>
                          {[r.stopped, r.approved, r.rejected, r.denied].map((n, i) => (
                            <td key={i} translate="no" className="px-2 py-2 text-right tabular-nums">
                              {n}
                            </td>
                          ))}
                          <td className="py-2 pl-2">
                            <span className="flex items-center gap-2">
                              <span className="h-2 w-24 overflow-hidden rounded-full bg-paper">
                                <span
                                  className={`meter-fill block h-full rounded-full ${(r.reversed ?? 0) >= 0.8 ? 'bg-gold-deep' : 'bg-brand'}`}
                                  style={{ transform: `scaleX(${r.reversed ?? 0})` }}
                                />
                              </span>
                              <span translate="no" className="font-semibold tabular-nums">
                                {percent(r.reversed)}
                              </span>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Question>
          )}

          {part === 'money' && (
            <>
              <Question
                title="Who gets most of the money?"
                note="Money that went through, by who received it, largest first. The percentage is the running share: this party and every larger one together. Amounts in different currencies are added as they are."
              >
                {parties.length === 0 ? (
                  <Empty>No money went through in this period.</Empty>
                ) : (
                  <ul className={BARS}>
                    {parties.slice(0, 8).map((p) => (
                      <Bar
                        key={p.party}
                        label={<span translate="no">{p.party}</span>}
                        ratio={p.amount / parties[0].amount}
                        value={money(p.amount, cur)}
                        note={percent(p.cumulative)}
                      />
                    ))}
                  </ul>
                )}
              </Question>

              <Question title="When do requests come in?" note="By day of the week and hour, in your own time zone.">
                <div className="scroll-thin overflow-x-auto">
                  <table className="border-separate border-spacing-0.5 text-xs" translate="no">
                    <tbody>
                      {grid.map((row, day) => (
                        <tr key={day}>
                          <th className="pr-2 text-left font-semibold text-muted" translate="yes">
                            {DAYS[day]}
                          </th>
                          {row.map((count, hour) => (
                            <td
                              key={hour}
                              title={`${hour}:00`}
                              className="size-6 rounded text-center tabular-nums"
                              style={
                                {
                                  background: count
                                    ? `color-mix(in srgb, var(--color-brand) ${Math.round(15 + (85 * count) / hottest)}%, var(--color-paper))`
                                    : 'var(--color-paper)',
                                  color: count / hottest > 0.55 ? 'white' : undefined,
                                } as CSSProperties
                              }
                            >
                              {count || ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr>
                        <th />
                        {grid[0].map((_, hour) => (
                          <td key={hour} className="text-center text-muted">
                            {hour % 6 === 0 ? hour : ''}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </Question>
            </>
          )}

          {part === 'running' && (
            <>
              <Question
                title="How is each agent running?"
                note="How long a request takes from start to end, waiting for a person included, and what the agents say they cost. Cost and tokens are whatever the agent reports: nothing here checks them."
              >
                <div className="scroll-thin overflow-x-auto">
                  <table className="w-full min-w-[32rem] text-sm">
                    <thead>
                      <tr className="text-left text-xs text-muted">
                        <th className="py-1 pr-3 font-semibold">Agent</th>
                        <th className="px-2 py-1 text-right font-semibold">Requests</th>
                        <th className="px-2 py-1 text-right font-semibold">Failed</th>
                        <th className="px-2 py-1 text-right font-semibold">Typical time</th>
                        <th className="px-2 py-1 text-right font-semibold">Cost</th>
                        <th className="py-1 pl-2 text-right font-semibold">Tokens</th>
                      </tr>
                    </thead>
                    <tbody translate="no">
                      {ops.agents.map((a) => (
                        <tr key={a.agent} className="border-t border-line">
                          <td className="py-2 pr-3 font-semibold">{agentName(a.agent)}</td>
                          <td className="px-2 py-2 text-right tabular-nums">{a.total}</td>
                          <td className={`px-2 py-2 text-right tabular-nums ${a.failed ? 'font-bold text-stop' : ''}`}>
                            {a.failed}
                          </td>
                          <td className="px-2 py-2 text-right tabular-nums">
                            {a.typical == null ? '–' : span(a.typical)}
                          </td>
                          <td className="px-2 py-2 text-right tabular-nums">
                            {a.cost == null ? '–' : money(a.cost)}
                          </td>
                          <td className="py-2 pl-2 text-right tabular-nums">
                            {a.tokens == null ? '–' : a.tokens.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Question>

              <Question
                title="What failed, and where?"
                note="A request that could not be planned, an action PayPal did not confirm, or an action your own system says it could not carry out after a yes."
              >
                {ops.failures.length === 0 ? (
                  <Empty>Nothing failed in this period.</Empty>
                ) : (
                  <ul className="-mx-3">
                    {ops.failures.map((f) => (
                      <RunLine key={f.run.id} run={f.run} onSelect={onSelect}>
                        <Pill tone="stop">{f.where}</Pill>
                      </RunLine>
                    ))}
                  </ul>
                )}
              </Question>

              <Question
                title="Who tried to steer the agents?"
                note="Requests whose message carried hidden text or instructions for the agent. They always stop for a person."
              >
                {ops.steered.length === 0 ? (
                  <Empty>No such message in this period.</Empty>
                ) : (
                  <ul className="-mx-3">
                    {ops.steered.map((run) => (
                      <RunLine key={run.id} run={run} onSelect={onSelect} />
                    ))}
                  </ul>
                )}
              </Question>
            </>
          )}

          {part === 'audit' && (
            <>
              <Question
                title="What deserves a second look?"
                note="The same amount to the same party twice within 30 days, an amount from 90% of a budget limit, and an amount far from what is usual here. Each one may be perfectly fine: it is a place to look, not a finding."
              >
                {odd.length === 0 ? (
                  <Empty>Nothing stands out in this period.</Empty>
                ) : (
                  <ul className="-mx-3">
                    {(allOdd ? odd : odd.slice(0, SHOWN)).map((x, i) => (
                      <RunLine key={`${x.run.id}:${x.kind}:${i}`} run={x.run} onSelect={onSelect}>
                        <Pill tone={ODD[x.kind].tone}>{ODD[x.kind].label}</Pill>
                      </RunLine>
                    ))}
                    {odd.length > SHOWN && !allOdd && (
                      <li className="px-3 pt-2">
                        <TextLink onClick={() => setAllOdd(true)} className="text-sm">
                          Show all <span translate="no">{odd.length}</span>
                        </TextLink>
                      </li>
                    )}
                  </ul>
                )}
              </Question>

              <Question
                title="What should an auditor test?"
                note="A sample of the requests that went through with nobody looking, drawn by amount: the total is cut into equal slices and one request is taken from each, so larger requests are more likely to be picked. Each one opens with its signed proof."
              >
                {audit.picked.length === 0 ? (
                  <Empty>No request with money went through alone in this period.</Empty>
                ) : (
                  <>
                    <p className="mb-2 text-sm text-muted">
                      Went through alone:{' '}
                      <strong translate="no" className="text-ink">
                        {money(audit.total, cur)}
                      </strong>
                      {' · '}One request for every{' '}
                      <strong translate="no" className="text-ink">
                        {money(audit.interval, cur)}
                      </strong>
                    </p>
                    <ul className="-mx-3">
                      {audit.picked.map((run) => (
                        <RunLine key={run.id} run={run} onSelect={onSelect} />
                      ))}
                    </ul>
                  </>
                )}
              </Question>

              <Question
                title="Do the amounts look natural?"
                note="In amounts that grow freely, the first digit is 1 about 30% of the time and 9 under 5% (Benford's law). A very different shape can mean invented or capped amounts. The line marks what is expected."
              >
                {digits == null ? (
                  <Empty>
                    This needs at least <span translate="no">{BENFORD_NEEDS}</span> requests with an amount to say
                    anything. Fewer than that, any shape is chance.
                  </Empty>
                ) : (
                  <ol className="flex gap-2" translate="no">
                    {digits.map((d) => (
                      <li key={d.digit} className="flex-1">
                        {/* The tallest bar or line fills the box; the rest are in proportion. */}
                        <span className="relative flex h-32 items-end">
                          <span
                            className="w-full rounded-t bg-brand"
                            style={{ height: `${(d.share / tallest) * 100}%` }}
                          />
                          <span
                            className="absolute inset-x-0 border-t-2 border-ink"
                            style={{ bottom: `${(d.expected / tallest) * 100}%` }}
                          />
                        </span>
                        <span className="block text-center text-xs text-muted">{d.digit}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </Question>
            </>
          )}
        </>
      )}
    </div>
  )
}
