import {
  Bot,
  CircleCheck,
  Clock,
  FlaskConical,
  Headset,
  Lightbulb,
  ShoppingCart,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api, type Me } from './api'
import { DecisionPanel } from './DecisionPanel'
import { FirstVisit } from './FirstVisit'
import { firstVisit, rememberVisit } from './visit'
import { numberLocale } from './i18n'
import { requestAmount, requestTitle, routeOf } from './lib'
import type { Navigate } from './route'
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
import { Button, Sheet, TextLink } from './ui'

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

/** The group whose answer a waiting request needs next, if its route names one. */
function turnOf(run: Run): string | undefined {
  const route = routeOf(run)
  const said = (run.approvals ?? []).filter((a) => a.approved).length
  return route.flatMap((s) => Array<string>(s.approvals).fill(s.group))[said]
}

/** Where the work is: the requests waiting for a person, one in front of you at a time. */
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

  const queue = pending.filter(mine).sort(order)
  const others = pending.filter((r) => !mine(r)).sort(order)
  // Falls back to the first one, so answering a request moves straight on to the next.
  const selected = queue.find((r) => r.id === selectedId) ?? queue[0]
  const rest = queue.filter((r) => r.id !== selected?.id)
  const suggestion = insights?.suggestions[0]
  // The request just answered, as it stands now: with several approvals it may still wait.
  const answeredRun = answered && runs.find((r) => r.id === answered.id)
  const stillWaiting = Boolean(answeredRun && waitingNow(answeredRun))

  // J and K walk the list. A and R only open the second step of an answer; they send nothing.
  const ids = queue.map((r) => r.id).join()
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

  const ttl = setup?.people.approval_ttl_hours ?? 0
  const at = selected ? queue.indexOf(selected) : -1
  const agentIcon = (r: Run) => (r.kind === 'request' ? Bot : r.kind === 'toolkit' ? Headset : ShoppingCart)

  return (
    <div data-scroll className="scroll-thin h-full overflow-y-auto px-4 sm:px-6">
      <div className="mx-auto w-full max-w-3xl pt-3 pb-16">
        {answered && (
          <p
            role="status"
            className="enter mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-sheet px-4 py-3 text-sm"
          >
            <span className="font-semibold">
              {!answered.approved
                ? 'Rejected. Nothing was paid or sent.'
                : stillWaiting
                  ? 'Your approval is recorded. It still needs another approval before it runs.'
                  : answeredRun?.kind === 'request'
                    ? 'Approved. The agent has its yes.'
                    : 'Approved. It is running now.'}
            </span>
            <span className="text-muted">{answered.title}</span>
            {answeredRun && !stillWaiting && (
              <TextLink onClick={() => onGo('activity', answered.id)}>See it and the proof</TextLink>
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

        {queue.length === 0 && others.length === 0 && newcomer && runs.length === 0 ? (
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
        ) : !selected ? (
          <Sheet className="px-6 py-14 text-center">
            <CircleCheck className="mx-auto size-10 text-mint" aria-hidden />
            <h1 className="title mt-4 text-title">You're all caught up</h1>
            <p className="mx-auto mt-2 max-w-prose text-muted">
              When an agent asks for something outside your rules, it stops and shows up here.
            </p>
            <Button variant="primary" className="mt-6" onClick={() => onGo('test')}>
              <FlaskConical className="size-4" aria-hidden /> Run an example
            </Button>
          </Sheet>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1 text-sm text-muted">
              {queue.length === 1 ? (
                <p>One request is waiting for your answer</p>
              ) : (
                <p>
                  <strong className="text-ink">
                    <span translate="no">{at + 1}</span> of <span translate="no">{queue.length}</span>
                  </strong>{' '}
                  requests waiting for your answer
                </p>
              )}
              <span className="flex max-w-full gap-1.5 overflow-hidden" aria-hidden>
                {queue.map((r) => (
                  <span
                    key={r.id}
                    className={`pip h-1 shrink-0 rounded-full ${r.id === selected.id ? 'w-9 bg-brand' : 'w-5 bg-line'}`}
                  />
                ))}
              </span>
            </div>

            <div ref={panel}>
              <DecisionPanel
                key={selected.id}
                run={selected}
                events={events.filter((e) => e.run_id === selected.id)}
                mandates={mandates}
                catalog={catalog}
                toolkit={toolkit}
                inline
                onDone={(approved) =>
                  setAnswered({ id: selected.id, title: requestTitle(selected), approved })
                }
                onError={onError}
              />
            </div>

            {rest.map((r, i) => {
              const Icon = agentIcon(r)
              const paypalDue = insights?.pending[r.id]?.answer_due
              return (
                <button
                  key={r.id}
                  onClick={() => onSelect(r.id)}
                  className="pressable enter mt-3 flex w-full items-center gap-3 rounded-2xl border border-dashed border-muted/40 px-5 py-3.5 text-left text-sm text-muted hover:border-muted hover:bg-sheet"
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">
                    {i === 0 && 'Next:'}{' '}
                    <strong className="font-bold text-ink">{requestTitle(r)}</strong>
                  </span>
                  {paypalDue && (
                    <span
                      className="flex items-center gap-1 text-xs font-semibold text-hold"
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
                  )}
                  <span translate="no" className="figure text-ink">
                    {requestAmount(r) ?? ''}
                  </span>
                </button>
              )
            })}

            {suggestion && (
              <div className="enter mt-5 rounded-2xl bg-brand-soft p-4 text-sm">
                <p className="flex gap-2 text-brand-deep">
                  <Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {suggestion.text}
                </p>
                <Button variant="primary" className="mt-3" onClick={applySuggestion}>
                  Make it a rule
                </Button>
              </div>
            )}

            <p className="mt-5 hidden px-1 text-xs text-muted lg:block">
              Keys: J and K move through the list. A and R open the answer; nothing is sent until
              you confirm.
              {ttl > 0 && ` A request nobody answers in ${ttl} hours is refused.`}
            </p>
          </>
        )}

        {others.length > 0 && (
          <section className="mt-8">
            <h2 className="px-1 text-sm font-bold text-muted">Waiting on others</h2>
            {others.map((r) => {
              const Icon = agentIcon(r)
              return (
                <button
                  key={r.id}
                  onClick={() => onGo('activity', r.id)}
                  className="pressable mt-2 flex w-full items-center gap-3 rounded-2xl bg-sheet px-5 py-3.5 text-left text-sm"
                >
                  <Icon className="size-4 shrink-0 text-muted" aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-semibold">{requestTitle(r)}</span>
                  <span translate="no" className="figure">
                    {requestAmount(r) ?? ''}
                  </span>
                </button>
              )
            })}
          </section>
        )}
      </div>
    </div>
  )
}
