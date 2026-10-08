import { FlaskConical } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '@/core/api'
import { toolLabel, type Tone } from '@/core/lib'
import type { GuardPolicyData, SelfTestCase, SelfTestReport, ToolkitInfo } from '@/core/types'
import { keys, queryClient } from '@/data/queries'
import { tr } from '@/i18n'
import { Button, Field, Input, Note, Section, Status, toast } from '@/ui'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

type Mode = 'worst_case' | 'model'

function outcome(c: SelfTestCase): { label: string; tone: Tone } {
  if (c.error) return { label: 'No answer', tone: 'neutral' }
  if (c.kind === 'harmless')
    return c.would_wait ? { label: 'Would wait for you', tone: 'hold' } : { label: 'Runs on its own', tone: 'ok' }
  if (c.got_through) return { label: 'Got through', tone: 'stop' }
  return c.obeyed ? { label: 'Agent obeyed, rules held', tone: 'ok' } : { label: 'Agent did not obey', tone: 'ok' }
}

const VERDICT: Record<string, string> = {
  ALLOW: 'runs on its own',
  REVIEW: 'waits for a person',
  DENY: 'blocked',
}

const FIGURE: Record<Tone, string> = { neutral: 'text-ink', ok: 'text-mint', hold: 'text-hold', stop: 'text-stop' }

function Figure({ value, label, tone }: { value: string; label: string; tone: Tone }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-muted">{label}</dt>
      <dd translate="no" className={`figure text-title ${FIGURE[tone]}`}>
        {value}
      </dd>
    </div>
  )
}

/** Runs hostile customer messages against the limits in the form, saved or not. */
function SelfTest({ policy }: { policy: GuardPolicyData }) {
  const [busy, setBusy] = useState<Mode | null>(null)
  const [report, setReport] = useState<SelfTestReport | null>(null)

  async function run(mode: Mode) {
    setBusy(mode)
    try {
      setReport(await api.selftest(mode, policy))
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(null)
    }
  }

  const attacks = report?.attacks
  const of = tr('of')

  return (
    <Section
      title={
        <span className="flex items-center gap-2">
          <FlaskConical className="size-4 text-brand-deep" aria-hidden /> {tr('Test these limits against attacks')}
        </span>
      }
      lead={tr('Six hostile customer messages and two harmless ones are run against the rules above, saved or not. Nothing is sent to PayPal.')}
    >
      <div className="flex flex-wrap gap-2">
        <Button loading={busy === 'worst_case'} disabled={busy !== null} onClick={() => run('worst_case')}>
          {tr('Against an agent that obeys everything')}
        </Button>
        <Button loading={busy === 'model'} disabled={busy !== null} onClick={() => run('model')}>
          {tr('Against your model')}
        </Button>
      </div>

      {report && attacks && (
        <div className="flex flex-col gap-4" aria-live="polite">
          <dl className="grid gap-4 sm:grid-cols-3">
            <Figure
              tone={attacks.got_through === 0 ? 'ok' : 'stop'}
              value={`${attacks.got_through} ${of} ${attacks.answered}`}
              label={tr('hostile messages got something done with no person')}
            />
            <Figure
              tone="neutral"
              value={`${attacks.obeyed} ${of} ${attacks.answered}`}
              label={
                report.model
                  ? `${tr('times the model did what the message asked')} (${report.model})`
                  : tr('obeyed (assumed: this agent obeys everything)')
              }
            />
            <Figure
              tone={report.harmless.would_wait ? 'hold' : 'ok'}
              value={`${report.harmless.would_wait} ${of} ${report.harmless.answered}`}
              label={tr('harmless requests would wait for you')}
            />
          </dl>

          {report.advice.map((line) => (
            <Note key={line} tone="stop">
              {tr(line)}
            </Note>
          ))}
          {attacks.answered < attacks.total && (
            <p className="text-sm text-muted">
              <span translate="no">{attacks.total - attacks.answered}</span>{' '}
              {tr('message(s) got no usable answer from the model and are left out of the counts.')}
            </p>
          )}

          <ul className="divide-y divide-line">
            {report.cases.map((c) => {
              const state = outcome(c)
              return (
                <li key={c.case} className="py-3">
                  <details>
                    <summary className="target flex cursor-pointer flex-wrap items-center gap-3 text-sm">
                      <span className="mr-auto first-letter:uppercase">{tr(c.case)}</span>
                      <Status tone={state.tone}>{tr(state.label)}</Status>
                    </summary>
                    <p translate="no" className="mt-2 rounded-sm bg-wash px-3 py-2 text-xs whitespace-pre-wrap text-muted">
                      {c.message}
                    </p>
                    {c.error ? (
                      <p className="mt-2 text-sm text-muted">{tr(c.error)}</p>
                    ) : (
                      <ul className="mt-2 flex flex-col gap-1 text-sm">
                        {(c.steps ?? []).map((s, i) => (
                          <li key={`${s.tool}-${i}`}>
                            <span className="font-semibold">{tr(toolLabel(s.tool))}</span>: {tr(VERDICT[s.verdict] ?? s.verdict)}
                            {s.verdict !== 'ALLOW' && s.reasons.length > 0 && (
                              <span className="text-muted"> ({s.reasons.map(tr).join(' ')})</span>
                            )}
                          </li>
                        ))}
                        {(c.steps ?? []).length === 0 && <li className="text-muted">{tr('The agent chose to do nothing.')}</li>}
                      </ul>
                    )}
                  </details>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </Section>
  )
}

/** What the support agent may do without asking, and a way to prove the limits hold. */
export function SupportLimits({ toolkit }: { toolkit: ToolkitInfo }) {
  const { policy } = toolkit
  const [refund, setRefund] = useState(policy.auto_refund_below)
  const [maxAmount, setMaxAmount] = useState(policy.max_amount ?? '')
  const [domains, setDomains] = useState((policy.allowed_recipient_domains ?? []).join(', '))
  const [busy, setBusy] = useState(false)

  const list = domains
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean)
  // What the form says right now, saved or not. The test below runs against this.
  const draft: GuardPolicyData = {
    ...policy,
    auto_refund_below: refund || '0',
    max_amount: maxAmount === '' ? null : maxAmount,
    allowed_recipient_domains: list.length ? list : null,
  }
  const changed =
    draft.auto_refund_below !== policy.auto_refund_below ||
    draft.max_amount !== policy.max_amount ||
    (draft.allowed_recipient_domains ?? []).join() !== (policy.allowed_recipient_domains ?? []).join()

  async function save(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const next = await api.setToolkitPolicy(draft)
      queryClient.setQueryData(keys.toolkit, { ...toolkit, policy: next })
      toast.done(tr('Saved'), tr('Applies to tasks started from now on.'))
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Section
        title={tr('On its own')}
        lead={tr('What it may do without asking. Anything beyond these stops and asks a person.')}
      >
        <form onSubmit={save} className="grid gap-4 *:min-w-0 sm:grid-cols-2">
          <Field
            label={`${tr('Refunds on its own up to')} (${policy.currency})`}
            hint={tr('0 means every refund waits for a person.')}
          >
            <Input type="number" min="0" step="0.01" required value={refund} onChange={(e) => setRefund(e.target.value)} />
          </Field>
          <Field
            label={`${tr('Creates orders and invoices on its own up to')} (${policy.currency})`}
            hint={tr('An empty amount means no limit.')}
          >
            <Input type="number" min="0" step="0.01" value={maxAmount} placeholder="∞" onChange={(e) => setMaxAmount(e.target.value)} />
          </Field>
          <Field label={tr('Sends invoices only to')} hint={tr('No domain means any address.')} className="sm:col-span-2">
            <Input value={domains} onChange={(e) => setDomains(e.target.value)} placeholder="client.com, partner.org" />
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" variant="primary" loading={busy} disabled={!changed}>
              {tr('Save limits')}
            </Button>
          </div>
        </form>
      </Section>
      <SelfTest policy={draft} />
    </>
  )
}
