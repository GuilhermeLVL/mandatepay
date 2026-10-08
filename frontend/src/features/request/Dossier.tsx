import { Info, TriangleAlert } from 'lucide-react'
import { toolLabel, type Tone } from '@/core/lib'
import type { DossierData } from '@/core/types'
import { t, tr } from '@/i18n'
import { link } from '@/shell/route'
import { Fact, Facts, Money, Status, Time } from '@/ui'
import { SIGNALS } from './model'

const OUTCOME: Record<string, { label: string; tone: Tone }> = {
  approved: { label: 'Approved', tone: 'ok' },
  allowed: { label: 'Went through alone', tone: 'ok' },
  rejected: { label: 'Rejected', tone: 'stop' },
  blocked: { label: 'Blocked', tone: 'stop' },
}

/** The signs the server found in the request and its message, warnings first. */
export function Signals({ ids }: { ids: string[] }) {
  const known = ids.filter((id) => id in SIGNALS).sort((a, b) => Number(SIGNALS[b].warn) - Number(SIGNALS[a].warn))
  if (known.length === 0) return null
  return (
    <ul className="flex flex-col gap-1.5 text-sm">
      {known.map((id) => {
        const signal = SIGNALS[id]
        const Icon = signal.warn ? TriangleAlert : Info
        return (
          <li key={id} className="flex items-start gap-2">
            <Icon className={`mt-0.5 size-4 shrink-0 ${signal.warn ? 'text-hold' : 'text-muted'}`} aria-hidden />
            <span className={signal.warn ? '' : 'text-muted'}>{tr(signal.text)}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** What this server's own history says about the request: the action, the party, what came before. */
export function Dossier({ data, currency }: { data: DossierData; currency: string }) {
  const { same_action: action, same_subject: subject } = data
  const subjectLabel = data.subject
    ? t(
        data.subject.kind === 'customer'
          ? 'dossier.customer'
          : data.subject.kind === 'merchant'
            ? 'dossier.merchant'
            : 'dossier.recipient',
      )
    : null
  return (
    <div className="flex flex-col gap-4">
      <Signals ids={data.signals} />
      <Facts>
        <Fact label={t('dossier.action')}>
          {action.asked === 0 ? (
            t('dossier.never')
          ) : (
            <>
              {t('dossier.action.counts', { approved: action.approved, rejected: action.rejected })}
              {action.largest_approved && (
                <>
                  {' · '}
                  {t('dossier.largest')} <Money amount={action.largest_approved} currency={currency} />
                </>
              )}
            </>
          )}
        </Fact>
        {data.subject && (
          <Fact label={subjectLabel}>
            <span translate="no" className="font-semibold break-all">
              {data.subject.id}
            </span>
            <br />
            {subject.requests === 0
              ? t('dossier.subject.none')
              : t('dossier.subject.counts', {
                  requests: subject.requests,
                  approved: subject.approved,
                  refused: subject.rejected + subject.blocked,
                })}
          </Fact>
        )}
      </Facts>
      {data.related.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted">{t('dossier.related')}</p>
          <ul className="mt-1 divide-y divide-line">
            {data.related.map((r) => {
              const outcome = OUTCOME[r.outcome] ?? OUTCOME.blocked
              return (
                <li key={r.run_id}>
                  <a
                    {...link('history', r.run_id)}
                    className="-mx-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-sm px-2 py-2 text-sm hover:bg-wash"
                  >
                    <Time iso={r.at} className="text-muted" />
                    <span className="min-w-24 flex-1">{r.action === 'pay' ? t('dossier.payment') : tr(toolLabel(r.action))}</span>
                    {r.amount && <Money amount={r.amount} currency={currency} className="font-semibold" />}
                    <Status tone={outcome.tone}>{tr(outcome.label)}</Status>
                    {r.note && (
                      <span translate="no" className="w-full text-xs text-muted">
                        “{r.note}”
                      </span>
                    )}
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted">{t('dossier.note')}</p>
    </div>
  )
}
