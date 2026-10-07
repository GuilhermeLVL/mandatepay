import {
  CircleCheck,
  Clock,
  FlaskConical,
  Headset,
  Inbox,
  Lightbulb,
  ShoppingCart,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { api, type Me } from './api'
import { DecisionPanel } from './DecisionPanel'
import { FirstVisit } from './FirstVisit'
import { firstVisit, rememberVisit } from './visit'
import { numberLocale } from './i18n'
import { byPerson, requestAmount, requestParty, requestTitle, statusOf, when } from './lib'
import type { Navigate } from './route'
import { RunDetail } from './RunDetail'
import { ToolkitRunDetail } from './ToolkitRunDetail'
import type {
  AuditEvent,
  Catalog,
  Insights,
  Mandate,
  RoutingDoc,
  Run,
  SetupStatus,
  ToolkitInfo,
} from './types'
import { Button, PageHeader, Pill, Sheet, Tabs, TextLink } from './ui'

type Tab = 'mine' | 'others' | 'decided'

interface Props {
  runs: Run[]
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  toolkit: ToolkitInfo | null
  setup: SetupStatus | null
  me: Me | null
  selectedId: string | null
  onSelect: (id: string) => void
  onGo: Navigate
  onToolkitChange: (info: ToolkitInfo) => void
  onError: (message: string) => void
}

const waitingNow = (r: Run) => r.status === 'awaiting_approval'
const sameDay = (iso: string, now: Date) => new Date(iso).toDateString() === now.toDateString()

/** The group whose answer a waiting request needs next, if its route names one. */
function turnOf(run: Run): string | undefined {
  const route = (run.kind === 'toolkit' ? run.current?.routing?.route : run.routing?.route) ?? []
  const said = (run.approvals ?? []).filter((a) => a.approved).length
  return route.flatMap((s) => Array<string>(s.approvals).fill(s.group))[said]
}

/** Where the work is: requests waiting for a person, with the decision beside the list. */
export function InboxView({
  runs,
  events,
  mandates,
  catalog,
  toolkit,
  setup,
  me,
  selectedId,
  onSelect,
  onGo,
  onToolkitChange,
  onError,
}: Props) {
  const [tab, setTab] = useState<Tab>('mine')
  // What was just answered, said back once so the list moving on is not the only sign.
  const [answered, setAnswered] = useState<{ id: string; title: string; approved: boolean } | null>(
    null,
  )
  const [newcomer] = useState(firstVisit)
  const [insights, setInsights] = useState<Insights | null>(null)
  const [doc, setDoc] = useState<RoutingDoc | null>(null)
  const panel = useRef<HTMLDivElement>(null)

  const pending = runs.filter(waitingNow)
  // Changes whenever a run starts waiting or gets an answer, which is when insights move.
  const waitingKey = pending.map((r) => r.id).join()
  const rulesKey = JSON.stringify(toolkit?.policy)
  useEffect(() => {
    let current = true
    api.insights().then(
      (next) => current && setInsights(next),
      () => {},
    )
    return () => {
      current = false
    }
  }, [waitingKey, rulesKey])
  useEffect(() => {
    api.routing().then(setDoc, () => {})
  }, [])

  // With sign-in off, anyone here may answer anything. With it on, a step that belongs to a
  // group you are not in is somebody else's to answer.
  const mine = (run: Run) => {
    if (!me?.sign_in_required) return true
    const group = turnOf(run)
    if (!group) return true
    return Boolean(me.approver && doc?.groups.find((g) => g.name === group)?.members.includes(me.approver))
  }
  const due = (r: Run) => insights?.pending[r.id]?.answer_due ?? '9999'
  const score = (r: Run) => insights?.pending[r.id]?.score ?? 0
  // PayPal's deadline first, then what stands out most, then the longest wait.
  const order = (a: Run, b: Run) =>
    due(a).localeCompare(due(b)) || score(b) - score(a) || a.created_at.localeCompare(b.created_at)

  const lists: Record<Tab, Run[]> = {
    mine: pending.filter(mine).sort(order),
    others: pending.filter((r) => !mine(r)).sort(order),
    decided: runs.filter(byPerson).slice(0, 50),
  }
  // A tab that no longer exists (sign-in went off) falls back to the first one.
  const shown: Tab = tab === 'others' && !me?.sign_in_required ? 'mine' : tab
  const visible = lists[shown]
  // Falls back to the first one, so answering a request moves straight on to the next.
  const selected = visible.find((r) => r.id === selectedId) ?? visible[0]
  const suggestion = shown === 'mine' ? insights?.suggestions[0] : undefined
  // The request just answered, as it stands now: with several approvals it may still wait.
  const answeredRun = answered && runs.find((r) => r.id === answered.id)
  const stillWaiting = Boolean(answeredRun && waitingNow(answeredRun))

  // J and K walk the list. A and R only open the second step of an answer; they send nothing.
  const ids = visible.map((r) => r.id).join()
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return
      if (document.querySelector('[role=dialog]')) return
      const key = e.key.toLowerCase()
      const list = ids ? ids.split(',') : []
      if (key === 'j' || key === 'k') {
        const at = list.indexOf(selected?.id ?? '')
        const next = list[Math.min(Math.max(at + (key === 'j' ? 1 : -1), 0), list.length - 1)]
        if (next) onSelect(next)
      } else if (key === 'a' || key === 'r') {
        panel.current
          ?.querySelector<HTMLButtonElement>(`[data-answer=${key === 'a' ? 'approve' : 'reject'}]`)
          ?.click()
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ids, selected?.id, onSelect])

  async function applySuggestion() {
    if (!toolkit || !suggestion) return
    try {
      const policy = await api.setToolkitPolicy({
        ...toolkit.policy,
        [suggestion.field]: suggestion.value,
      })
      onToolkitChange({ ...toolkit, policy })
    } catch (e) {
      onError((e as Error).message)
    }
  }

  const [now] = useState(() => new Date())
  const today = runs.filter((r) => sameDay(r.created_at, now))
  const stats = [
    {
      label: 'Went through alone today',
      value: today.filter((r) => (r.status === 'paid' || r.status === 'completed') && !byPerson(r))
        .length,
    },
    { label: 'Blocked by the rules today', value: today.filter((r) => r.status === 'denied' && !byPerson(r)).length },
    { label: 'Answered by a person today', value: today.filter(byPerson).length },
  ]
  const ttl = setup?.people.approval_ttl_hours ?? 0
  const detail = (run: Run) => ({
    run,
    events: events.filter((e) => e.run_id === run.id),
    onError,
  })

  return (
    <div className="mx-auto flex h-full w-full max-w-7xl flex-col px-4 pt-7 sm:px-8">
      <PageHeader
        eyebrow={
          <>
            <Inbox className="size-3.5" aria-hidden /> Inbox
          </>
        }
        title={
          lists.mine.length === 0 ? (
            <>
              Nothing is <em>waiting for you.</em>
            </>
          ) : lists.mine.length === 1 ? (
            <>
              One request is <em>waiting for you.</em>
            </>
          ) : (
            <>
              <span translate="no">{lists.mine.length}</span> requests are{' '}
              <em>waiting for you.</em>
            </>
          )
        }
      >
        <dl className="flex flex-wrap gap-x-7 gap-y-2 text-sm">
          {stats.map((s) => (
            <div key={s.label}>
              <dd className="figure text-lg text-ink">{s.value}</dd>
              <dt className="mt-0.5 max-w-28 text-xs text-muted">{s.label}</dt>
            </div>
          ))}
        </dl>
      </PageHeader>

      <div className="mt-5">
        <Tabs
          label="Inbox"
          value={shown}
          onChange={setTab}
          options={[
            {
              id: 'mine' as const,
              label: 'Needs you',
              count: lists.mine.length,
              alert: lists.mine.length > 0,
            },
            // Without sign-in anyone here answers everything, so nothing ever waits on others.
            ...(me?.sign_in_required
              ? [{ id: 'others' as const, label: 'Waiting on others', count: lists.others.length }]
              : []),
            { id: 'decided' as const, label: 'Decided', count: lists.decided.length },
          ]}
        />
      </div>

      {answered && (
        <p
          role="status"
          className="enter mt-4 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-sheet px-4 py-3 text-sm"
        >
          <span className="font-semibold">
            {!answered.approved
              ? 'Rejected. Nothing was paid or sent.'
              : stillWaiting
                ? 'Your approval is recorded. It still needs another approval before it runs.'
                : 'Approved. It is running now.'}
          </span>
          <span className="text-muted">{answered.title}</span>
          {answeredRun && !stillWaiting && (
            <TextLink
              onClick={() => {
                setTab('decided')
                onSelect(answered.id)
              }}
            >
              See it and the proof
            </TextLink>
          )}
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setAnswered(null)}
            className="ml-auto grid size-6 place-items-center rounded-full text-muted hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        </p>
      )}

      {visible.length === 0 && shown === 'mine' && newcomer && runs.length === 0 ? (
        <FirstVisit
          onExample={() => {
            rememberVisit()
            onGo('test')
          }}
          onSetup={() => {
            rememberVisit()
            onGo('learn', 'paypal')
          }}
        />
      ) : visible.length === 0 ? (
        <div className="mx-auto max-w-xl py-14 text-center">
          <CircleCheck className="mx-auto size-10 text-mint" aria-hidden />
          <p className="mt-4 text-lg font-semibold text-ink">
            {shown === 'mine'
              ? "You're all caught up"
              : shown === 'others'
                ? 'Nothing is waiting on someone else'
                : 'No request has needed a person yet'}
          </p>
          <p className="mt-2 text-muted">
            {shown === 'mine'
              ? 'When an agent asks for something outside your rules, it stops and shows up here.'
              : shown === 'others'
                ? me?.sign_in_required
                  ? 'Requests whose next step belongs to a group you are not in show up here.'
                  : 'Sign-in is off on this server, so anyone here can answer every request. With personal codes on, steps that belong to other groups show up here.'
                : 'Requests a person approved or rejected are kept here, with who answered and why.'}
          </p>
          {shown === 'mine' && (
            <Button variant="primary" className="mt-6" onClick={() => onGo('test')}>
              <FlaskConical className="size-4" aria-hidden /> Run an example
            </Button>
          )}
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 gap-5 py-5 lg:grid-cols-[24rem_1fr]">
          <aside className="flex min-h-0 flex-col">
            {suggestion && (
              <div className="enter mb-3 shrink-0 rounded-2xl bg-brand-soft p-3 text-sm">
                <p className="flex gap-2 text-brand-deep">
                  <Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {suggestion.text}
                </p>
                <Button variant="primary" className="mt-2 py-1.5" onClick={applySuggestion}>
                  Make it a rule
                </Button>
              </div>
            )}
            <ul className="scroll-thin max-h-80 min-h-0 flex-1 divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-sheet lg:max-h-none">
              {visible.map((r, i) => {
                const Icon = r.kind === 'toolkit' ? Headset : ShoppingCart
                const paypalDue = insights?.pending[r.id]?.answer_due
                return (
                  <li key={r.id} className="enter" style={{ '--i': Math.min(i, 8) } as CSSProperties}>
                    <button
                      onClick={() => onSelect(r.id)}
                      aria-current={r.id === selected?.id ? 'true' : undefined}
                      className="pressable grid w-full grid-cols-[1.25rem_1fr_auto] items-start gap-x-3 px-4 py-3.5 text-left hover:bg-paper aria-[current=true]:bg-brand-soft"
                    >
                      <Icon className="mt-0.5 size-4 text-muted" aria-hidden />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-ink">
                          {requestTitle(r)}
                        </span>
                        <span translate="no" className="block truncate text-xs text-muted">
                          {[requestParty(r), when(r.created_at)].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="figure block text-sm text-ink">{requestAmount(r) ?? ''}</span>
                        {shown === 'decided' ? (
                          <Pill tone={statusOf(r).tone}>{statusOf(r).label}</Pill>
                        ) : (
                          paypalDue && (
                            <span
                              className="mt-0.5 flex items-center justify-end gap-1 text-xs font-semibold text-hold"
                              title="PayPal's deadline to answer this dispute"
                            >
                              <Clock className="size-3" aria-hidden />
                              <span translate="no">
                                {new Date(paypalDue).toLocaleDateString(numberLocale(), {
                                  day: '2-digit',
                                  month: '2-digit',
                                })}
                              </span>
                            </span>
                          )
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 hidden shrink-0 text-xs text-muted lg:block">
              Keys: J and K move through the list. A and R open the answer; nothing is sent until
              you confirm.
              {ttl > 0 && shown !== 'decided' && ` A request nobody answers in ${ttl} hours is refused.`}
            </p>
          </aside>

          <section ref={panel} className="scroll-thin min-h-0 lg:overflow-y-auto lg:pr-1">
            {selected && waitingNow(selected) ? (
              <Sheet key={selected.id} className="view px-5 py-10 sm:px-10">
                <div className="mx-auto max-w-3xl">
                <DecisionPanel
                  run={selected}
                  events={events.filter((e) => e.run_id === selected.id)}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  compact
                  inline
                  onDone={(approved) =>
                    setAnswered({ id: selected.id, title: requestTitle(selected), approved })
                  }
                  onError={onError}
                />
                </div>
              </Sheet>
            ) : selected?.kind === 'toolkit' ? (
              <ToolkitRunDetail key={selected.id} {...detail(selected)} risk={toolkit?.risk ?? {}} />
            ) : selected ? (
              <RunDetail
                key={selected.id}
                {...detail(selected)}
                mandate={mandates.find((m) => m.id === selected.mandate_id)}
                merchants={catalog?.merchants ?? []}
              />
            ) : null}
          </section>
        </div>
      )}
    </div>
  )
}
