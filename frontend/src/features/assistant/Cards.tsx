import { Download, ExternalLink, FileText } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { FieldInfo } from '@/core/conditions'
import { STATUS, money } from '@/core/lib'
import type { Finding, RoutingRule, RuleReview, RunStatus } from '@/core/types'
import { getLang, t, tr, type Key } from '@/i18n'
import { sentence } from '@/features/rules/model'
import { ReviewBody } from '@/features/rules/Review'
import { link, type Section } from '@/shell/route'
import { Button, Mono, Note, Status, TextLink, cx, toast } from '@/ui'
import { assistant, useAssistant, type Step } from './store'

// What each tool sends back. The server makes these; nothing here is worked out by the page.
interface Row {
  id: string
  at: string
  agent: string
  what: string
  amount: string | null
  currency: string | null
  party: string | null
  status: RunStatus
}
interface RuleRow {
  id: string
  name: string
  position: number
  state: 'on' | 'observing' | 'off'
  sentence: { en: string; 'pt-BR': string }
}
interface Flag {
  category_title: string
  severity: 'high' | 'medium' | 'low'
  title: string
  why: string
  quote: string
  by: 'model' | 'pattern'
  confirmed: boolean
  source: string
  url: string | null
}
interface Case {
  name: string
  file_kind: string
  chars: number
  cut: boolean
  problem: string | null
  summary?: string
  parties?: string[]
  amounts?: { value: string; currency: string; what: string }[]
  flags: Flag[]
}
interface Proposed {
  rule: RoutingRule
  because: string
  needs: string[]
  review: RuleReview
}

const said = (sentence: RuleRow['sentence']) => sentence[getLang()] ?? sentence.en
const TONE = { high: 'stop', medium: 'hold', low: 'neutral' } as const
const STATE = { on: 'ok', observing: 'hold', off: 'neutral' } as const

/** What a model wrote: shown as written, never translated and never taken as fact. */
function Theirs({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span translate="no" className={cx('wrap-anywhere', className)}>
      {children}
    </span>
  )
}

function Requests({ rows }: { rows: Row[] }) {
  return (
    <ul className="flex flex-col divide-y divide-line rounded-sm border border-line">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
          <TextLink
            {...link(row.status === 'awaiting_approval' ? 'decide' : 'history', row.id)}
            className="min-w-0 flex-1 font-semibold"
          >
            <Theirs>{row.what || row.id}</Theirs>
          </TextLink>
          {row.amount && <span className="tabular font-semibold">{money(row.amount, row.currency ?? 'USD')}</span>}
          <Status tone={STATUS[row.status].tone}>{tr(STATUS[row.status].label)}</Status>
        </li>
      ))}
    </ul>
  )
}

function Rules({ rows }: { rows: RuleRow[] }) {
  return (
    <ol className="flex flex-col divide-y divide-line rounded-sm border border-line">
      {rows.map((row) => (
        <li key={row.id} className="px-3 py-2">
          <p className="flex flex-wrap items-center gap-2">
            <span className="tabular text-muted">{row.position}</span>
            <span className="min-w-0 flex-1 font-semibold wrap-anywhere">{tr(row.name)}</span>
            <Status tone={STATE[row.state]}>{t(`assistant.rule.${row.state}` as Key)}</Status>
          </p>
          <p className="mt-0.5 text-muted">{said(row.sentence)}</p>
        </li>
      ))}
    </ol>
  )
}

/** A drafted rule with what the server says about it, and the two things a person can do with it. */
function Draft({ rule, review, catalog, open }: { rule: RoutingRule; review: RuleReview; catalog: FieldInfo[]; open?: boolean }) {
  const { rulesDirty } = useAssistant()
  const [saving, setSaving] = useState(false)
  const [added, setAdded] = useState(false)

  async function add() {
    setSaving(true)
    try {
      if (await assistant.addRule(rule)) {
        setAdded(true)
        toast.done(t('suggest.added'))
      }
    } catch (problem) {
      toast.error(problem)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <details open={open} className="group">
        <summary className="target cursor-pointer font-semibold text-brand-deep">{t('assistant.draft.see')}</summary>
        <div className="mt-3">
          <ReviewBody review={review} catalog={catalog} />
        </div>
      </details>
      {added ? (
        <Note tone="ok">{t('suggest.added')}</Note>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" disabled={rulesDirty} loading={saving} onClick={add}>
            {t('suggest.add')}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => assistant.editRule(rule)}>
            {t('suggest.edit')}
          </Button>
          {rulesDirty && <span className="text-xs text-hold">{t('audit.unsaved')}</span>}
        </div>
      )}
    </div>
  )
}

function Finding({ flag }: { flag: Flag }) {
  return (
    <li className={cx('flex flex-col gap-1 px-3 py-2', !flag.confirmed && 'opacity-70')}>
      <p className="flex flex-wrap items-center gap-2">
        <Status tone={flag.confirmed ? TONE[flag.severity] : 'neutral'}>
          {flag.confirmed ? t(`assistant.severity.${flag.severity}` as Key) : t('assistant.flag.unconfirmed')}
        </Status>
        <Theirs className="min-w-0 flex-1 font-semibold">{flag.title}</Theirs>
      </p>
      {flag.why && <Theirs className="text-ink/80">{flag.why}</Theirs>}
      {flag.by === 'pattern' ? (
        <p className="text-xs text-muted">{t('assistant.flag.pattern')}</p>
      ) : flag.confirmed ? (
        <blockquote translate="no" className="border-l-2 border-line pl-2 text-xs text-muted wrap-anywhere">
          “{flag.quote}”
        </blockquote>
      ) : (
        <p className="text-xs text-muted">{t('assistant.flag.unconfirmed.why')}</p>
      )}
      <p className="text-xs text-muted">
        {flag.category_title} ·{' '}
        {flag.url ? (
          <TextLink href={flag.url} target="_blank" rel="noreferrer">
            {flag.source}
          </TextLink>
        ) : (
          flag.source
        )}
      </p>
    </li>
  )
}

function Document({ found }: { found: Case }) {
  const standing = found.flags.filter((flag) => flag.confirmed).length
  return (
    <div className="flex flex-col gap-2">
      {found.problem && <Note tone="hold">{tr(found.problem)}</Note>}
      {found.summary && <Theirs>{found.summary}</Theirs>}
      {found.cut && <p className="text-xs text-muted">{t('assistant.doc.cut', { chars: found.chars })}</p>}
      {found.amounts && found.amounts.length > 0 && (
        <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
          {found.amounts.slice(0, 4).map((amount, i) => (
            <Theirs key={i}>
              <span className="tabular font-semibold text-ink">
                {amount.value} {amount.currency}
              </span>{' '}
              {amount.what}
            </Theirs>
          ))}
        </p>
      )}
      {found.flags.length > 0 ? (
        <>
          <p className="font-semibold">{t('assistant.doc.findings', { count: standing })}</p>
          <ul className="flex flex-col divide-y divide-line rounded-sm border border-line">
            {found.flags.map((flag, i) => (
              <Finding key={i} flag={flag} />
            ))}
          </ul>
        </>
      ) : (
        !found.problem && <p className="text-muted">{t('assistant.doc.clean')}</p>
      )}
    </div>
  )
}

function save(markdown: string, filename: string) {
  const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: filename }).click()
  URL.revokeObjectURL(url)
}

/** What a step that ended has to show. A tool nobody drew a card for shows nothing. */
export function Result({ step, catalog }: { step: Step; catalog: FieldInfo[] }) {
  const result = step.result ?? {}
  switch (step.tool) {
    case 'draft_rule': {
      if ('questions' in result)
        return (
          <Note tone="hold" title={t('suggest.questions.title')}>
            <ul className="list-disc pl-5">
              {(result.questions as string[]).map((question) => (
                <li key={question}>
                  <Theirs>{question}</Theirs>
                </li>
              ))}
            </ul>
            <p className="mt-2">{t('assistant.questions.then')}</p>
          </Note>
        )
      const rule = result.rule as RoutingRule
      const assumed = (result.assumed as string[]) ?? []
      return (
        <div className="flex flex-col gap-3">
          <Theirs className="font-bold">{rule.name}</Theirs>
          {assumed.length > 0 && (
            <Note tone="hold" title={t('suggest.assumed.title')}>
              <ul className="list-disc pl-5">
                {assumed.map((line) => (
                  <li key={line}>
                    <Theirs>{line}</Theirs>
                  </li>
                ))}
              </ul>
            </Note>
          )}
          <Draft rule={rule} review={result.review as RuleReview} catalog={catalog} open />
        </div>
      )
    }
    case 'find_requests': {
      const rows = result.rows as Row[]
      const count = result.count as number
      return (
        <div className="flex flex-col gap-2">
          <p className="font-semibold">{t(count === 1 ? 'assistant.requests.one' : 'assistant.requests.other', { count })}</p>
          {rows.length > 0 && <Requests rows={rows} />}
          {count > rows.length && <p className="text-xs text-muted">{t('audit.more', { count: count - rows.length })}</p>}
        </div>
      )
    }
    case 'explain_request': {
      if (!result.found) return <p className="text-muted">{t('assistant.explain.none')}</p>
      const to = (result.effect as { link: [Section, string] }).link
      const route = result.route as { group: string; approvals: number }[]
      return (
        <div className="flex flex-col gap-2">
          <Requests rows={[result.request as Row]} />
          <ul className="list-disc pl-5">
            {(result.reasons as string[]).map((reason) => (
              <li key={reason}>{tr(reason)}</li>
            ))}
          </ul>
          {route.length > 0 && (
            <p className="text-muted">
              {t('assistant.explain.route')}{' '}
              <span translate="no" className="font-semibold text-ink">
                {route.map((step) => `${step.group} ×${step.approvals}`).join(', ')}
              </span>
            </p>
          )}
          <TextLink {...link(...to)} className="inline-flex items-center gap-1 self-start font-semibold">
            <ExternalLink className="size-3.5" aria-hidden /> {t('assistant.explain.open')}
          </TextLink>
        </div>
      )
    }
    case 'show_rules': {
      const rows = result.rows as RuleRow[]
      return rows.length ? (
        <div className="flex flex-col gap-2">
          <p className="text-muted">{t('assistant.rules.shown', { count: result.count as number, of: result.of as number })}</p>
          <Rules rows={rows} />
        </div>
      ) : (
        <p className="text-muted">{t('assistant.rules.none')}</p>
      )
    }
    case 'review_rule': {
      if (result.found !== 1)
        return (
          <div className="flex flex-col gap-2">
            <p className="text-muted">{t(result.found ? 'assistant.review.several' : 'assistant.rules.none')}</p>
            {(result.rows as RuleRow[]).length > 0 && <Rules rows={result.rows as RuleRow[]} />}
          </div>
        )
      const rule = result.rule as RoutingRule
      return (
        <div className="flex flex-col gap-3">
          <span className="font-bold wrap-anywhere">{tr(rule.name)}</span>
          <ReviewBody review={result.review as RuleReview} catalog={catalog} />
          <Note>{t(result.state === 'observing' ? 'assistant.review.dialog' : `assistant.review.${result.state}` as Key)}</Note>
        </div>
      )
    }
    case 'audit_history': {
      const rows = result.rows as Finding[]
      return rows.length ? (
        <ul className="list-disc pl-5">
          {rows.map((row) => (
            <li key={row.id}>{sentence(row)}</li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">{t('audit.none.title')}</p>
      )
    }
    case 'open':
      return null
    case 'read_document':
      return <Document found={result as unknown as Case} />
    case 'find_patterns': {
      const patterns = result.patterns as (Flag & { documents: string[] })[]
      const open = result.not_covered as string[]
      return (
        <div className="flex flex-col gap-2">
          {patterns.length === 0 && <p className="text-muted">{t('assistant.patterns.none')}</p>}
          <ul className="flex flex-col gap-2">
            {patterns.map((pattern, i) => (
              <li key={i} className="rounded-sm border border-line px-3 py-2">
                <Theirs className="font-semibold">{pattern.title}</Theirs>
                {pattern.why && <Theirs className="mt-0.5 block text-ink/80">{pattern.why}</Theirs>}
                <p className="mt-1 text-xs text-muted">
                  {pattern.category_title}
                  {pattern.documents.length > 0 && <span translate="no"> · {pattern.documents.join(', ')}</span>}
                </p>
              </li>
            ))}
          </ul>
          {open.length > 0 && (
            <Note title={t('assistant.patterns.open')}>
              <ul className="list-disc pl-5">
                {open.map((line) => (
                  <li key={line}>
                    <Theirs>{line}</Theirs>
                  </li>
                ))}
              </ul>
            </Note>
          )}
        </div>
      )
    }
    case 'draft_rules': {
      const rules = result.rules as Proposed[]
      const refused = result.refused as { name: string; why: string }[]
      return (
        <div className="flex flex-col gap-3">
          {rules.length === 0 && <p className="text-muted">{t('assistant.rules.drafted.none')}</p>}
          {rules.map((item) => (
            <div key={item.rule.id} className="flex flex-col gap-2 rounded-sm border border-line px-3 py-3">
              <Theirs className="font-bold">{item.rule.name}</Theirs>
              <p>{said(item.review.sentence)}</p>
              {item.because && (
                <p className="text-muted">
                  {t('assistant.because')} <Theirs>{item.because}</Theirs>
                </p>
              )}
              {item.needs.length > 0 && (
                <p className="text-xs text-muted">
                  {tr('The agent sends:')} <Mono>{item.needs.join(', ')}</Mono>
                </p>
              )}
              <Draft rule={item.rule} review={item.review} catalog={catalog} />
            </div>
          ))}
          {refused.length > 0 && (
            <Note tone="hold" title={t('assistant.refused', { count: refused.length })}>
              <ul className="list-disc pl-5">
                {refused.map((item, i) => (
                  <li key={i}>{tr(item.why)}</li>
                ))}
              </ul>
            </Note>
          )}
        </div>
      )
    }
    case 'write_dossier':
      return (
        <div className="flex flex-wrap items-center gap-3">
          <FileText className="size-5 text-muted" aria-hidden />
          <Mono className="min-w-0 flex-1 wrap-anywhere">{result.filename as string}</Mono>
          <Button variant="primary" size="sm" onClick={() => save(result.markdown as string, result.filename as string)}>
            <Download className="size-4" aria-hidden /> {t('assistant.dossier.save')}
          </Button>
        </div>
      )
    default:
      return null
  }
}
