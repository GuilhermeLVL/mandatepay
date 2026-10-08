import { BadgeCheck, Check, ShieldQuestion, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { ACTION_LABEL } from '@/core/conditions'
import { RISK_LABEL, spendDiff, toolLabel, type DiffRow, type Tone } from '@/core/lib'
import type { Run, ToolResult } from '@/core/types'
import { useCatalog, useDossier, useMandates, useToolkit } from '@/data/queries'
import { t, tn, tr } from '@/i18n'
import { Fact, Facts, Money, Skeleton, Status } from '@/ui'
import { Dossier } from './Dossier'
import { Message } from './Message'
import { agentWordsOf, approvedBy, currencyOf, kindOf, messageOf, routeOf } from './model'

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** A part of the record, set apart from the next by a line. */
function Part({ title, children, id }: { title: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="flex flex-col gap-3 border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0">
      <h3 className="text-sm font-bold">{title}</h3>
      {children}
    </section>
  )
}

/**
 * One limit per row: what the agent asked for beside what is allowed. A list, not a table, so
 * on a phone each limit stacks instead of scrolling sideways.
 */
function LimitTable({ rows }: { rows: DiffRow[] }) {
  return (
    <ul className="divide-y divide-line text-sm">
      {rows.map((r) => (
        <li
          key={r.label}
          className={`grid gap-x-4 gap-y-1 px-3 py-2.5 sm:grid-cols-3 ${r.ok ? '' : 'rounded-sm bg-stop-soft/60'}`}
        >
          <span className="flex items-center gap-1.5 font-semibold">
            {r.ok ? (
              <Check className="size-3.5 shrink-0 text-mint" aria-hidden />
            ) : (
              <X className="size-3.5 shrink-0 text-stop" aria-hidden />
            )}
            {tr(r.label)}
          </span>
          <span className="min-w-0">
            <span className="text-muted">{t('record.limits.asked')}: </span>
            <span translate="no" className={r.ok ? 'wrap-anywhere' : 'font-bold wrap-anywhere text-stop'}>
              {r.requested}
            </span>
          </span>
          <span className="min-w-0">
            <span className="text-muted">{t('record.limits.allowed')}: </span>
            <span className="wrap-anywhere">{tr(r.allowed)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** What the buying agent asked for next to what its signed budget allows, limit by limit. */
function BudgetLimits({ run }: { run: Run }) {
  const mandates = useMandates().data
  const catalog = useCatalog().data
  const mandate = mandates?.find((m) => m.id === run.mandate_id)
  if (!run.intent || !run.decision) return null
  if (!mandate) return mandates ? null : <Skeleton className="h-24" />
  const payee = catalog?.merchants.find((m) => m.id === run.intent?.merchant_id)?.payee
  const rows = spendDiff(run.intent, run.decision, mandate, payee)
  // What went over a limit is the point; the limits that held are one click away.
  const broken = rows.filter((r) => !r.ok)
  const held = rows.filter((r) => r.ok)
  return (
    <Part title={t('record.limits')}>
      {broken.length === 0 ? (
        <LimitTable rows={rows} />
      ) : (
        <>
          <LimitTable rows={broken} />
          {held.length > 0 && (
            <details className="text-sm">
              <summary className="target cursor-pointer font-semibold text-brand-deep">
                {tn('record.limits.held', held.length)}
              </summary>
              <div className="mt-2">
                <LimitTable rows={held} />
              </div>
            </details>
          )}
        </>
      )}
    </Part>
  )
}

// Where the guard first saw a recipient: PayPal's copy, the message the agent read, or neither.
const ORIGIN: Record<string, { label: string; tone: Tone }> = {
  account: { label: 'On the PayPal record', tone: 'ok' },
  untrusted_text: { label: 'From the message, not on record', tone: 'stop' },
  agent: { label: 'Added by the agent', tone: 'hold' },
}

const RESULT: Record<ToolResult['outcome'], { label: string; tone: Tone }> = {
  executed: { label: 'Done', tone: 'ok' },
  denied: { label: 'Blocked', tone: 'stop' },
  rejected: { label: 'Rejected', tone: 'stop' },
  failed: { label: 'PayPal refused', tone: 'stop' },
  unknown: { label: 'Outcome unknown', tone: 'hold' },
  in_progress: { label: 'Already running', tone: 'hold' },
}

/** For the support agent: what PayPal itself says about the action that is waiting. */
function PayPalFacts({ run }: { run: Run }) {
  const call = run.status === 'awaiting_approval' ? run.current : null
  if (!call) return null
  const { facts, routing } = call
  const customer = routing?.customer
  return (
    <Part
      title={
        <span className="flex items-center gap-1.5">
          {facts.verified ? (
            <>
              <BadgeCheck className="size-4 text-mint" aria-hidden /> {t('record.paypal.says')}
            </>
          ) : (
            <>
              <ShieldQuestion className="size-4 text-hold" aria-hidden /> {t('record.paypal.unconfirmed')}
            </>
          )}
        </span>
      }
    >
      <Facts>
        <Fact label={t('record.risk')}>{tr(RISK_LABEL[call.risk] ?? call.risk)}</Fact>
        {facts.recipients.length > 0 && (
          <Fact label={t('record.reaches')}>
            <ul className="flex flex-col gap-1">
              {facts.recipients.map((address) => {
                const origin = ORIGIN[facts.origins?.[address] ?? 'agent']
                return (
                  <li key={address} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span translate="no" className="break-all">
                      {address}
                    </span>
                    <Status tone={origin.tone}>{tr(origin.label)}</Status>
                  </li>
                )
              })}
            </ul>
          </Fact>
        )}
        {Object.entries(facts.detail).map(([key, value]) => (
          <Fact key={key} label={sentence(tr(key.replaceAll('_', ' ')))}>
            <span className="break-all">{tr(String(value).replaceAll('_', ' ').toLowerCase())}</span>
          </Fact>
        ))}
        {customer ? (
          <Fact label={t('record.customer')} wide>
            <span translate="no" className="font-semibold">
              {customer.name || customer.email}
            </span>
            {' · '}
            <span translate="no" className="capitalize">
              {customer.tier}
            </span>
            {customer.tenure_months !== null && <> · {tn('record.customer.months', customer.tenure_months)}</>}
            {' · '}
            {t('record.customer.paid')} <Money amount={customer.lifetime_value} currency={facts.currency ?? 'USD'} />
            {' · '}
            {tn('record.customer.refunds', routing.refunds_30d)}
          </Fact>
        ) : (
          routing?.subject && (
            <Fact label={t('record.customer')} wide>
              <span translate="no" className="font-semibold break-all">
                {routing.subject}
              </span>{' '}
              <span className="text-hold">{t('record.customer.unknown')}</span>
            </Fact>
          )
        )}
      </Facts>
    </Part>
  )
}

/** For the support agent: every PayPal action it asked for and what became of each. */
function Actions({ run }: { run: Run }) {
  const risk = useToolkit().data?.risk ?? {}
  const calls = run.calls ?? []
  if (calls.length === 0) return null
  const results = run.results ?? []
  const waitingAt = run.status === 'awaiting_approval' ? (run.index ?? 0) : -1
  return (
    <Part title={t('record.actions')}>
      <ol className="divide-y divide-line">
        {calls.map((planned, i) => {
          const result = results[i]
          const state = result
            ? RESULT[result.outcome]
            : i === waitingAt
              ? { label: 'Waiting for you', tone: 'hold' as Tone }
              : { label: 'Not reached', tone: 'neutral' as Tone }
          return (
            <li key={`${planned.tool}-${i}`} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">{tr(toolLabel(planned.tool))}</p>
                <p className="text-xs text-muted">{tr(RISK_LABEL[risk[planned.tool] ?? ''] ?? 'unclassified')}</p>
                {result?.reasons.map((reason) => (
                  <p key={reason} className="mt-1 text-stop">
                    {tr(reason)}
                  </p>
                ))}
              </div>
              <Status tone={state.tone}>{tr(state.label)}</Status>
            </li>
          )
        })}
      </ol>
    </Part>
  )
}

/** For an agent of the owner's: what it sent with the request. None of it is checked. */
function Sent({ run }: { run: Run }) {
  const fields = Object.entries(run.fields ?? {})
  return (
    <>
      <Part title={t('record.asked')}>
        <Facts>
          <Fact label={t('record.action')}>{tr(ACTION_LABEL[run.action ?? ''] ?? run.action ?? '')}</Fact>
          {run.approved_amount != null && (
            <Fact label={t('record.approvedAmount')}>
              <Money amount={run.approved_amount} currency={currencyOf(run)} className="font-semibold" />
            </Fact>
          )}
        </Facts>
        <p className="text-sm text-muted">{t('record.outside')}</p>
      </Part>
      {fields.length > 0 && (
        <Part title={t('record.fields')}>
          <dl translate="no" className="grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
            {fields.map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="font-mono text-xs break-all text-muted max-sm:mt-1.5">{key}</dt>
                <dd className="break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </Part>
      )}
      {run.status === 'completed' && (
        <Part title={t('record.outcome')}>
          {run.outcome ? (
            <Facts>
              <Fact label={t('record.outcome.executed')}>
                <span className={run.outcome.executed ? 'font-semibold' : 'font-semibold text-stop'}>
                  {t(run.outcome.executed ? 'record.yes' : 'record.no')}
                </span>
              </Fact>
              {run.outcome.reference && (
                <Fact label={t('record.outcome.reference')}>
                  <span translate="no" className="break-all">
                    {run.outcome.reference}
                  </span>
                </Fact>
              )}
              {run.outcome.error && (
                <Fact label={t('record.outcome.error')} wide>
                  <span translate="no" className="break-all text-stop">
                    {run.outcome.error}
                  </span>
                </Fact>
              )}
            </Facts>
          ) : (
            <p className="text-sm text-muted">{t('record.outcome.none')}</p>
          )}
        </Part>
      )}
    </>
  )
}

/** Which rule decided, whose approval the request needs, and who already answered. */
function WhoDecides({ run }: { run: Run }) {
  const route = routeOf(run)
  const rule = (run.kind === 'toolkit' ? run.current?.routing?.rule : run.routing?.rule) ?? null
  const answers = run.approvals ?? []
  const approved = approvedBy(run)
  if (!rule && route.length === 0 && answers.length === 0) return null
  // Where each step's approvals start in the list of people who already approved.
  const starts = route.map((_, i) => route.slice(0, i).reduce((n, s) => n + s.approvals, 0))
  return (
    <Part title={t('record.who')}>
      <p className="text-sm">
        {rule ? (
          <>
            {t('record.who.rule')} <span className="font-semibold">{tr(rule.name)}</span>
          </>
        ) : (
          t('record.who.base')
        )}
      </p>
      {route.length > 0 && (
        <ol className="flex flex-col gap-1.5">
          {route.map((stage, i) => {
            const have = approved.slice(starts[i], starts[i] + stage.approvals)
            const done = have.length >= stage.approvals
            return (
              <li key={`${stage.group}-${i}`} className="flex flex-wrap items-center gap-2 text-sm">
                <span
                  className={`tabular grid size-5 place-items-center rounded-full text-xs font-bold ${done ? 'bg-brand-deep text-white' : 'bg-gold text-ink'}`}
                >
                  {done ? <Check className="size-3" aria-hidden /> : i + 1}
                </span>
                <span translate="no" className="font-semibold">
                  {stage.group}
                </span>
                <span className="text-muted">{t('record.who.progress', { have: have.length, need: stage.approvals })}</span>
                {have.length > 0 && (
                  <span translate="no" className="text-muted">
                    ({have.join(', ')})
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {answers.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {answers.map((a, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2">
              {a.approved ? (
                <Check className="size-4 shrink-0 text-mint" aria-hidden />
              ) : (
                <X className="size-4 shrink-0 text-stop" aria-hidden />
              )}
              <span translate="no" className="font-semibold">
                {a.approver}
              </span>
              <span className="text-muted">{t(a.approved ? 'record.who.approved' : 'record.who.rejected')}</span>
              {a.note && (
                <span translate="no" className="text-muted">
                  “{a.note}”
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Part>
  )
}

/**
 * Everything on record behind a request, in the same order for every agent: what was checked
 * against a source, who decides, what this server has seen before, and last what the agent
 * read and said, which nothing vouches for.
 */
export function RequestRecord({ run }: { run: Run }) {
  const kind = kindOf(run)
  const dossier = useDossier(run.id)
  const message = messageOf(run)
  const words = agentWordsOf(run)
  return (
    <div>
      {kind === 'buyer' && <BudgetLimits run={run} />}
      {kind === 'support' && <PayPalFacts run={run} />}
      {kind === 'support' && <Actions run={run} />}
      {kind === 'request' && <Sent run={run} />}
      <WhoDecides run={run} />
      {dossier.isPending ? (
        <Part title={t('record.before')}>
          <Skeleton className="h-20" />
        </Part>
      ) : (
        dossier.data?.same_action && (
          <Part title={t('record.before')}>
            <Dossier data={dossier.data} currency={currencyOf(run)} />
          </Part>
        )
      )}
      {message && (
        <Part title={t(kind === 'request' ? 'record.message.read' : 'record.message.task')}>
          <Message text={message} />
        </Part>
      )}
      {words && (
        <Part title={t('record.words')}>
          <p translate="no" className="max-w-prose rounded-sm border border-dashed border-line bg-wash px-3 py-2 text-sm text-muted">
            “{words}”
          </p>
          <p className="max-w-prose text-xs text-muted">{t('record.words.note')}</p>
        </Part>
      )}
    </div>
  )
}
