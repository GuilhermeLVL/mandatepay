import { ChevronLeft, ChevronRight, CircleCheck, Clock, Lightbulb, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api } from '@/core/api'
import type { Run } from '@/core/types'
import { keys, queryClient, useCatalog, useInsights, useRuns, useSetup, useToolkit } from '@/data/queries'
import { numberLocale, t, tn, tr, type Key } from '@/i18n'
import { link, navigate } from '@/shell/route'
import { Async, Button, Card, EmptyState, IconButton, Note, Page, Skeleton, TextLink, toast } from '@/ui'
import { useStartTask } from '../agents/start'
import { titleOf } from '../request/model'
import { RequestRow } from '../request/RequestRow'
import { useMine } from '../request/turn'
import type { AnswerHandle, AnswerKind } from './Answer'
import { DecisionCard } from './DecisionCard'
import { FirstVisit } from './FirstVisit'
import { firstVisit } from './visit'

const waitingNow = (r: Run) => r.status === 'awaiting_approval'

// What the screen says back once an answer is sent.
const SAID: Record<AnswerKind, Key> = {
  approve: 'decide.said.approved',
  reject: 'decide.said.rejected',
  return: 'decide.said.returned',
  forward: 'decide.said.forwarded',
  less: 'decide.said.less',
  again: 'decide.said.again',
}

interface Answered {
  id: string
  title: string
  kind: AnswerKind
}

/** Where the work is: the requests waiting for a person, one in front of you at a time. */
export function DecidePage({ selectedId }: { selectedId?: string }) {
  const runs = useRuns()
  return (
    <Page width="narrow">
      <h1 className="sr-only">{t('decide.title')}</h1>
      <Async
        query={runs}
        loading={
          <Card className="flex flex-col gap-4 px-5 py-7 sm:px-8">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="mt-4 h-24" />
          </Card>
        }
      >
        {(all) => <Queue runs={all} selectedId={selectedId} />}
      </Async>
    </Page>
  )
}

function Queue({ runs, selectedId }: { runs: Run[]; selectedId?: string }) {
  // What was just answered, said back once so the list moving on is not the only sign.
  const [answered, setAnswered] = useState<Answered | null>(null)
  const [newcomer] = useState(firstVisit)
  const insights = useInsights().data
  const toolkit = useToolkit().data
  const setup = useSetup().data
  const mine = useMine()
  const answer = useRef<AnswerHandle>(null)

  const due = (r: Run) => insights?.pending[r.id]?.answer_due ?? '9999'
  const score = (r: Run) => insights?.pending[r.id]?.score ?? 0
  // PayPal's deadline first, then what stands out most, then the longest wait.
  const order = (a: Run, b: Run) =>
    due(a).localeCompare(due(b)) || score(b) - score(a) || a.created_at.localeCompare(b.created_at)

  const pending = runs.filter(waitingNow)
  const queue = pending.filter(mine).sort(order)
  const others = pending.filter((r) => !mine(r)).sort(order)
  // Falls back to the first one, so answering a request moves straight on to the next.
  const selected = queue.find((r) => r.id === selectedId) ?? queue[0]
  const at = selected ? queue.indexOf(selected) : -1
  const rest = queue.filter((r) => r.id !== selected?.id)
  const suggestion = insights?.suggestions[0]

  // J and K walk the list. A and R only open the second step of an answer; they send nothing.
  const ids = queue.map((r) => r.id).join()
  const currentId = selected?.id
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return
      if (document.querySelector('[role=dialog],[role=alertdialog],[role=menu]')) return
      const key = e.key.toLowerCase()
      const list = ids ? ids.split(',') : []
      if (key === 'j' || key === 'k') {
        const next = list[Math.min(Math.max(list.indexOf(currentId ?? '') + (key === 'j' ? 1 : -1), 0), list.length - 1)]
        if (next && next !== currentId) navigate.replace('decide', next)
      } else if (key === 'a') answer.current?.open('approve')
      else if (key === 'r') answer.current?.open('reject')
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [ids, currentId])

  async function applySuggestion() {
    if (!toolkit || !suggestion) return
    try {
      const policy = await api.setToolkitPolicy({ ...toolkit.policy, [suggestion.field]: suggestion.value })
      queryClient.setQueryData(keys.toolkit, { ...toolkit, policy })
      await queryClient.invalidateQueries({ queryKey: keys.insights })
      toast.done(t('decide.suggestion.done'))
    } catch (problem) {
      toast.error(problem)
    }
  }

  // The request just answered, as it stands now: with several approvals it may still wait.
  const answeredRun = answered && runs.find((r) => r.id === answered.id)
  const stillWaiting = Boolean(answeredRun && waitingNow(answeredRun))
  const said: Key | null = !answered
    ? null
    : answered.kind === 'approve' && stillWaiting
      ? 'decide.said.recorded'
      : answered.kind === 'approve' && answeredRun?.kind === 'request'
        ? 'decide.said.approved.request'
        : SAID[answered.kind]
  const ttl = setup?.people.approval_ttl_hours ?? 0

  return (
    <>
      {answered && said && (
        <Note
          live
          tone={answered.kind === 'reject' ? 'stop' : answered.kind === 'approve' || answered.kind === 'less' ? 'ok' : 'neutral'}
          title={t(said)}
          action={
            <IconButton label={t('common.close')} onClick={() => setAnswered(null)}>
              <X className="size-4" aria-hidden />
            </IconButton>
          }
        >
          <span className="wrap-anywhere">{answered.title}</span>{' '}
          <TextLink {...link('history', answered.id)}>{t('decide.said.see')}</TextLink>
        </Note>
      )}

      {!selected && others.length === 0 && newcomer && runs.length === 0 ? (
        <FirstVisit />
      ) : !selected ? (
        <AllCaughtUp />
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 text-sm text-muted">
            <p aria-live="polite">
              {queue.length === 1 ? (
                t('decide.count.only')
              ) : (
                <>
                  <strong className="tabular text-ink">{t('decide.count.at', { at: at + 1, of: queue.length })}</strong>{' '}
                  {t('decide.count.waiting')}
                </>
              )}
            </p>
            {queue.length > 1 && (
              <div className="flex items-center gap-1">
                <IconButton
                  label={t('decide.previous')}
                  disabled={at === 0}
                  onClick={() => navigate.replace('decide', queue[at - 1].id)}
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </IconButton>
                <IconButton
                  label={t('decide.next')}
                  disabled={at === queue.length - 1}
                  onClick={() => navigate.replace('decide', queue[at + 1].id)}
                >
                  <ChevronRight className="size-4" aria-hidden />
                </IconButton>
              </div>
            )}
          </div>

          <DecisionCard
            key={selected.id}
            run={selected}
            due={insights?.pending[selected.id]?.answer_due}
            answer={answer}
            onDone={(kind) => setAnswered({ id: selected.id, title: tr(titleOf(selected)), kind })}
          />

          {suggestion && (
            <Note
              title={
                <span className="flex items-center gap-2">
                  <Lightbulb className="size-4 shrink-0 text-brand-deep" aria-hidden /> {t('decide.suggestion')}
                </span>
              }
              action={
                <Button size="sm" onClick={applySuggestion}>
                  {t('decide.suggestion.apply')}
                </Button>
              }
            >
              {tr(suggestion.text)}
            </Note>
          )}

          {rest.length > 0 && (
            <section aria-label={t('decide.rest')}>
              <h2 className="text-sm font-bold text-muted">{t('decide.rest')}</h2>
              <ul className="mt-1 divide-y divide-line">
                {rest.map((r) => {
                  const paypalDue = insights?.pending[r.id]?.answer_due
                  return (
                    <li key={r.id}>
                      <RequestRow run={r} section="decide" />
                      {paypalDue && (
                        <p className="-mt-2 flex items-center gap-1 pb-3 text-xs font-semibold text-hold">
                          <Clock className="size-3" aria-hidden />
                          {t('decide.due', {
                            date: new Date(paypalDue).toLocaleDateString(numberLocale(), { day: 'numeric', month: 'short', timeZone: 'UTC' }),
                          })}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <p className="text-xs text-muted max-lg:hidden">
            {t('decide.keys')}
            {ttl > 0 && ` ${tn('decide.ttl', ttl)}`}
          </p>
        </>
      )}

      {others.length > 0 && (
        <section aria-label={t('decide.others')}>
          <h2 className="text-sm font-bold text-muted">{t('decide.others')}</h2>
          <p className="text-sm text-muted">{t('decide.others.lead')}</p>
          <ul className="mt-1 divide-y divide-line">
            {others.map((r) => (
              <li key={r.id}>
                <RequestRow run={r} section="history" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

// A purchase too large to go through alone: it stops, and shows up here.
const EXAMPLE = 'needs_approval'

function AllCaughtUp() {
  const [busy, start] = useStartTask()
  const example = useCatalog().data?.scenarios.find((s) => s.id === EXAMPLE)
  return (
    <Card>
      <EmptyState
        icon={<CircleCheck className="size-5" aria-hidden />}
        title={t('decide.empty.title')}
        action={
          example && (
            <Button loading={busy} onClick={() => start('buyer', example.task, example.id)}>
              {t('decide.empty.example')}
            </Button>
          )
        }
      >
        {t('decide.empty.body')}
      </EmptyState>
    </Card>
  )
}
