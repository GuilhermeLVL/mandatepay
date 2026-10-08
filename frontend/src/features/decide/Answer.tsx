import { Check, CornerUpLeft, Forward, Minus, Repeat, X } from 'lucide-react'
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { registeredAgents } from '@/core/agents'
import { api } from '@/core/api'
import { money } from '@/core/lib'
import type { Run } from '@/core/types'
import { refreshLive, useWorld } from '@/data/queries'
import { t, tr, type Key } from '@/i18n'
import { Button, Field, Input, Select, toast } from '@/ui'
import { amountOf, currencyOf, kindOf, partyOf, titleOf } from '../request/model'
import { useTurn } from '../request/turn'

const REASONS: Key[] = [
  'answer.reason.contradicts',
  'answer.reason.manipulated',
  'answer.reason.tooHigh',
  'answer.reason.duplicate',
  'answer.reason.budget',
  'answer.reason.info',
]

/** What a person can answer. Yes and no lead; the other four are for the request that fits neither. */
export type AnswerKind = 'approve' | 'reject' | 'return' | 'forward' | 'less' | 'again'
type Step = 'choose' | AnswerKind

export interface AnswerHandle {
  /** Opens the second step of an answer. Nothing is sent: that takes the button in that step. */
  open: (kind: 'approve' | 'reject') => void
}

/**
 * The answer to a waiting request. Every answer takes two steps: the first says which, the
 * second says what it will do and asks again. Nothing is sent from the first step, so a stray
 * key or click cannot move money.
 */
export function Answer({
  run,
  ref,
  onDone,
}: {
  run: Run
  ref?: Ref<AnswerHandle>
  onDone: (kind: AnswerKind) => void
}) {
  const [step, setStep] = useState<Step>('choose')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [group, setGroup] = useState('')
  const [less, setLess] = useState('')
  const [other, setOther] = useState('')
  const [chosen, setChosen] = useState('')
  const world = useWorld()
  const { approvers, others } = useTurn(run)
  const back = useRef<HTMLButtonElement>(null)

  const kind = kindOf(run)
  const asked = kind === 'request'
  const amount = amountOf(run)
  const currency = currencyOf(run)
  const party = partyOf(run)
  const what = tr(titleOf(run))
  const shown = amount != null ? money(amount, currency) : null
  // With sign-in off nobody is identified, so the answer is given in a name from the group.
  const as = approvers?.length ? chosen || approvers[0] : 'operator'
  const agents = asked ? registeredAgents() : []

  useImperativeHandle(ref, () => ({ open: (next) => !busy && setStep(next) }), [busy])

  // The second step opens with the way back in focus, never the button that commits.
  useEffect(() => {
    if (step !== 'choose') back.current?.focus()
  }, [step])
  useEffect(() => {
    if (step === 'choose') return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && setStep('choose')
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, busy])

  // "1.250,50" is how an amount is typed in Portuguese.
  const typed = less.includes(',') ? less.replace(/\./g, '').replace(',', '.').trim() : less.trim()
  const lessOk = amount != null && Number(typed) > 0 && Number(typed) <= Number(amount)

  async function send(answer: AnswerKind) {
    setBusy(true)
    try {
      const text = note.trim()
      if (answer === 'approve') await api.answer(run.id, { action: 'approve', approver: as })
      else if (answer === 'reject') await api.answer(run.id, { action: 'reject', approver: as, note: text })
      else if (answer === 'return') await api.answer(run.id, { action: 'return', approver: as, note: text })
      else if (answer === 'forward')
        await api.answer(run.id, { action: 'forward', approver: as, forward_to: group || others[0], note: text })
      else if (answer === 'less') await api.answer(run.id, { action: 'approve', approver: as, amount: typed })
      else await api.again(run.id, { agent: other || run.agent || null, note: text, approver: as })
      onDone(answer)
      await refreshLive()
      // A request that is still here (handed on, or one approval of several) starts over.
      setStep('choose')
      setNote('')
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  const to = party ? t('answer.effect.to', { party }) : ''
  const effect =
    kind === 'request'
      ? t('answer.effect.request', { what, amount: shown ? ` (${shown})` : '', to })
      : kind === 'support'
        ? t('answer.effect.support', { what, amount: shown ? ` (${shown})` : '', to })
        : t('answer.effect.buyer', { what, amount: shown ?? '', to })

  const actions = (commit: ReactNode) => (
    <div className="mt-5 grid gap-3 sm:grid-cols-5">
      <Button ref={back} size="lg" disabled={busy} onClick={() => setStep('choose')} className="sm:col-span-2">
        {t('common.back')}
      </Button>
      <div className="grid sm:col-span-3">{commit}</div>
    </div>
  )

  return (
    <div className="flex w-full flex-col gap-4">
      {approvers && approvers.length > 0 && (
        <Field label={t('answer.as')} className="sm:max-w-64">
          <Select value={as} onChange={(e) => setChosen(e.target.value)} translate="no">
            {approvers.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Select>
        </Field>
      )}

      {step === 'choose' && (
        <>
          {/* Approving is the answer the screen leads to; saying no is always beside it. */}
          <div className="grid gap-3 sm:grid-cols-5">
            <Button size="lg" data-answer="reject" onClick={() => setStep('reject')} className="sm:col-span-2">
              <X className="size-4 shrink-0" aria-hidden /> {t(kind === 'buyer' ? 'answer.reject.payment' : 'answer.reject')}
            </Button>
            <Button
              variant="primary"
              size="lg"
              data-answer="approve"
              onClick={() => setStep('approve')}
              className="sm:col-span-3"
            >
              <Check className="size-4 shrink-0" aria-hidden />
              {t(kind === 'buyer' ? 'answer.approve.payment' : 'answer.approve')}
              {shown && <span translate="no">{shown}</span>}
            </Button>
          </div>
          <p className="text-center text-sm text-muted">{t('answer.next')}</p>
          {/* The other answers stay small: most requests only need yes or no. */}
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-line pt-3">
            <Button variant="ghost" size="sm" onClick={() => setStep('return')}>
              <CornerUpLeft className="size-4" aria-hidden /> {t('answer.return')}
            </Button>
            {others.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setStep('forward')}>
                <Forward className="size-4" aria-hidden /> {t('answer.forward')}
              </Button>
            )}
            {asked && amount != null && (
              <Button variant="ghost" size="sm" onClick={() => setStep('less')}>
                <Minus className="size-4" aria-hidden /> {t('answer.less')}
              </Button>
            )}
            {asked && (
              <Button variant="ghost" size="sm" onClick={() => setStep('again')}>
                <Repeat className="size-4" aria-hidden /> {t('answer.again')}
              </Button>
            )}
          </div>
        </>
      )}

      {step === 'approve' && (
        <div role="group" aria-label={t('answer.approve.confirm')}>
          <p className="text-sm font-semibold text-muted">{t('answer.approve.if')}</p>
          <p className="mt-1 text-lg font-semibold wrap-anywhere">{effect}</p>
          <p className="mt-2 text-sm text-muted">
            {t(asked ? 'answer.world.outside' : world === 'sandbox' ? 'answer.world.sandbox' : 'answer.world.simulated')}{' '}
            {t('answer.irreversible')}
          </p>
          {actions(
            <Button variant="primary" size="lg" loading={busy} onClick={() => send('approve')}>
              <Check className="size-4" aria-hidden /> {t('answer.approve.yes')}
            </Button>,
          )}
        </div>
      )}

      {step === 'reject' && (
        <div role="group" aria-label={t('answer.reject.confirm')}>
          <p className="text-sm font-semibold">{t('answer.reject.why')}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {REASONS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={note === t(key)}
                onClick={() => setNote(t(key))}
                className="target pressable rounded-full border border-line bg-sheet px-3 py-1 text-sm font-semibold text-muted hover:border-stop aria-pressed:border-stop aria-pressed:bg-stop-soft aria-pressed:text-stop"
              >
                {t(key)}
              </button>
            ))}
          </div>
          <Input
            aria-label={t('answer.reject.reason')}
            value={note}
            maxLength={500}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('answer.reject.own')}
            className="mt-2"
          />
          <p className="mt-2 text-sm text-muted">{t('answer.reject.effect')}</p>
          {actions(
            <Button variant="danger" size="lg" loading={busy} onClick={() => send('reject')}>
              <X className="size-4" aria-hidden /> {t('answer.reject.yes')}
            </Button>,
          )}
        </div>
      )}

      {step === 'return' && (
        <div role="group" aria-label={t('answer.return')}>
          <Field label={t('answer.return.what')} hint={t('answer.return.effect')}>
            <Input
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('answer.return.example')}
            />
          </Field>
          {actions(
            <Button variant="primary" size="lg" loading={busy} disabled={!note.trim()} onClick={() => send('return')}>
              {t('answer.return')}
            </Button>,
          )}
        </div>
      )}

      {step === 'forward' && (
        <div role="group" aria-label={t('answer.forward')} className="flex flex-col gap-3">
          <Field label={t('answer.forward.who')} hint={t('answer.forward.effect')}>
            <Select translate="no" value={group || others[0]} onChange={(e) => setGroup(e.target.value)}>
              {others.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </Select>
          </Field>
          <Field label={t('answer.forward.note')} optional={t('common.optional')}>
            <Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
          </Field>
          {actions(
            <Button variant="primary" size="lg" loading={busy} onClick={() => send('forward')}>
              {t('answer.forward.yes')}
            </Button>,
          )}
        </div>
      )}

      {step === 'less' && amount != null && (
        <div role="group" aria-label={t('answer.less')}>
          <Field
            label={t('answer.less.upTo', { currency })}
            hint={t('answer.less.effect')}
            error={less && !lessOk ? t('answer.less.invalid', { amount: shown ?? '' }) : undefined}
            className="sm:max-w-64"
          >
            <Input inputMode="decimal" value={less} onChange={(e) => setLess(e.target.value)} placeholder={amount} />
          </Field>
          {actions(
            <Button variant="primary" size="lg" loading={busy} disabled={!lessOk} onClick={() => send('less')}>
              {t('answer.less.yes')}
            </Button>,
          )}
        </div>
      )}

      {step === 'again' && (
        <div role="group" aria-label={t('answer.again')}>
          <Field label={t('answer.again.as')} hint={t('answer.again.effect')}>
            <Select translate="no" value={other || run.agent} onChange={(e) => setOther(e.target.value)}>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </Field>
          {actions(
            <Button variant="primary" size="lg" loading={busy} onClick={() => send('again')}>
              {t('answer.again')}
            </Button>,
          )}
        </div>
      )}
    </div>
  )
}
