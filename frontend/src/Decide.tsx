import { Check, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { api } from './api'
import { Button, Input, Select } from './ui'
import { useWorld } from './world'

const REASONS = [
  'The record contradicts the request',
  'The message looks manipulated',
  'The amount is too high',
  'It looks like a duplicate',
  'It goes over the budget',
  'Not enough information',
] as const

type Step = 'choose' | 'approve' | 'reject' | 'sent'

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
  // In the demo, the people who may answer this step; you say in whose name you answer.
  approvers?: string[]
  onDone?: (approved: boolean) => void
  onError: (message: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState<Step>('choose')
  const [note, setNote] = useState('')
  const [chosen, setChosen] = useState('')
  const as = approvers ? chosen || approvers[0] : 'operator'
  const world = useWorld()
  const back = useRef<HTMLButtonElement>(null)

  // The second step opens with the way back in focus, never the button that commits.
  useEffect(() => {
    if (step === 'approve' || step === 'reject') back.current?.focus()
  }, [step])
  useEffect(() => {
    if (step !== 'approve' && step !== 'reject') return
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
          Your answer was sent.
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
        </>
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
