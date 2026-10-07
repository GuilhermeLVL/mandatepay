import { Check, X } from 'lucide-react'
import { agentName } from './agents'
import { ACTION_LABEL } from './conditions'
import { Dossier } from './Dossier'
import { byPerson, money, requestReasons, statusOf } from './lib'
import { ProofButton } from './ProofButton'
import { Message, Stopped } from './TaskParts'
import type { Run } from './types'
import { Button, Pill, Sheet } from './ui'

/** A request from an agent the owner registered: what it asked, what it said, what became of it. */
export function RequestDetail({
  run,
  onDecide,
  onError,
}: {
  run: Run
  onDecide?: () => void
  onError: (message: string) => void
}) {
  const currency = run.currency ?? 'USD'
  const reasons = requestReasons(run)
  const fields = Object.entries(run.fields ?? {})
  // `own` is text of the business or a figure, shown as it is.
  const facts: { label: string; value: string; own: boolean }[] = [
    { label: 'Agent', value: agentName(run.agent ?? ''), own: true },
    { label: 'Kind of action', value: ACTION_LABEL[run.action ?? ''] ?? run.action ?? '', own: false },
  ]
  if (run.amount != null) facts.push({ label: 'Amount', value: money(run.amount, currency), own: true })
  if (run.approved_amount != null)
    facts.push({ label: 'Amount approved', value: money(run.approved_amount, currency), own: true })
  if (run.counterparty) facts.push({ label: 'Who receives', value: run.counterparty, own: true })

  return (
    <div className="space-y-6">
      <Sheet className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow">What the agent asked to do</p>
          <div className="flex items-center gap-2">
            <Pill tone={statusOf(run).tone}>{statusOf(run).label}</Pill>
            {run.status !== 'running' && <ProofButton runId={run.id} onError={onError} />}
          </div>
        </div>
        <h2 translate="no" className="mt-2 text-lg font-bold [overflow-wrap:anywhere] text-ink">
          {run.summary ?? run.task}
        </h2>
        {run.status === 'awaiting_approval' && onDecide && (
          <p className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-hold-soft px-4 py-3 text-sm text-hold">
            <span className="flex items-center gap-2 font-semibold">
              <span className="hold-dot" aria-hidden /> This request is waiting for an answer.
            </span>
            <Button variant="primary" onClick={onDecide}>
              Decide it now
            </Button>
          </p>
        )}
        {run.reason && run.status !== 'completed' && (
          <Stopped reason={run.reason} waiting={run.status === 'awaiting_approval'} />
        )}
        <p className="mt-4 text-sm text-muted">
          This server only answers yes, no or wait, and keeps the record. The agent's own system
          carries the action out after a yes.
        </p>
      </Sheet>

      <Sheet className="p-5">
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[11rem_minmax(0,1fr)]">
          {facts.map((fact) => (
            <div key={fact.label} className="contents">
              <dt className="text-muted">{fact.label}</dt>
              <dd translate={fact.own ? 'no' : undefined} className="font-semibold [overflow-wrap:anywhere]">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
        {fields.length > 0 && (
          <>
            <p className="eyebrow mt-5">Sent by the agent, not checked</p>
            <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
              {fields.map(([key, value]) => (
                <div key={key} className="contents">
                  <dt translate="no" className="font-mono [overflow-wrap:anywhere] text-muted max-sm:mt-1.5">
                    {key}
                  </dt>
                  <dd translate="no" className="[overflow-wrap:anywhere]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </Sheet>

      {run.status === 'completed' && (
        <Sheet className="p-5">
          <p className="eyebrow">What the agent did after the yes</p>
          {run.outcome ? (
            <dl className="mt-2 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[11rem_minmax(0,1fr)]">
              <dt className="text-muted">Carried out</dt>
              <dd className={`font-semibold ${run.outcome.executed ? '' : 'text-stop'}`}>
                {run.outcome.executed ? 'yes' : 'no'}
              </dd>
              {run.outcome.reference && (
                <>
                  <dt className="text-muted">Reference</dt>
                  <dd translate="no" className="[overflow-wrap:anywhere]">{run.outcome.reference}</dd>
                </>
              )}
              {run.outcome.error && (
                <>
                  <dt className="text-muted">Error</dt>
                  <dd translate="no" className="[overflow-wrap:anywhere] text-stop">
                    {run.outcome.error}
                  </dd>
                </>
              )}
            </dl>
          ) : (
            <p className="mt-2 text-sm text-muted">
              It has not said yet. An agent reports what happened with one more call, so a failure
              after the yes shows here.
            </p>
          )}
        </Sheet>
      )}

      {run.message && (
        <Sheet className="p-5">
          <p className="eyebrow">Text the agent read</p>
          <Message text={run.message} />
        </Sheet>
      )}

      {(reasons.length > 0 || (run.approvals?.length ?? 0) > 0) && (
        <Sheet className="p-5">
          {reasons.length > 0 && (
            <>
              <h3 className="font-semibold">
                {/* The same list explains a yes with nobody looking and a stop. */}
                {run.status === 'completed' && !byPerson(run)
                  ? 'Why it went through alone'
                  : run.status === 'denied' && !byPerson(run)
                    ? 'Why it was blocked'
                    : 'Why it did not go through alone'}
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </>
          )}
          {(run.approvals?.length ?? 0) > 0 && (
            <>
              <h3 className={`font-semibold ${reasons.length ? 'mt-5' : ''}`}>Answers so far</h3>
              <ul className="mt-2 space-y-1 text-sm">
                {run.approvals!.map((a, i) => (
                  <li key={i} className="flex items-center gap-2">
                    {a.approved ? (
                      <Check className="size-4 text-mint" aria-hidden />
                    ) : (
                      <X className="size-4 text-stop" aria-hidden />
                    )}
                    <span translate="no" className="font-semibold">
                      {a.approver}
                    </span>
                    {a.note && (
                      <span translate="no" className="text-muted">
                        {a.note}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Sheet>
      )}

      <Sheet className="p-5">
        <Dossier runId={run.id} currency={currency} />
      </Sheet>
    </div>
  )
}
