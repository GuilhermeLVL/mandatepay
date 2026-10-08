import { Bot, ChevronDown, Clock, Copy, Headset, ShoppingCart, TriangleAlert, Users } from 'lucide-react'
import { useState, type Ref } from 'react'
import { sameAmountBefore } from '@/core/lib'
import type { Run } from '@/core/types'
import { useDossier, useMe } from '@/data/queries'
import { numberLocale, t, tr } from '@/i18n'
import { link } from '@/shell/route'
import { Card, Money, TextLink, Time, cx } from '@/ui'
import {
  SIGNALS,
  agentOf,
  amountOf,
  approvedBy,
  currencyOf,
  kindOf,
  messageOf,
  partyOf,
  reasonsOf,
  routeOf,
  slotsOf,
  titleOf,
  turnOf,
} from '../request/model'
import { Message } from '../request/Message'
import { RequestRecord } from '../request/RequestRecord'
import { Answer, type AnswerHandle, type AnswerKind } from './Answer'

// The reasons that matter most, a few at a time; the rest are one press away.
const SHOWN = 3
const ICON = { buyer: ShoppingCart, support: Headset, request: Bot }

/**
 * A request that is waiting, in the order a person needs it: what is asked, for how much and to
 * whom, why it stopped and what stands out, then everything on record, and only then the answer.
 */
export function DecisionCard({
  run,
  due,
  answer,
  onDone,
}: {
  run: Run
  /** PayPal's own deadline to answer, when the request is about a dispute. */
  due?: string | null
  answer?: Ref<AnswerHandle>
  onDone: (kind: AnswerKind) => void
}) {
  const [all, setAll] = useState(false)
  const [record, setRecord] = useState(false)
  const dossier = useDossier(run.id).data
  const kind = kindOf(run)
  const Agent = ICON[kind]
  const amount = amountOf(run)
  const currency = currencyOf(run)
  const party = partyOf(run)
  const slots = slotsOf(run)
  const said = approvedBy(run).length
  const turn = turnOf(run)

  // Signs in the message itself belong next to the reasons, not a click away.
  const signals = (dossier?.signals ?? []).filter((s) => SIGNALS[s]?.warn).map((s) => SIGNALS[s].text)
  // First among the reasons: a rule that matched must not push them under "show more".
  const why = [...signals, ...reasonsOf(run)]
  // What was written by someone outside. Shown before the answer whenever it shows signs of
  // steering, because it is the evidence and the button is right under it.
  const message = signals.length > 0 ? messageOf(run) : null
  const open = useMe().data?.sign_in_required === false
  // The same amount, already let through for the same party: the look of a duplicate.
  const twin = dossier ? sameAmountBefore(dossier.related ?? [], run.id, amount) : null

  return (
    <Card className="overflow-hidden">
      <header className="px-5 pt-6 pb-5 sm:px-8 sm:pt-7">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-muted">
          <Agent className="size-4 shrink-0" aria-hidden />
          <span>
            {kind === 'request' ? (
              <>
                <span translate="no">{agentOf(run)}</span> {t('decide.asks')}
              </>
            ) : (
              t(kind === 'support' ? 'decide.wants.support' : 'decide.wants.buyer')
            )}
          </span>
          {slots > 1 && <span className="text-hold">· {t('decide.step', { now: said + 1, of: slots })}</span>}
        </p>
        <h1 className="mt-2 text-title font-extrabold tracking-tight text-balance wrap-anywhere">
          {tr(titleOf(run))}
        </h1>
        {(amount != null || party) && (
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-muted">
            {amount != null && <Money wrap amount={amount} currency={currency} className="figure text-display text-ink" />}
            {party && (
              <span className="min-w-0">
                {t('decide.to')}{' '}
                <span translate="no" className="font-semibold break-all text-ink">
                  {party}
                </span>
              </span>
            )}
          </p>
        )}
      </header>

      <section className="border-t border-line px-5 py-5 sm:px-8">
        <h2 className="text-sm font-bold text-muted">{t('decide.why')}</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {twin && (
            <li className="flex gap-2.5 font-semibold text-stop">
              <Copy className="mt-1 size-4 shrink-0" aria-hidden />
              <span>
                {t('decide.duplicate.before')} <Time iso={twin.at} />. {t('decide.duplicate.check')}
              </span>
            </li>
          )}
          {(all ? why : why.slice(0, SHOWN)).map((reason) => (
            <li key={reason} className="flex gap-2.5">
              <TriangleAlert className="mt-1 size-4 shrink-0 text-hold" aria-hidden />
              <span className="min-w-0 wrap-anywhere">{tr(reason)}</span>
            </li>
          ))}
        </ul>
        {why.length > SHOWN && !all && (
          <button
            type="button"
            onClick={() => setAll(true)}
            className="target mt-2 rounded-sm text-sm font-semibold text-brand-deep underline-offset-2 hover:underline"
          >
            {t('decide.more', { count: why.length - SHOWN })}
          </button>
        )}
        {due && (
          <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-hold">
            <Clock className="size-4 shrink-0" aria-hidden />
            {t('decide.due', {
              // A day with no time is that day everywhere: read as local midnight it would show
              // as the day before, west of Greenwich.
              date: new Date(due).toLocaleDateString(numberLocale(), { day: 'numeric', month: 'long', timeZone: 'UTC' }),
            })}
          </p>
        )}
        {turn && (
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-hold">
            <Users className="size-4 shrink-0" aria-hidden />
            <span>
              {t('decide.turn')} <span translate="no">{turn}</span>
            </span>
          </p>
        )}
      </section>

      {message && (
        <section className="border-t border-line px-5 py-5 sm:px-8">
          <h2 className="text-sm font-bold text-muted">{t('decide.read.title')}</h2>
          <p className="mt-1 max-w-prose text-sm text-muted">{t('decide.read.lead')}</p>
          <div className="mt-3">
            <Message text={message} />
          </div>
        </section>
      )}

      <section className="border-t border-line">
        <button
          type="button"
          aria-expanded={record}
          onClick={() => setRecord(!record)}
          className="target flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold text-brand-deep hover:bg-wash sm:px-8"
        >
          <span>
            {t('decide.record')}
            <span className="block font-normal text-muted">{t('decide.record.lead')}</span>
          </span>
          <ChevronDown
            className={cx('size-4 shrink-0 transition-transform duration-(--duration-fast)', record && 'rotate-180')}
            aria-hidden
          />
        </button>
        {record && (
          <div className="border-t border-line px-5 py-5 sm:px-8">
            <RequestRecord run={run} />
          </div>
        )}
      </section>

      <footer className="border-t border-line bg-wash px-5 py-5 sm:px-8">
        <Answer
          // A new turn each time the request is theirs to answer again: after one approval of
          // several, and after it is handed to another group.
          key={`${said}:${routeOf(run)
            .map((s) => s.group)
            .join('>')}`}
          ref={answer}
          run={run}
          onDone={onDone}
        />
        {open && (
          <p className="mt-4 max-w-prose text-xs text-muted">
            {t('decide.unverified')} <TextLink {...link('settings')}>{t('decide.unverified.link')}</TextLink>
          </p>
        )}
      </footer>
    </Card>
  )
}
