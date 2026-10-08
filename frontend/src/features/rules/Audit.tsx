import { SearchCheck } from 'lucide-react'
import { toRows, type FieldInfo } from '@/core/conditions'
import { money } from '@/core/lib'
import type { Finding, FindingsReport, RoutingRule } from '@/core/types'
import { useFindings } from '@/data/queries'
import { t, type Key } from '@/i18n'
import { link } from '@/shell/route'
import { Async, Button, Card, EmptyState, Mono, Note, Section, Status, TextLink } from '@/ui'
import { ConditionTags } from './Conditions'

/** What the server counted, as a sentence. The numbers are its own; none is worked out here. */
function sentence(finding: Finding): string {
  const kind = finding.id.split(':')[0]
  const limit = finding.limit ? money(finding.limit) : ''
  return t(`audit.f.${kind}` as Key, {
    count: finding.count,
    of: finding.of ?? 0,
    over: finding.over ?? 0,
    recipients: finding.recipients ?? 0,
    hours: finding.hours ?? 0,
    line: (finding.line ?? 0) + 1,
    seconds: finding.seconds ?? 0,
    person: finding.person ?? '',
    usual: finding.usual ? money(finding.usual) : '',
    limit,
  })
}

/**
 * A rule as the server proposed it, made into one the page can save: on, only observing, and
 * named in the language of whoever adds it.
 */
const watching = (finding: Finding): RoutingRule => ({
  name: t(`audit.name.${finding.id.split(':')[0]}` as Key, {
    limit: finding.limit ? money(finding.limit) : '',
    line: (finding.line ?? 0) + 1,
  }),
  then: finding.rule!.then,
  match: finding.rule!.match,
  enabled: true,
  observe: true,
  route: [],
  when: {},
})

function Method({ id }: { id: string }) {
  const part = (name: string) => t(`audit.t.${id}.${name}` as Key)
  return (
    <dl className="grid max-w-prose gap-x-4 gap-y-2 text-sm sm:grid-cols-[11rem_1fr]">
      {(['how', 'source', 'needs', 'not_for'] as const).map((name) => (
        <div key={name} className="contents">
          <dt className="font-semibold">{t(name === 'how' ? 'audit.method' : (`audit.${name}` as Key))}</dt>
          <dd className="text-muted">{part(name)}</dd>
        </div>
      ))}
    </dl>
  )
}

function FindingCard({
  finding,
  catalog,
  blocked,
  saving,
  onAdd,
}: {
  finding: Finding
  catalog: FieldInfo[]
  blocked: boolean
  saving: boolean
  onAdd: (rule: RoutingRule) => void
}) {
  const kind = finding.id.split(':')[0]
  const tried = finding.backtest
  const hidden = finding.count - finding.runs.length
  return (
    <Card className="flex flex-col gap-4 px-5 py-5 sm:px-8">
      <div>
        <p className="text-xs font-semibold text-muted">{t(`audit.t.${finding.test}.name` as Key)}</p>
        <h3 className="mt-1 max-w-prose text-lg font-bold text-balance">{sentence(finding)}</h3>
      </div>

      <div className="text-sm">
        <p className="font-semibold">{t('audit.requests')}</p>
        <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          {finding.runs.map((run) => (
            <li key={run}>
              <TextLink {...link('history', run)}>
                <Mono>{run.replace('run_', '')}</Mono>
              </TextLink>
            </li>
          ))}
          {hidden > 0 && <li className="text-muted">{t('audit.more', { count: hidden })}</li>}
        </ul>
      </div>

      {finding.rule && tried ? (
        <div className="flex flex-col gap-3 border-t border-line pt-4 text-sm">
          <p className="font-semibold">{t('audit.rule')}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <ConditionTags rows={toRows(watching(finding)).rows} catalog={catalog} />
          </div>
          <p className="text-muted">{t('audit.rule.then')}</p>
          <ul className="flex max-w-prose flex-col gap-1.5">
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
          {finding.already ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Status tone="ok">{t('audit.already')}</Status>
              <TextLink {...link('rules')}>{t('audit.see_rules')}</TextLink>
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="secondary" disabled={blocked} loading={saving} onClick={() => onAdd(watching(finding))}>
                {t('audit.add')}
              </Button>
              {blocked && <span className="text-xs text-hold">{t('audit.unsaved')}</span>}
            </div>
          )}
        </div>
      ) : (
        <Note tone="hold">{t(`audit.no_rule.${kind}` as Key)}</Note>
      )}

      <details className="text-sm">
        <summary className="target cursor-pointer font-semibold text-brand-deep">{t('audit.method')}</summary>
        <div className="mt-3">
          <Method id={finding.test} />
        </div>
      </details>
    </Card>
  )
}

/**
 * What the audit's tests found in the history. Each finding says what was counted and from
 * which requests, and may propose a rule, shown with what it would have done to that history.
 * Adding one saves it only observing.
 */
export function Audit({
  catalog,
  blocked,
  saving,
  onAdd,
}: {
  catalog: FieldInfo[]
  // The page holds other changes that were not saved: adding a rule would save those too.
  blocked: boolean
  saving: boolean
  onAdd: (rule: RoutingRule) => void
}) {
  const findings = useFindings()
  return (
    <Async query={findings} isEmpty={() => false}>
      {(report: FindingsReport) => (
        <div className="flex flex-col gap-4">
          <div className="max-w-prose">
            <h2 className="text-lg font-bold">{t('audit.title')}</h2>
            <p className="mt-1 text-sm text-muted">{t('audit.lead')}</p>
            <p className="mt-1 text-xs text-muted">{t('audit.history', report.history)}</p>
          </div>
          {report.findings.length === 0 ? (
            <Card className="px-5 py-6 sm:px-8">
              <EmptyState icon={<SearchCheck className="size-6" aria-hidden />} title={t('audit.none.title')}>
                {t('audit.none.text')}
              </EmptyState>
            </Card>
          ) : (
            report.findings.map((finding) => (
              <FindingCard
                key={finding.id}
                finding={finding}
                catalog={catalog}
                blocked={blocked}
                saving={saving}
                onAdd={onAdd}
              />
            ))
          )}
          <Card className="px-5 py-6 sm:px-8">
            <Section title={t('audit.tests.title')} lead={t('audit.tests.lead')}>
              <ul className="flex flex-col divide-y divide-line">
                {report.tests.map((test) => (
                  <li key={test.id} className="py-3 first:pt-0 last:pb-0">
                    <details>
                      <summary className="target cursor-pointer">
                        <span className="font-semibold">{t(`audit.t.${test.id}.name` as Key)}</span>
                        <span className="mt-0.5 block text-sm text-muted">{t(`audit.t.${test.id}.asks` as Key)}</span>
                      </summary>
                      <div className="mt-3">
                        <Method id={test.id} />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </Section>
          </Card>
        </div>
      )}
    </Async>
  )
}
