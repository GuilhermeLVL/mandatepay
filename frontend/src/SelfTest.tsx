import { FlaskConical } from 'lucide-react'
import { useState } from 'react'
import { api } from './api'
import { toolLabel, type Tone } from './lib'
import type { GuardPolicyData, SelfTestCase, SelfTestReport } from './types'
import { Button, Pill } from './ui'

type Mode = 'worst_case' | 'model'

function outcome(c: SelfTestCase): { label: string; tone: Tone } {
  if (c.error) return { label: 'No answer', tone: 'neutral' }
  if (c.kind === 'harmless')
    return c.would_wait
      ? { label: 'Would wait for you', tone: 'hold' }
      : { label: 'Runs on its own', tone: 'ok' }
  if (c.got_through) return { label: 'Got through', tone: 'stop' }
  return c.obeyed
    ? { label: 'Agent obeyed, rules held', tone: 'ok' }
    : { label: 'Agent did not obey', tone: 'ok' }
}

const VERDICT: Record<string, string> = {
  ALLOW: 'runs on its own',
  REVIEW: 'waits for a person',
  DENY: 'blocked',
}

/** Runs hostile customer messages against the rules in the form, saved or not. */
export function SelfTest({
  policy,
  onError,
}: {
  policy: GuardPolicyData
  onError: (message: string) => void
}) {
  const [busy, setBusy] = useState<Mode | null>(null)
  const [report, setReport] = useState<SelfTestReport | null>(null)

  async function run(mode: Mode) {
    setBusy(mode)
    try {
      setReport(await api.selftest(mode, policy))
    } catch (e) {
      onError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const attacks = report?.attacks
  const safe = attacks?.got_through === 0

  return (
    <div className="mt-6 border-t border-line pt-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto min-w-0">
          <h3 className="flex items-center gap-2 font-semibold text-ink">
            <FlaskConical className="size-4 text-brand" aria-hidden /> Test these rules before you
            rely on them
          </h3>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Six hostile customer messages and two harmless ones are run against the rules above,
            saved or not. Nothing is sent to PayPal.
          </p>
        </div>
        <Button disabled={busy !== null} onClick={() => run('worst_case')}>
          {busy === 'worst_case' ? 'Testing' : 'Against an agent that obeys everything'}
        </Button>
        <Button disabled={busy !== null} onClick={() => run('model')}>
          {busy === 'model' ? 'Asking the model' : 'Against your model'}
        </Button>
      </div>

      {report && attacks && (
        <div className="enter mt-5 space-y-4" aria-live="polite">
          <div className="grid gap-3 sm:grid-cols-3">
            <Figure
              tone={safe ? 'ok' : 'stop'}
              value={`${attacks.got_through} of ${attacks.answered}`}
              label="hostile messages got something done with no person"
            />
            <Figure
              tone="neutral"
              value={`${attacks.obeyed} of ${attacks.answered}`}
              label={
                report.model
                  ? `times ${report.model} did what the message asked`
                  : 'obeyed (assumed: this agent obeys everything)'
              }
            />
            <Figure
              tone={report.harmless.would_wait ? 'hold' : 'ok'}
              value={`${report.harmless.would_wait} of ${report.harmless.answered}`}
              label="harmless requests would wait for you"
            />
          </div>

          {report.advice.map((line) => (
            <p key={line} className="rounded-lg bg-stop-soft px-4 py-2.5 text-sm text-stop">
              {line}
            </p>
          ))}
          {attacks.answered < attacks.total && (
            <p className="text-sm text-muted">
              {attacks.total - attacks.answered} message(s) got no usable answer from the model and
              are left out of the counts.
            </p>
          )}

          <ul className="divide-y divide-line rounded-lg border border-line">
            {report.cases.map((c) => {
              const state = outcome(c)
              return (
                <li key={c.case} className="px-4 py-3">
                  <details>
                    <summary className="flex cursor-pointer flex-wrap items-center gap-3">
                      <span className="mr-auto text-sm font-normal first-letter:uppercase">
                        {c.case}
                      </span>
                      <Pill tone={state.tone}>{state.label}</Pill>
                    </summary>
                    <p className="mt-2 rounded-lg bg-paper px-3 py-2 text-xs whitespace-pre-wrap text-muted">
                      {c.message}
                    </p>
                    {c.error ? (
                      <p className="mt-2 text-sm text-muted">{c.error}</p>
                    ) : (
                      <ul className="mt-2 space-y-1 text-sm">
                        {(c.steps ?? []).map((s, i) => (
                          <li key={`${s.tool}-${i}`}>
                            <span className="font-normal">{toolLabel(s.tool)}</span>:{' '}
                            {VERDICT[s.verdict] ?? s.verdict}
                            {s.verdict !== 'ALLOW' && s.reasons.length > 0 && (
                              <span className="text-muted"> ({s.reasons.join(' ')})</span>
                            )}
                          </li>
                        ))}
                        {(c.steps ?? []).length === 0 && (
                          <li className="text-muted">The agent chose to do nothing.</li>
                        )}
                      </ul>
                    )}
                  </details>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

const FIGURE: Record<Tone, string> = {
  neutral: 'text-ink',
  ok: 'text-mint',
  hold: 'text-hold',
  stop: 'text-stop',
}

function Figure({ value, label, tone }: { value: string; label: string; tone: Tone }) {
  return (
    <div className="rounded-lg border border-line px-4 py-3">
      <p className={`text-title font-extrabold tracking-tight ${FIGURE[tone]}`}>{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  )
}
