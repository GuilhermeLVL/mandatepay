import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { api } from './api'
import { Button } from './ui'

const REASONS = [
  'The record contradicts the request',
  'The message looks manipulated',
  'The amount is too high',
  'Not enough information',
] as const

/** Approve or reject a waiting request. Rejecting asks why, so the next person can see it. */
export function Decide({
  runId,
  approveLabel = 'Approve',
  rejectLabel = 'Reject',
  approvers,
  onError,
}: {
  runId: string
  approveLabel?: string
  rejectLabel?: string
  // In the demo, the people who may answer this step; you say in whose name you answer.
  approvers?: string[]
  onError: (message: string) => void
}) {
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null)
  const [rejecting, setRejecting] = useState(false)
  const [note, setNote] = useState('')
  const [chosen, setChosen] = useState('')
  const as = approvers ? chosen || approvers[0] : 'operator'

  async function send(approved: boolean) {
    setBusy(approved ? 'approve' : 'reject')
    try {
      await api.resolve(runId, approved, as ?? 'operator', approved ? '' : note.trim())
    } catch (e) {
      onError((e as Error).message)
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {approvers && (
        <label className="flex items-center gap-2 text-sm text-hold">
          Answering as
          <select
            value={as}
            onChange={(e) => setChosen(e.target.value)}
            translate="no"
            className="rounded-full border border-gold-deep bg-sheet px-3 py-1 font-semibold text-ink"
          >
            {approvers.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      )}
      {rejecting ? (
        <div className="w-full max-w-md rounded-xl bg-sheet p-3 text-left">
          <p className="text-sm font-semibold">Why are you rejecting it?</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                aria-pressed={note === reason}
                onClick={() => setNote(reason)}
                className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-muted hover:border-stop aria-pressed:border-stop aria-pressed:bg-stop-soft aria-pressed:text-stop"
              >
                {reason}
              </button>
            ))}
          </div>
          <input
            aria-label="Reason for rejecting"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Or write your own"
            className="mt-2 w-full rounded-lg border border-line px-3 py-1.5 text-sm"
          />
          <div className="mt-2 flex justify-end gap-2">
            <Button disabled={busy !== null} onClick={() => setRejecting(false)}>
              Back
            </Button>
            <Button variant="danger" disabled={busy !== null} onClick={() => send(false)}>
              <X className="size-4" aria-hidden /> {busy === 'reject' ? 'Rejecting' : rejectLabel}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button
            variant="danger"
            data-answer="reject"
            disabled={busy !== null}
            onClick={() => setRejecting(true)}
          >
            <X className="size-4" aria-hidden /> {rejectLabel}
          </Button>
          <Button
            variant="approve"
            data-answer="approve"
            className="px-6 py-2.5"
            disabled={busy !== null}
            onClick={() => send(true)}
          >
            <Check className="size-4" aria-hidden /> {busy === 'approve' ? 'Approving' : approveLabel}
          </Button>
        </div>
      )}
    </div>
  )
}
