import {
  BadgeCheck,
  Check,
  CircleDashed,
  Hand,
  ShieldQuestion,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from './api'
import { Decide } from './Decide'
import { Dossier } from './Dossier'
import {
  clock,
  describeEvent,
  isFresh,
  money,
  RISK_LABEL,
  STATUS,
  toolkitPipeline,
  toolLabel,
  type Tone,
} from './lib'
import { ProofButton } from './ProofButton'
import { RoutePanel } from './RoutePanel'
import { Pipeline } from './RunDetail'
import type { AuditEvent, Run, ToolCall, ToolResult } from './types'
import { Pill, Sheet, short } from './ui'

interface Props {
  run: Run
  events: AuditEvent[]
  risk: Record<string, string>
  // False where the decision is taken on the screen behind, so it is not offered twice.
  decide?: boolean
  onError: (message: string) => void
}

const OUTCOME: Record<ToolResult['outcome'], { label: string; tone: Tone }> = {
  executed: { label: 'Done', tone: 'ok' },
  denied: { label: 'Blocked by policy', tone: 'stop' },
  rejected: { label: 'Not approved', tone: 'stop' },
  failed: { label: 'PayPal refused', tone: 'stop' },
  unknown: { label: 'Outcome unknown', tone: 'hold' },
  in_progress: { label: 'Already running', tone: 'hold' },
}

// Where the guard first saw a recipient: PayPal's copy, the message the agent read, or neither.
const ORIGIN: Record<string, { label: string; tone: Tone }> = {
  account: { label: 'On the PayPal record', tone: 'ok' },
  untrusted_text: { label: 'From the message, not on record', tone: 'stop' },
  agent: { label: 'Added by the agent', tone: 'hold' },
}

/** A merchant-side agent run: the PayPal tool calls it asked for and what happened to each. */
export function ToolkitRunDetail({ run, events, risk, decide = true, onError }: Props) {
  const calls = run.calls ?? []
  const results = run.results ?? []
  const waiting = run.status === 'awaiting_approval' ? run.current : null
  const approved = events.some((e) => e.type === 'tool_call_reviewed' && e.payload.approved)

  return (
    <div className="space-y-6">
      <Sheet className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-muted">Message handed to the support agent</p>
            <p className="mt-1 max-w-[70ch] text-sm whitespace-pre-wrap text-ink">{run.task}</p>
          </div>
          <div className="flex items-center gap-2">
            {run.status !== 'running' && <ProofButton runId={run.id} onError={onError} />}
            <Pill tone={STATUS[run.status].tone}>{STATUS[run.status].label}</Pill>
          </div>
        </div>
        <Pipeline stations={toolkitPipeline(run, approved)} />
        {run.reason && run.status !== 'completed' && (
          <p className="mt-4 rounded-xl bg-stop-soft p-3 text-sm text-stop">{run.reason}</p>
        )}
      </Sheet>

      {waiting && (
        <ActionApproval
          run={run}
          call={waiting}
          why={calls[run.index ?? 0]?.why}
          decide={decide}
          onError={onError}
        />
      )}

      <Sheet className="p-5">
        <h3 className="font-semibold">PayPal actions the agent asked for</h3>
        {calls.length === 0 ? (
          <p className="mt-3 text-sm text-muted">The agent has not chosen any action yet.</p>
        ) : (
          <ol className="mt-4 space-y-3">
            {calls.map((planned, i) => {
              const result = results[i]
              const isWaiting = !result && waiting && i === (run.index ?? 0)
              const state = result
                ? OUTCOME[result.outcome]
                : isWaiting
                  ? { label: 'Waiting for you', tone: 'hold' as Tone }
                  : { label: 'Not reached', tone: 'neutral' as Tone }
              return (
                <li
                  key={`${planned.tool}-${i}`}
                  className="grid grid-cols-[1.5rem_1fr_auto] items-start gap-3 rounded-xl border border-line p-3"
                >
                  <StepIcon tone={state.tone} done={Boolean(result)} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{toolLabel(planned.tool)}</p>
                    <p className="text-xs text-muted">
                      {planned.tool}, {RISK_LABEL[risk[planned.tool] ?? ''] ?? 'unclassified'}
                    </p>
                    {result?.reasons.map((reason) => (
                      <p key={reason} className="mt-1 text-sm text-stop">
                        {reason}
                      </p>
                    ))}
                  </div>
                  <Pill tone={state.tone}>{state.label}</Pill>
                </li>
              )
            })}
          </ol>
        )}
      </Sheet>

      <details className="rounded-2xl border border-line bg-sheet">
        <summary className="cursor-pointer px-5 py-4 font-semibold text-brand-deep">
          Step by step log
        </summary>
        <ol className="space-y-4 border-t border-line p-5">
          {events.map((e) => {
            const d = describeEvent(e)
            return (
              <li
                key={e.seq}
                className={`grid grid-cols-[1.25rem_1fr] gap-3 ${isFresh(e.ts) ? 'enter' : ''}`}
              >
                <StepIcon tone={d.tone} done />
                <div>
                  <p className="text-sm font-medium">{d.title}</p>
                  {d.detail && <p className="text-sm text-muted">{d.detail}</p>}
                  <p className="text-xs text-muted">
                    {clock(e.ts)}, entry {e.seq}, {short(e.hash)}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>
      </details>
    </div>
  )
}

const ICON_TONE: Record<Tone, string> = {
  neutral: 'text-muted',
  ok: 'text-mint',
  hold: 'text-hold',
  stop: 'text-stop',
}

function StepIcon({ tone, done }: { tone: Tone; done: boolean }) {
  const Icon = !done ? (tone === 'hold' ? Hand : CircleDashed) : { neutral: CircleDashed, ok: Check, hold: Hand, stop: X }[tone]
  return <Icon className={`mt-0.5 size-4 ${ICON_TONE[tone]}`} aria-hidden />
}

/** The frozen tool call, shown with what PayPal itself says about it. */
function ActionApproval({
  run,
  call,
  why,
  decide,
  onError,
}: {
  run: Run
  call: ToolCall
  why?: string
  decide: boolean
  onError: (message: string) => void
}) {
  const [fresh] = useState(() => isFresh(run.created_at, 8000))
  const { facts, routing } = call
  const detail = Object.entries(facts.detail)
  const approved = (run.approvals ?? []).filter((a) => a.approved).map((a) => a.approver)
  // Whose turn it is: the group of the first step of the route nobody has filled yet.
  const turn = (routing?.route ?? []).flatMap((s) => Array(s.approvals).fill(s.group))[approved.length]
  const [members, setMembers] = useState<string[] | undefined>()
  const [demo, setDemo] = useState(false)

  useEffect(() => {
    if (!turn) return
    let current = true
    Promise.all([api.routing(), api.me()]).then(
      ([doc, me]) => {
        if (!current) return
        setMembers(doc.groups.find((g) => g.name === turn)?.members ?? [])
        setDemo(!me.sign_in_required)
      },
      () => {},
    )
    return () => {
      current = false
    }
  }, [turn])
  // With sign-in off nobody is identified, so you say in whose name you answer.
  const approvers = turn && demo ? members?.filter((m) => !approved.includes(m)) : undefined

  return (
    <section
      aria-label="PayPal action waiting for approval"
      className={`overflow-hidden rounded-2xl border bg-sheet ${decide ? 'border-gold-deep shadow-[0_16px_40px_-20px_rgb(0_48_135/0.35)]' : 'border-line'} ${fresh ? 'enter-slip' : ''}`}
    >
      {decide && (
      <div className="flex flex-wrap items-end justify-between gap-4 bg-hold-soft px-5 py-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-hold">
            <span className="hold-dot" aria-hidden />
            The agent is frozen on this action
          </p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-balance">
            {toolLabel(call.tool)}
          </p>
          {facts.amount !== null && (
            <p className="mt-1 text-4xl font-extrabold tracking-tight">
              {money(facts.amount, facts.currency ?? 'USD')}
            </p>
          )}
        </div>
        {/* A new step of the route is a new decision: start the control afresh. */}
        {decide && (
          <Decide key={approved.length} runId={run.id} approvers={approvers} onError={onError} />
        )}
      </div>
      )}

      <div className="space-y-4 px-5 py-4 text-sm">
        {routing && (
          <RoutePanel routing={routing} approved={approved} currency={facts.currency ?? 'USD'} />
        )}
        <Dossier runId={run.id} currency={facts.currency ?? 'USD'} />
        <div>
          <p className="font-semibold">Why it needs you</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {(routing?.reasons ?? call.decision.reasons).map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>

        <div>
          <p className="flex items-center gap-1.5 font-semibold">
            {facts.verified ? (
              <>
                <BadgeCheck className="size-4 text-mint" aria-hidden /> What PayPal says about it
              </>
            ) : (
              <>
                <ShieldQuestion className="size-4 text-hold" aria-hidden /> Not confirmed with PayPal
              </>
            )}
          </p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
            <dt className="text-muted">Risk</dt>
            <dd>{RISK_LABEL[call.risk] ?? call.risk}</dd>
            {facts.recipients.length > 0 && (
              <>
                <dt className="text-muted">Would reach</dt>
                <dd>
                  <ul className="space-y-1">
                    {facts.recipients.map((address) => {
                      const origin = ORIGIN[facts.origins?.[address] ?? 'agent']
                      return (
                        <li key={address} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="break-all">{address}</span>
                          <Pill tone={origin.tone}>{origin.label}</Pill>
                        </li>
                      )
                    })}
                  </ul>
                </dd>
              </>
            )}
            {detail.map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-muted">{key.replaceAll('_', ' ')}</dt>
                <dd className="break-all">{String(value).replaceAll('_', ' ').toLowerCase()}</dd>
              </div>
            ))}
          </dl>
        </div>

        {why && (
          <details>
            <summary className="cursor-pointer font-semibold text-muted">
              What the agent says about it (unverified)
            </summary>
            <p className="mt-2 rounded-xl border border-dashed border-line bg-paper px-3 py-2 text-muted">
              "{why}"
            </p>
            <p className="mt-1.5 text-xs text-muted">
              Written by the AI. It can repeat instructions hidden in a customer message, so decide
              from what PayPal says above.
            </p>
          </details>
        )}
      </div>
    </section>
  )
}
