import { CUSTOM_PREFIX, FIELD_LABEL, type FieldInfo } from '@/core/conditions'
import type { CaseOutcome, Compared, RuleReview, WeakerCase } from '@/core/types'
import { getLang, t, tr } from '@/i18n'
import { Note, Status } from '@/ui'
import { Had } from './Conditions'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

const fieldName = (name: string) =>
  name.startsWith(CUSTOM_PREFIX) ? `${tr('Your field')} ${name.slice(CUSTOM_PREFIX.length)}` : tr(FIELD_LABEL[name] ?? name)

/** A made-up request: only what the rules read of it. */
function Facts({ facts, catalog }: { facts: WeakerCase['facts']; catalog: FieldInfo[] }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-0.5">
      {Object.entries(facts).map(([name, value]) => (
        <span key={name}>
          <span className="text-muted">{fieldName(name)}:</span>{' '}
          <span className="font-semibold">
            <Had field={name} value={value} catalog={catalog} />
          </span>
        </span>
      ))}
    </span>
  )
}

/** What the rules make of a request, in a few words. */
function outcome(result: CaseOutcome): string {
  if (result.rule === null) return t('review.out.limits')
  if (result.verdict === 'DENY') return t('review.out.deny')
  if (result.verdict === 'ALLOW') return t('review.out.allow')
  if (!result.route.length) return t('review.out.anyone')
  return result.route.map((step) => t('review.out.people', { count: step.approvals, group: step.group })).join(', ')
}

/** The requests a change would hold less than today, each with what it had and what it would get. */
export function WeakerList({ found, catalog }: { found: Compared; catalog: FieldInfo[] }) {
  const hidden = found.count - found.weaker.length
  return (
    <ul className="mt-2 flex flex-col gap-2">
      {found.weaker.map((row, i) => (
        <li key={i} className="rounded-sm border border-line bg-sheet px-3 py-2">
          <Facts facts={row.facts} catalog={catalog} />
          <p className="mt-1">
            <span className="text-muted">{t('review.weaker.before')}</span> {outcome(row.before)}
            {row.before.rule && <span className="text-muted"> ({tr(row.before.rule)})</span>}
          </p>
          <p>
            <span className="text-muted">{t('review.weaker.after')}</span>{' '}
            <span className="font-semibold">{outcome(row.after)}</span>
            {row.after.rule && <span className="text-muted"> ({tr(row.after.rule)})</span>}
          </p>
        </li>
      ))}
      {hidden > 0 && <li className="text-muted">{t('audit.more', { count: hidden })}</li>}
    </ul>
  )
}

/**
 * What the server worked out about a rule: the rule in a sentence, its edges tried, what it
 * would have done to the history, the rules that hide it and what it would loosen where it
 * sits. None of it is written by a model, and nothing here is counted by this page.
 */
export function ReviewBody({ review, catalog }: { review: RuleReview; catalog: FieldInfo[] }) {
  const tried = review.backtest
  const lang = getLang()
  return (
    <div className="flex flex-col gap-5 text-sm">
      <div>
        <p className="font-semibold">{t('review.sentence')}</p>
        <blockquote className="mt-1 max-w-prose border-l-2 border-brand-deep pl-3 text-base font-semibold text-balance">
          {review.sentence[lang] ?? review.sentence.en}
        </blockquote>
      </div>

      <div>
        <p className="font-semibold">{t('review.examples')}</p>
        <p className="max-w-prose text-muted">{t('review.examples.lead')}</p>
        {review.examples.length === 0 ? (
          <p className="mt-2 text-muted">{t('review.examples.none')}</p>
        ) : (
          <ul className="mt-2 flex flex-col divide-y divide-line rounded-sm border border-line">
            {review.examples.map((row, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2">
                <span className="min-w-0 flex-1">
                  <Facts facts={row.facts} catalog={catalog} />
                </span>
                {!row.matches ? (
                  <Status tone="neutral">{t('review.ex.not')}</Status>
                ) : row.mine ? (
                  <Status tone="hold">{outcome(row)}</Status>
                ) : (
                  <Status tone="stop">{t('review.ex.hidden', { rule: tr(row.decided_by ?? '') })}</Status>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {review.hidden_by.length > 0 && (
        <Note tone="hold" title={t('review.hidden.title')}>
          {t('review.hidden', { rules: review.hidden_by.map((name) => tr(name)).join(', ') })}
        </Note>
      )}

      <div>
        <p className="font-semibold">{t('review.history')}</p>
        {tried === null ? (
          <p className="max-w-prose text-muted">{t('review.history.legacy')}</p>
        ) : tried.of === 0 ? (
          <p className="max-w-prose text-muted">{t('review.history.none')}</p>
        ) : (
          <ul className="mt-1 flex max-w-prose flex-col gap-1">
            <li>{t('audit.backtest', { matched: tried.matched, of: tried.of })}</li>
            <li className="font-semibold">
              {tried.days < 7
                ? t('audit.backtest.short', { alone: tried.alone })
                : t('audit.backtest.cost', { alone: tried.alone, week: tried.more_a_week })}
            </li>
            <li className="text-muted">
              {t('audit.backtest.people', { approved: tried.approved, rejected: tried.rejected })}
            </li>
          </ul>
        )}
      </div>

      {review.count > 0 ? (
        <Note tone="stop" title={t('review.weaker.title', { count: review.count, tried: review.tried })}>
          {t('review.weaker.lead', { position: review.position, of: review.of })}
          <WeakerList found={review} catalog={catalog} />
        </Note>
      ) : (
        <p className="max-w-prose text-muted">
          {review.position === review.of
            ? t('review.weaker.last', { tried: review.tried })
            : t('review.weaker.none', { tried: review.tried, position: review.position, of: review.of })}
        </p>
      )}
    </div>
  )
}
