import { useState, type CSSProperties, type ReactNode } from 'react'
import { agentName, registeredAgents } from '@/core/agents'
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
} from '@/core/analysis'
import { requestParty, requestTitle, type Tone } from '@/core/lib'
import { operations } from '@/core/ops'
import type { AuditEvent, Mandate, Run } from '@/core/types'
import { numberLocale, tr } from '@/i18n'
import { link } from '@/shell/route'
import { Card, Field, Filter, Money, Section, Select, Status, Table, Td, Th, Time, cx } from '@/ui'

// The copy of this screen came over from the old console with its Portuguese already written,
// so it is looked up with `tr` instead of being keyed again (checked by i18n/phrases.test.ts).

const PATH: Record<Path, { label: string; tone: string }> = {
  alone: { label: 'Went through alone', tone: 'bg-mint' },
  approved: { label: 'Approved by a person', tone: 'bg-brand' },
  waiting: { label: 'Waiting for a person', tone: 'bg-gold-deep' },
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
      <span className="min-w-0 sm:truncate">{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-paper">
        <span
          className={cx('block h-full origin-left rounded-full', tone)}
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, ratio))})` }}
        />
      </span>
      <span translate="no" className="tabular text-right font-semibold">
        {value}
        {note && <span className="ml-2 font-normal text-muted max-sm:hidden">{note}</span>}
      </span>
    </li>
  )
}

const Bars = ({ children }: { children: ReactNode }) => (
  <ul className="grid grid-cols-[minmax(0,7.5rem)_minmax(2.5rem,1fr)_auto] items-center gap-x-3 gap-y-3 text-sm sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto]">
    {children}
  </ul>
)

/** One question the history can answer, with what the answer does and does not mean. */
function Question({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <Card className="px-5 py-5 sm:px-6">
      <Section title={tr(title)} lead={note ? tr(note) : undefined}>
        {children}
      </Section>
    </Card>
  )
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-muted">{tr(label)}</dt>
      <dd translate="no" className="tabular text-title font-bold">
        {value}
      </dd>
    </div>
  )
}

const Stats = ({ children }: { children: ReactNode }) => <dl className="flex flex-wrap gap-x-10 gap-y-3">{children}</dl>
const Empty = ({ children }: { children: string }) => <p className="text-sm text-muted">{tr(children)}</p>
const Lines = ({ children }: { children: ReactNode }) => <ul className="divide-y divide-line">{children}</ul>

/** A request as a line that opens it. */
function RunLine({ run, children }: { run: Run; children?: ReactNode }) {
  const amount = amountOf(run)
  const party = requestParty(run)
  return (
    <li>
      <a
        {...link('history', run.id)}
        className="pressable -mx-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-sm px-2 py-2.5 text-sm hover:bg-wash"
      >
        {children}
        <span className="min-w-32 flex-1 truncate">
          {tr(requestTitle(run))}
          {party && (
            <span translate="no" className="text-muted">
              {' · '}
              {party}
            </span>
          )}
        </span>
        <Time iso={run.created_at} className="text-muted" />
        {amount != null && <Money amount={amount} currency={currencyOf(run)} className="font-semibold" />}
      </a>
    </li>
  )
}

/** What the history says about the control: paths, rules, waiting, money, and what to audit. */
export function Insights({ runs, events, mandates }: { runs: Run[]; events: AuditEvent[]; mandates: Mandate[] }) {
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
    buyer: mandates.filter((m) => !m.revoked).flatMap((m) => [Number(m.auto_approve_below), Number(m.max_per_transaction)]),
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <Filter
          label={tr('What to look at')}
          value={part}
          onChange={setPart}
          options={[
            { id: 'overview', label: tr('Overview') },
            { id: 'rules', label: tr('Rules'), count: rules.length || undefined },
            { id: 'money', label: tr('Money') },
            { id: 'running', label: tr('Running'), count: ops.failures.length || undefined },
            { id: 'audit', label: tr('Audit'), count: odd.length || undefined },
          ]}
        />
        <div className="ml-auto flex flex-wrap gap-3">
          <Field label={tr('Period')}>
            <Select value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
              <option value="7">{tr('7 days')}</option>
              <option value="30">{tr('30 days')}</option>
              <option value="all">{tr('All time')}</option>
            </Select>
          </Field>
          {currencies.length > 1 && (
            <Field label={tr('Currency')}>
              <Select translate="no" value={cur} onChange={(e) => setCurrency(e.target.value)}>
                {currencies.map((id) => (
                  <option key={id}>{id}</option>
                ))}
              </Select>
            </Field>
          )}
          <Field label={tr('Which agent')} className="max-w-56">
            <Select value={agent} onChange={(e) => setAgent(e.target.value)}>
              <option value="all">{tr('Every agent')}</option>
              {asking.map((id) => (
                <option key={id} value={id}>
                  {agentName(id)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>

      {shown.length === 0 ? (
        <Card className="px-5 py-5 sm:px-6">
          <Empty>No requests in this period.</Empty>
        </Card>
      ) : (
        <>
          {part === 'overview' && (
            <>
              <Question
                title="Where did every request go?"
                note="Each request ends on one of these paths. The amount is the money those requests were about."
              >
                <Stats>
                  <Stat label="requests" value={shown.length} />
                  <Stat label="went through with nobody looking" value={percent(aloneShare(shown))} />
                  <Stat label="waiting now" value={steps.find((s) => s.path === 'waiting')?.count ?? 0} />
                </Stats>
                <Bars>
                  {steps.map((s) => (
                    <Bar
                      key={s.path}
                      label={tr(PATH[s.path].label)}
                      tone={PATH[s.path].tone}
                      ratio={s.count / most}
                      value={s.count}
                      note={s.amount ? <Money amount={s.amount} currency={cur} /> : undefined}
                    />
                  ))}
                </Bars>
              </Question>

              <Question
                title="How long do requests wait for a person?"
                note="From the moment a person was asked to the last answer."
              >
                <Stats>
                  <Stat label="half are answered within" value={waiting.median == null ? '–' : span(waiting.median)} />
                  <Stat label="nine in ten within" value={waiting.p90 == null ? '–' : span(waiting.p90)} />
                  <Stat label="answered" value={waiting.answered} />
                </Stats>
                {waiting.oldest ? (
                  <>
                    <h3 className="text-sm font-bold">{tr('Waiting now, by how long')}</h3>
                    <Bars>
                      {waiting.ages.map((age) => (
                        <Bar
                          key={age.id}
                          label={tr(age.id)}
                          tone="bg-gold-deep"
                          ratio={age.count / Math.max(1, ...waiting.ages.map((a) => a.count))}
                          value={age.count}
                        />
                      ))}
                    </Bars>
                    <h3 className="text-sm font-bold">{tr('The oldest')}</h3>
                    <Lines>
                      <RunLine run={waiting.oldest.run}>
                        <Status tone="hold">
                          <span translate="no">{span(waiting.oldest.ms)}</span>
                        </Status>
                      </RunLine>
                    </Lines>
                  </>
                ) : (
                  <Empty>Nothing is waiting.</Empty>
                )}
              </Question>

              <Question title="Do the agents behave differently?" note="The same numbers for each agent, side by side.">
                <Table label={tr('Do the agents behave differently?')}>
                  <thead>
                    <tr>
                      <Th>{tr('Agent')}</Th>
                      <Th className="text-right">{tr('Requests')}</Th>
                      <Th className="text-right">{tr('Went through alone')}</Th>
                      <Th className="text-right">{tr('Approved, of what a person answered')}</Th>
                      <Th className="text-right">{tr('Average amount')}</Th>
                    </tr>
                  </thead>
                  <tbody translate="no">
                    {agents.map((a) => (
                      <tr key={a.agent}>
                        <Td className="font-semibold">{agentName(a.agent)}</Td>
                        <Td className="tabular text-right">{a.total}</Td>
                        <Td className="tabular text-right">{percent(a.alone)}</Td>
                        <Td className="tabular text-right">{percent(a.approvedShare)}</Td>
                        <Td className="text-right">{a.average == null ? '–' : <Money amount={a.average} currency={cur} />}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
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
                <Table label={tr('Which rules stop what gets approved anyway?')}>
                  <thead>
                    <tr>
                      <Th>{tr('Rule')}</Th>
                      <Th className="text-right">{tr('Stopped')}</Th>
                      <Th className="text-right">{tr('Then approved')}</Th>
                      <Th className="text-right">{tr('Then rejected')}</Th>
                      <Th className="text-right">{tr('Refused')}</Th>
                      <Th>{tr('Approved anyway')}</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rules.map((r) => (
                      <tr key={r.id}>
                        <Td className="font-semibold">{tr(r.name)}</Td>
                        {[r.stopped, r.approved, r.rejected, r.denied].map((n, i) => (
                          <Td key={i} translate="no" className="tabular text-right">
                            {n}
                          </Td>
                        ))}
                        <Td>
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-paper">
                              <span
                                className={cx(
                                  'block h-full origin-left rounded-full',
                                  (r.reversed ?? 0) >= 0.8 ? 'bg-gold-deep' : 'bg-brand',
                                )}
                                style={{ transform: `scaleX(${r.reversed ?? 0})` }}
                              />
                            </span>
                            <span translate="no" className="tabular font-semibold">
                              {percent(r.reversed)}
                            </span>
                          </span>
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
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
                  <Bars>
                    {parties.slice(0, 8).map((p) => (
                      <Bar
                        key={p.party}
                        label={<span translate="no">{p.party}</span>}
                        ratio={p.amount / parties[0].amount}
                        value={<Money amount={p.amount} currency={cur} />}
                        note={percent(p.cumulative)}
                      />
                    ))}
                  </Bars>
                )}
              </Question>

              <Question title="When do requests come in?" note="By day of the week and hour, in your own time zone.">
                <div className="scroll-thin overflow-x-auto" tabIndex={0} role="region" aria-label={tr('When do requests come in?')}>
                  <table className="border-separate border-spacing-0.5 text-xs" translate="no">
                    <tbody>
                      {grid.map((row, day) => (
                        <tr key={day}>
                          <th scope="row" className="pr-2 text-left font-semibold text-muted" translate="yes">
                            {tr(DAYS[day])}
                          </th>
                          {row.map((count, hour) => (
                            <td
                              key={hour}
                              title={`${hour}:00`}
                              className="tabular size-6 rounded-sm text-center"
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
                      <tr aria-hidden>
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
                <Table label={tr('How is each agent running?')}>
                  <thead>
                    <tr>
                      <Th>{tr('Agent')}</Th>
                      <Th className="text-right">{tr('Requests')}</Th>
                      <Th className="text-right">{tr('Failed')}</Th>
                      <Th className="text-right">{tr('Typical time')}</Th>
                      <Th className="text-right">{tr('Cost')}</Th>
                      <Th className="text-right">{tr('Tokens')}</Th>
                    </tr>
                  </thead>
                  <tbody translate="no">
                    {ops.agents.map((a) => (
                      <tr key={a.agent}>
                        <Td className="font-semibold">{agentName(a.agent)}</Td>
                        <Td className="tabular text-right">{a.total}</Td>
                        <Td className={cx('tabular text-right', a.failed > 0 && 'font-bold text-stop')}>{a.failed}</Td>
                        <Td className="tabular text-right">{a.typical == null ? '–' : span(a.typical)}</Td>
                        <Td className="text-right">{a.cost == null ? '–' : <Money amount={a.cost} />}</Td>
                        <Td className="tabular text-right">
                          {a.tokens == null ? '–' : a.tokens.toLocaleString(numberLocale())}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Question>

              <Question
                title="What failed, and where?"
                note="A request that could not be planned, an action PayPal did not confirm, or an action your own system says it could not carry out after a yes."
              >
                {ops.failures.length === 0 ? (
                  <Empty>Nothing failed in this period.</Empty>
                ) : (
                  <Lines>
                    {ops.failures.map((f) => (
                      <RunLine key={f.run.id} run={f.run}>
                        <Status tone="stop">{tr(f.where)}</Status>
                      </RunLine>
                    ))}
                  </Lines>
                )}
              </Question>

              <Question
                title="Who tried to steer the agents?"
                note="Requests whose message carried hidden text or instructions for the agent. They always stop for a person."
              >
                {ops.steered.length === 0 ? (
                  <Empty>No such message in this period.</Empty>
                ) : (
                  <Lines>
                    {ops.steered.map((run) => (
                      <RunLine key={run.id} run={run} />
                    ))}
                  </Lines>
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
                  <>
                    <Lines>
                      {(allOdd ? odd : odd.slice(0, SHOWN)).map((x, i) => (
                        <RunLine key={`${x.run.id}:${x.kind}:${i}`} run={x.run}>
                          <Status tone={ODD[x.kind].tone}>{tr(ODD[x.kind].label)}</Status>
                        </RunLine>
                      ))}
                    </Lines>
                    {odd.length > SHOWN && !allOdd && (
                      <button
                        type="button"
                        onClick={() => setAllOdd(true)}
                        className="target self-start rounded-sm text-sm font-semibold text-brand-deep underline-offset-2 hover:underline"
                      >
                        {tr('Show all')} <span translate="no">{odd.length}</span>
                      </button>
                    )}
                  </>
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
                    <p className="text-sm text-muted">
                      {tr('Went through alone:')} <Money amount={audit.total} currency={cur} className="font-bold text-ink" />
                      {' · '}
                      {tr('One request for every')}{' '}
                      <Money amount={audit.interval} currency={cur} className="font-bold text-ink" />
                    </p>
                    <Lines>
                      {audit.picked.map((run) => (
                        <RunLine key={run.id} run={run} />
                      ))}
                    </Lines>
                  </>
                )}
              </Question>

              <Question
                title="Do the amounts look natural?"
                note="In amounts that grow freely, the first digit is 1 about 30% of the time and 9 under 5% (Benford's law). A very different shape can mean invented or capped amounts. The line marks what is expected."
              >
                {digits == null ? (
                  <p className="text-sm text-muted">
                    {tr('This needs at least')} <span translate="no">{BENFORD_NEEDS}</span>{' '}
                    {tr('requests with an amount to say anything. Fewer than that, any shape is chance.')}
                  </p>
                ) : (
                  <ol className="flex gap-2" translate="no">
                    {digits.map((d) => (
                      <li key={d.digit} className="flex-1" title={`${d.digit}: ${percent(d.share)} (${percent(d.expected)})`}>
                        {/* The tallest bar or line fills the box; the rest are in proportion. */}
                        <span className="relative flex h-32 items-end">
                          <span className="w-full rounded-t-sm bg-brand" style={{ height: `${(d.share / tallest) * 100}%` }} />
                          <span
                            className="absolute inset-x-0 border-t-2 border-ink"
                            style={{ bottom: `${(d.expected / tallest) * 100}%` }}
                          />
                        </span>
                        <span className="block text-center text-xs text-muted">{d.digit}</span>
                        <span className="tabular block text-center text-xs">{percent(d.share)}</span>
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
