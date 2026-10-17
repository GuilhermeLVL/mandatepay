import { ArrowDown, ArrowUp, Eye, LayoutTemplate, Lock, Plus, Power, Trash2 } from 'lucide-react'
import { BUILT_IN_AGENTS, agentName, registeredAgents } from '@/core/agents'
import { agentsOf, toRows, type FieldInfo } from '@/core/conditions'
import type { Tone } from '@/core/lib'
import { AREAS, TEMPLATES, type Area } from '@/core/templates'
import type { AuditEvent, RoutingDoc, RoutingRule } from '@/core/types'
import { useEffect, useRef } from 'react'
import { useObserved } from '@/data/queries'
import { t, tr } from '@/i18n'
import { link } from '@/shell/route'
import { Button, Card, Checkbox, Field, IconButton, Note, Select, Status, TextLink, cx } from '@/ui'
import { THEN } from '../agents/model'
import { ConditionTags } from './Conditions'
import { timesUsed } from './model'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

/**
 * The rules in the order they are tried. Opening one edits it; moving, deleting and the
 * "only observe" switch change the page and wait for Save, like every other edit here.
 */
export function RuleList({
  doc,
  catalog,
  events,
  agent,
  onAgent,
  onChange,
  onOpen,
  onNew,
  onTemplates,
  onDelete,
  onSaveAsIs,
  dirty,
  onActivate,
  highlight,
}: {
  doc: RoutingDoc
  catalog: FieldInfo[]
  events: AuditEvent[]
  // The agent whose rules are in focus, or null for all of them.
  agent: string | null
  onAgent: (next: string | null) => void
  onChange: (next: Partial<RoutingDoc>) => void
  onOpen: (index: number) => void
  onNew: () => void
  onTemplates: (area?: Area) => void
  onDelete: (index: number) => void
  onSaveAsIs: () => void
  // The page holds changes that were not saved: a rule is turned on as the server has it.
  dirty: boolean
  onActivate: (rule: RoutingRule) => void
  // Rules the assistant is pointing at: ringed, and the first brought into view.
  highlight: string[]
}) {
  const pointed = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (highlight.length) pointed.current?.scrollIntoView({ block: 'center' })
  }, [highlight])
  const observed = useObserved().data
  const used = timesUsed(events)
  const everyAgent = [...BUILT_IN_AGENTS, ...registeredAgents().map((a) => a.id)]

  const state = (rule: RoutingRule): { label: string; tone: Tone } =>
    !rule.enabled
      ? { label: 'Off', tone: 'neutral' }
      : doc.observe_only || rule.observe
        ? { label: 'Only observing', tone: 'hold' }
        : { label: 'Active', tone: 'ok' }

  function move(index: number, by: number) {
    const rules = [...doc.rules]
    const [rule] = rules.splice(index, 1)
    rules.splice(index + by, 0, rule)
    onChange({ rules })
  }

  const about = (rule: RoutingRule) => agent === null || agentsOf(rule, everyAgent).includes(agent)
  const usedLine = (rule: RoutingRule) => {
    const n = used[rule.id ?? '']
    return n === undefined ? tr('Not used yet') : n === 1 ? tr('Used once') : tr(`Used ${n} times`)
  }

  return (
    <div className="flex flex-col gap-4">
      {(doc.unreadable?.length ?? 0) > 0 && (
        <Note
          tone="stop"
          title={
            <>
              {tr('A saved rule could not be read and was left out:')} <span translate="no">{doc.unreadable!.join(', ')}</span>
            </>
          }
          action={<Button onClick={onSaveAsIs}>{tr('Save the rules as they are')}</Button>}
        >
          {tr('Until the rules are saved again, nothing goes through without a person. Write the rule again if you still need it, then save.')}
        </Note>
      )}
      {doc.observe_only && (
        <Note
          tone="hold"
          action={<Button onClick={() => onChange({ observe_only: false })}>{tr('Let the rules decide')}</Button>}
        >
          {tr('Every rule is only observing: they record what they would do and the limits of each agent decide.')}
        </Note>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <Field label={tr('Which agent')} className="w-full sm:w-64">
          <Select value={agent ?? 'all'} onChange={(e) => onAgent(e.target.value === 'all' ? null : e.target.value)}>
            <option value="all">{tr('Every agent')}</option>
            {everyAgent.map((id) => (
              <option key={id} value={id}>
                {agentName(id)}
              </option>
            ))}
          </Select>
        </Field>
        <span className="ml-auto flex flex-wrap gap-2">
          <Button onClick={() => onTemplates()}>
            <LayoutTemplate className="size-4" aria-hidden /> {tr('Start from a template')}
            <span translate="no" className="tabular rounded-full bg-line/70 px-1.5 text-xs">
              {TEMPLATES.length}
            </span>
          </Button>
          <Button variant="primary" onClick={onNew}>
            <Plus className="size-4" aria-hidden /> {tr('New rule')}
          </Button>
        </span>
      </div>

      <Card className="px-5 py-2 sm:px-6">
        {doc.rules.length === 0 ? (
          <div className="flex flex-col gap-3 py-4">
            <p className="text-sm text-muted">{tr('No rule with conditions yet. Start from a template, or write your own.')}</p>
            <ul className="flex flex-wrap gap-2">
              {AREAS.map((a) => (
                <li key={a.id}>
                  <Button size="sm" onClick={() => onTemplates(a.id)}>
                    {tr(a.label)}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : !doc.rules.some(about) ? (
          <p className="py-4 text-sm text-muted">
            {tr('No rule with conditions is about this agent. Only its limits apply to it.')}
          </p>
        ) : (
          <ol className="divide-y divide-line">
            {doc.rules.map((rule, i) => (
              <li
                key={rule.id ?? `${rule.name}-${i}`}
                // The place in the whole list stays: it is the order the rules are tried in.
                hidden={!about(rule)}
                ref={rule.id === highlight[0] ? pointed : undefined}
                className={cx(
                  'py-4',
                  !rule.enabled && 'opacity-60',
                  rule.id && highlight.includes(rule.id) && 'arrive -mx-3 rounded-md bg-brand-soft px-3 ring-2 ring-brand',
                )}
              >
                <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                  <span translate="no" className="tabular w-5 shrink-0 pt-0.5 text-sm font-bold text-muted">
                    {i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpen(i)}
                    className="min-w-40 flex-1 rounded-sm text-left font-bold underline-offset-2 wrap-anywhere hover:text-brand-deep hover:underline"
                  >
                    {tr(rule.name)}
                  </button>
                  {rule.origin === 'assistant' && (
                    <Status tone="neutral" mark={false}>
                      {t('rules.drafted')}
                    </Status>
                  )}
                  <Status tone={state(rule).tone}>{tr(state(rule).label)}</Status>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-8 text-sm">
                  <span className="text-muted">{tr('When')}</span>
                  <ConditionTags rows={toRows(rule).rows} catalog={catalog} />
                  <span className="text-muted">{tr('then')}</span>
                  <Status tone={THEN[rule.then].tone}>{tr(THEN[rule.then].label)}</Status>
                  {rule.route.map((s) => (
                    <span key={s.group} className="font-semibold" translate="no">
                      {s.group} ×{s.approvals}
                    </span>
                  ))}
                </div>
                {/* Always in view: an action that only shows under a pointer is not there for a
                    keyboard or a finger. */}
                <div className="mt-1 flex flex-wrap items-center gap-1 pl-8">
                  <span className="mr-auto text-xs text-muted">{usedLine(rule)}</span>
                  {rule.id && rule.enabled && rule.observe && (
                    <Button
                      size="sm"
                      disabled={dirty}
                      title={dirty ? t('audit.unsaved') : undefined}
                      onClick={() => onActivate(rule)}
                    >
                      <Power className="size-4" aria-hidden /> {t('rules.turn_on')}
                    </Button>
                  )}
                  <IconButton label={tr('Move up')} disabled={i === 0} onClick={() => move(i, -1)}>
                    <ArrowUp className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton label={tr('Move down')} disabled={i === doc.rules.length - 1} onClick={() => move(i, 1)}>
                    <ArrowDown className="size-4" aria-hidden />
                  </IconButton>
                  <IconButton label={tr('Delete rule')} onClick={() => onDelete(i)}>
                    <Trash2 className="size-4" aria-hidden />
                  </IconButton>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <p className="text-sm text-muted">
        {tr('When no rule matches, the limits of each agent decide.')}{' '}
        <TextLink {...link('agents', agent)}>{tr('See and change the limits')}</TextLink>
      </p>

      <Card className="flex flex-col gap-4 px-5 py-5 text-sm sm:px-6">
        <details>
          <summary className="target flex cursor-pointer items-center gap-2 font-semibold">
            <Lock className="size-4 text-muted" aria-hidden /> {tr('What no rule can undo')}
          </summary>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-muted">
            <li>{tr('A rule never lifts a block set by the limits.')}</li>
            <li>
              {tr('"Goes through alone" never applies to a request that looks manipulated or could not be confirmed with PayPal.')}
            </li>
            <li>
              {tr('The buying agent never spends beyond the signed budget: a rule can only add a stop to a purchase.')}
            </li>
          </ul>
        </details>
        <details className="border-t border-line pt-4">
          <summary className="target flex cursor-pointer items-center gap-2 font-semibold">
            <Eye className="size-4 text-muted" aria-hidden /> {tr('Try every rule without letting any decide')}
          </summary>
          <Checkbox
            className="mt-2 text-muted"
            checked={doc.observe_only ?? false}
            onChange={(e) => onChange({ observe_only: e.target.checked })}
          >
            {tr('Work out and record what the rules would do, but let only the limits of each agent decide. To try one rule, set its own state to "Only observing" instead.')}
          </Checkbox>
          {observed && observed.total > 0 && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="font-bold">{tr('What the rules would have changed while observing')}</p>
              <ul className="mt-1 flex flex-col gap-0.5">
                {observed.by_rule.map((row) => (
                  <li key={row.rule} className="flex justify-between gap-4">
                    <span>{tr(row.rule)}</span>
                    <span className="tabular font-semibold">{row.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </details>
      </Card>
    </div>
  )
}
