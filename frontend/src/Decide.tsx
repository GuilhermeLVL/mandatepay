import { Check, CornerUpLeft, Forward, Minus, Repeat, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { api } from './api'
import { Button, Input, Select, TextLink } from './ui'
import { useWorld } from './world'

const REASONS = [
  'The record contradicts the request',
  'The message looks manipulated',
  'The amount is too high',
  'It looks like a duplicate',
  'It goes over the budget',
  'Not enough information',
] as const

type Step = 'choose' | 'approve' | 'reject' | 'return' | 'forward' | 'less' | 'again' | 'sent'

/** What else can be answered here, beyond yes and no. */
export interface More {
  // Groups the step can be handed to, the one it is with left out.
  groups: string[]
  // For a request of an agent of yours: the amount asked, which a person may lower.
  asked?: { amount: string; currency: string }
  // For a request of an agent of yours: the agents it can be judged again as.
  agents?: { id: string; name: string }[]
  agent?: string
}

/**
 * Approve or reject a waiting request. Both answers take two steps: the first says which, the
 * second says what it will do and asks again. Nothing is sent from the first step, so a stray
 * key or click cannot move money.
 */
export function Decide({
  runId,
  approveLabel = 'Approve',
  rejectLabel = 'Reject',
  effect,
  outside = false,
  more,
  approvers,
  onDone,
  onError,
}: {
  runId: string
  approveLabel?: ReactNode
  rejectLabel?: string
  // What approving does, in one sentence: how much, to whom, through what.
  effect: ReactNode
  // The action happens in the agent's own system, not on this server or on PayPal.
  outside?: boolean
  more?: More
  // In the demo, the people who may answer this step; you say in whose name you answer.
  approvers?: string[]
  onDone?: (approved: boolean) => void
  onError: (message: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState<Step>('choose')
  const [note, setNote] = useState('')
  const [group, setGroup] = useState('')
  const [less, setLess] = useState('')
  const [other, setOther] = useState('')
  // What was done, said back once it is sent.
  const [done, setDone] = useState('Your answer was sent.')
  const [chosen, setChosen] = useState('')
  const as = approvers ? chosen || approvers[0] : 'operator'
  const world = useWorld()
  const back = useRef<HTMLButtonElement>(null)

  // The second step opens with the way back in focus, never the button that commits.
  useEffect(() => {
    if (step !== 'choose' && step !== 'sent') back.current?.focus()
  }, [step])
  useEffect(() => {
    if (step === 'choose' || step === 'sent') return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && setStep('choose')
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step, busy])

  async function send(approved: boolean) {
    setBusy(true)
    try {
      await api.resolve(runId, approved, as ?? 'operator', approved ? '' : note.trim())
      setStep('sent')
      onDone?.(approved)
    } catch (e) {
      onError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // The other answers. A request sent back ends like a rejection; one handed on or sent again
  // is still to be decided, so the list does not move on.
  async function sendOther(what: 'return' | 'forward' | 'less' | 'again') {
    setBusy(true)
    try {
      const approver = as ?? 'operator'
      if (what === 'return') await api.answer(runId, { action: 'return', approver, note: note.trim() })
      else if (what === 'forward')
        await api.answer(runId, { action: 'forward', approver, forward_to: group || more!.groups[0], note: note.trim() })
      else if (what === 'less') await api.answer(runId, { action: 'approve', approver, amount: typed })
      else await api.again(runId, { agent: other || more?.agent || null, note: note.trim(), approver })
      setDone(
        what === 'forward'
          ? 'Handed on. It now waits for the other group.'
          : what === 'again'
            ? 'Sent again. The new request was judged from the start.'
            : what === 'return'
              ? 'Sent back to the agent with your note.'
              : 'Your answer was sent.',
      )
      setStep('sent')
      if (what === 'return') onDone?.(false)
      if (what === 'less') onDone?.(true)
    } catch (e) {
      onError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  // "1.250,50" is how an amount is typed in Portuguese and Spanish.
  const typed = less.includes(',') ? less.replace(/\./g, '').replace(',', '.').trim() : less.trim()
  const lower = Number(typed)
  const lessOk = Boolean(more?.asked) && lower > 0 && lower <= Number(more!.asked!.amount)

  return (
    <div className="flex w-full flex-col gap-3">
      {approvers && (
        <label className="flex items-center gap-2 text-sm text-muted">
          Answering as
          <Select
            value={as}
            onChange={(e) => setChosen(e.target.value)}
            translate="no"
            className="w-auto font-semibold"
          >
            {approvers.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Select>
        </label>
      )}
      {step === 'sent' ? (
        <p role="status" className="text-sm font-semibold text-muted">
          {done}
        </p>
      ) : step === 'choose' ? (
        <>
          {/* Approving is the answer the screen leads to; saying no is always beside it. */}
          <div className="grid gap-3 sm:grid-cols-[1fr_1.6fr]">
            <Button size="lg" data-answer="reject" onClick={() => setStep('reject')}>
              <X className="size-4" aria-hidden /> {rejectLabel}
            </Button>
            <Button variant="primary" size="lg" data-answer="approve" onClick={() => setStep('approve')}>
              <Check className="size-4" aria-hidden /> {approveLabel}
            </Button>
          </div>
          <p className="text-center text-sm text-muted">You confirm in the next step.</p>
          {/* The other answers stay small: most requests only need yes or no. */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-line pt-3 text-sm">
            <span className="text-muted">Or:</span>
            <TextLink onClick={() => setStep('return')}>
              <CornerUpLeft className="size-4" aria-hidden /> Send it back
            </TextLink>
            {more && more.groups.length > 0 && (
              <TextLink onClick={() => setStep('forward')}>
                <Forward className="size-4" aria-hidden /> Hand it to another group
              </TextLink>
            )}
            {more?.asked && (
              <TextLink onClick={() => setStep('less')}>
                <Minus className="size-4" aria-hidden /> Approve a smaller amount
              </TextLink>
            )}
            {more?.agents && (
              <TextLink onClick={() => setStep('again')}>
                <Repeat className="size-4" aria-hidden /> Judge it again
              </TextLink>
            )}
          </div>
        </>
      ) : step === 'return' || step === 'forward' || step === 'less' || step === 'again' ? (
        <div role="group" aria-label="Another answer" className="enter w-full text-left">
          {step === 'return' && (
            <>
              <p className="text-sm font-semibold">What should the agent fix before it asks again?</p>
              <Input
                aria-label="Note for the agent"
                value={note}
                maxLength={500}
                onChange={(e) => setNote(e.target.value)}
                placeholder="The invoice number is missing"
                className="mt-2"
              />
              <p className="mt-2 text-sm text-muted">
                Nothing is paid or sent. The agent is told to fix it and ask again, with your note.
              </p>
            </>
          )}
          {step === 'forward' && (
            <>
              <p className="text-sm font-semibold">Who should decide this instead?</p>
              <Select
                aria-label="Group"
                translate="no"
                value={group || more!.groups[0]}
                onChange={(e) => setGroup(e.target.value)}
                className="mt-2"
              >
                {more!.groups.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </Select>
              <Input
                aria-label="Note"
                value={note}
                maxLength={500}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Why you are handing it on (optional)"
                className="mt-2"
              />
              <p className="mt-2 text-sm text-muted">
                The request keeps waiting, now for that group. It needs as many approvals as before.
              </p>
            </>
          )}
          {step === 'less' && (
            <>
              <p className="text-sm font-semibold">Up to what amount do you approve?</p>
              <span className="mt-2 flex items-center gap-2">
                <Input
                  fit
                  inputMode="decimal"
                  aria-label="Amount you approve"
                  value={less}
                  onChange={(e) => setLess(e.target.value)}
                  placeholder={more!.asked!.amount}
                  className="w-32"
                />
                <span translate="no" className="text-sm text-muted">
                  {more!.asked!.currency}
                </span>
              </span>
              <p className="mt-2 text-sm text-muted">
                It can only be less than what was asked. The agent is told the amount you approved,
                and its own system carries it out.
              </p>
            </>
          )}
          {step === 'again' && (
            <>
              <p className="text-sm font-semibold">Judge this request again as which agent?</p>
              <Select
                aria-label="Agent"
                translate="no"
                value={other || more!.agent}
                onChange={(e) => setOther(e.target.value)}
                className="mt-2"
              >
                {more!.agents!.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
              <p className="mt-2 text-sm text-muted">
                This request is closed and a new one, with the same content, goes through the rules
                and limits from the start. Use it after you changed a rule, or when the request
                belongs to another agent. The new one always waits for a person, and for at least
                the same approvals as this one.
              </p>
            </>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.6fr]">
            <Button ref={back} size="lg" disabled={busy} onClick={() => setStep('choose')}>
              Back
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={busy || (step === 'return' && !note.trim()) || (step === 'less' && !lessOk)}
              onClick={() => sendOther(step)}
            >
              {step === 'return'
                ? 'Send it back'
                : step === 'forward'
                  ? 'Hand it on'
                  : step === 'less'
                    ? 'Approve this amount'
                    : 'Judge it again'}
            </Button>
          </div>
        </div>
      ) : (
        <div
          role="group"
          aria-label={step === 'approve' ? 'Confirm the approval' : 'Confirm the rejection'}
          className="enter w-full text-left"
        >
          {step === 'approve' ? (
            <>
              <p className="text-sm font-semibold text-muted">If you approve</p>
              <p className="mt-1 text-lg font-semibold">{effect}</p>
              <p className="mt-2 text-sm text-muted">
                {outside
                  ? "This server only answers. The agent's own system carries it out."
                  : world === 'sandbox'
                    ? 'PayPal Sandbox: real API calls, test money.'
                    : 'Simulated: nothing leaves this server.'}{' '}
                It cannot be undone from here.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold">Why are you rejecting it?</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    aria-pressed={note === reason}
                    onClick={() => setNote(reason)}
                    className="rounded-full border border-line bg-sheet px-3 py-1 text-xs font-semibold text-muted hover:border-stop aria-pressed:border-stop aria-pressed:bg-stop-soft aria-pressed:text-stop"
                  >
                    {reason}
                  </button>
                ))}
              </div>
              <Input
                aria-label="Reason for rejecting"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Or write your own"
                className="mt-2"
              />
              <p className="mt-2 text-sm text-muted">Nothing will be paid or sent. The agent is told no.</p>
            </>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1.6fr]">
            <Button ref={back} size="lg" disabled={busy} onClick={() => setStep('choose')}>
              Back
            </Button>
            {step === 'approve' ? (
              <Button variant="primary" size="lg" disabled={busy} onClick={() => send(true)}>
                <Check className="size-4" aria-hidden /> {busy ? 'Approving' : 'Yes, approve'}
              </Button>
            ) : (
              <Button variant="danger" size="lg" disabled={busy} onClick={() => send(false)}>
                <X className="size-4" aria-hidden /> {busy ? 'Rejecting' : 'Yes, reject'}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
