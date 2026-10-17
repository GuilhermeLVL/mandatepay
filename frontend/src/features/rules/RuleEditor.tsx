import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { bounded, outranked, suppliedByRequest, toMatch, toRows, type FieldInfo, type Row } from '@/core/conditions'
import type { RoutingDoc, RoutingRule } from '@/core/types'
import { t, tr } from '@/i18n'
import { link } from '@/shell/route'
import { Button, Card, CodeBlock, Field, Filter, IconButton, Input, Note, Select, TextLink, cx } from '@/ui'
import { ConditionRows } from './Conditions'
import { THEN_HINT } from './model'
import { THEN } from '../agents/model'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

/**
 * One rule, open to edit: its name, when it applies, what happens then, and its state. Nothing
 * is saved until the button at the bottom; leaving discards what was typed.
 */
export function RuleEditor({
  rule,
  isNew,
  doc,
  catalog,
  saving,
  onSave,
  below,
  onCancel,
}: {
  rule: RoutingRule
  isNew: boolean
  doc: RoutingDoc
  catalog: FieldInfo[]
  saving: boolean
  onSave: (rule: RoutingRule) => void
  /** The rules that would be tried after this one. */
  below: RoutingRule[]
  onCancel: () => void
}) {
  const [shape] = useState(() => toRows(rule))
  const [draft, setDraft] = useState(rule)
  // The conditions of the rule, as the lines the form shows.
  const [rows, setRows] = useState<Row[]>(shape.rows)
  const [mode, setMode] = useState<'form' | 'code'>('form')
  // Groups inside groups: the form cannot show them, so the conditions are left as they are.
  const deep = shape.deep

  // A rule saved with no step is answered by anyone, once. Opened again it stays that way
  // instead of becoming "the first group".
  const stage = draft.route[0] ?? { group: isNew ? (doc.groups[0]?.name ?? '') : '', approvals: 1 }
  // A rule that needs approval has at least one step.
  const steps = draft.route.length ? draft.route : [stage]
  const setStep = (index: number, patch: Partial<typeof stage>) =>
    setDraft({ ...draft, route: steps.map((s, i) => (i === index ? { ...s, ...patch } : s)) })

  // The rule as the API and the MCP server take it: one entry of `rules`.
  const asSent: RoutingRule = {
    ...draft,
    name: draft.name.trim(),
    route: draft.then === 'review' ? steps.filter((s) => s.group) : [],
    // The form holds every condition as a line, the older fixed ones included.
    ...(deep ? {} : { when: {}, match: toMatch(rows) }),
  }
  // An exception has to name its actions and cap the amount; the server refuses it otherwise.
  const unbounded = draft.then === 'allow' && !deep && !bounded(rows)
  // Nor may it depend on what the request says about itself.
  const selfGranted = draft.then === 'allow' && !deep && suppliedByRequest(rows).length > 0
  // Lines left empty are not checked, so a rule with none filled in is about everything. That
  // is allowed, and said before it is saved.
  const everything = !deep && rows.length > 0 && toMatch(rows) === null
  // A draft of the assistant is turned on from the list, where it is shown first. One a
  // person already turned on can stay on only as the rule it was then.
  const drafted = rule.origin === 'assistant'
  const mayDecide = !drafted || Boolean(rule.confirmed)
  // Tried before the rules under it, it answers for those of them it also matches.
  const stricter = outranked(asSent, below)

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-8">
        <h2 className="text-lg font-bold">{tr(isNew ? 'New rule' : 'Rule')}</h2>
        <Filter
          label={tr('How to see this rule')}
          value={mode}
          onChange={setMode}
          options={[
            { id: 'form', label: tr('Form') },
            { id: 'code', label: tr('Code') },
          ]}
        />
      </div>

      {mode === 'code' ? (
        <div className="flex flex-col gap-3 px-5 py-5 sm:px-8">
          <p className="text-sm font-bold text-muted">{tr('The same rule, as the API and the MCP server take it')}</p>
          <CodeBlock code={JSON.stringify(asSent, null, 2)} label="JSON" />
          <p className="text-sm text-muted">
            {tr('One entry of the list of rules sent with PUT /routing, or the arguments of the save_rule tool.')}
          </p>
        </div>
      ) : (
        <>
          <div className="px-5 py-5 sm:px-8">
            <Field label={tr('Name')}>
              <Input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder={tr('Refunds over 500 for new customers')}
                autoFocus={isNew}
              />
            </Field>
          </div>

          <section className="flex flex-col gap-3 border-t border-line px-5 py-5 sm:px-8">
            <div>
              <h3 className="text-sm font-bold">{tr('When')}</h3>
              <p className="text-sm text-muted">{tr('Every condition you fill in must hold. One left empty is not checked.')}</p>
            </div>
            {deep ? (
              <Note>
                {tr('This rule has groups inside groups, which this form cannot show. Its conditions are kept as they are; change them through the API.')}
              </Note>
            ) : (
              <>
                <ConditionRows rows={rows} catalog={catalog} onChange={setRows} />
                {everything && (
                  <Note tone="hold">{tr('No condition is filled in: this rule is about every request of every agent.')}</Note>
                )}
              </>
            )}
          </section>

          <section className="flex flex-col gap-3 border-t border-line px-5 py-5 sm:px-8">
            <h3 className="text-sm font-bold">{tr('Then')}</h3>
            <fieldset className="grid gap-2 *:min-w-0 sm:grid-cols-3">
              <legend className="sr-only">{tr('Then')}</legend>
              {(Object.keys(THEN) as RoutingRule['then'][]).map((id) => (
                <label
                  key={id}
                  className={cx(
                    'target pressable flex cursor-pointer items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm',
                    draft.then === id ? 'border-brand-deep bg-brand-soft' : 'border-line hover:border-muted',
                  )}
                >
                  <input
                    type="radio"
                    name="then"
                    className="mt-1"
                    checked={draft.then === id}
                    onChange={() => setDraft({ ...draft, then: id })}
                  />
                  <span>
                    <span className="block font-bold">{tr(THEN[id].label)}</span>
                    <span className="block text-xs text-muted">{tr(THEN_HINT[id])}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {draft.then === 'allow' && (
              <Note tone={unbounded ? 'hold' : 'neutral'}>
                {tr('An exception needs a kind of action and an amount "up to", on lines that must hold. It never applies to a request that looks manipulated or could not be confirmed with PayPal, nor to a purchase.')}
              </Note>
            )}
            {selfGranted && (
              <Note tone="stop">
                {tr('An exception cannot depend on a field of yours: whoever sends the request writes it, so the agent could grant itself the exception.')}
              </Note>
            )}
            {draft.then === 'review' && (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-muted">{tr('Who has to approve, in this order')}</p>
                {steps.map((step, i) => (
                  <div key={i} className="flex flex-wrap items-end gap-2">
                    <Field label={tr('Approved by the group')} className="w-56">
                      <Select value={step.group} onChange={(e) => setStep(i, { group: e.target.value })} translate="no">
                        {(steps.length === 1 || !step.group) && <option value="">{tr('Anyone')}</option>}
                        {doc.groups.map((g) => (
                          <option key={g.name}>{g.name}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field label={tr('How many different people')} className="w-48">
                      <Input
                        type="number"
                        min="1"
                        max="5"
                        value={step.group ? step.approvals : 1}
                        disabled={!step.group}
                        onChange={(e) => setStep(i, { approvals: Number(e.target.value) || 1 })}
                      />
                    </Field>
                    {steps.length > 1 && (
                      <IconButton
                        label={tr('Remove this step')}
                        onClick={() => setDraft({ ...draft, route: steps.filter((_, j) => j !== i) })}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </IconButton>
                    )}
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="ghost"
                  className="self-start"
                  onClick={() => setDraft({ ...draft, route: [...steps, { ...stage }] })}
                >
                  <Plus className="size-4" aria-hidden /> {tr('Add another step after this one')}
                </Button>
              </div>
            )}
          </section>
        </>
      )}

      {(stricter.length > 0 || draft.observe || drafted) && (
        <div className="flex flex-col gap-3 border-t border-line px-5 py-4 sm:px-8">
          {stricter.map((other) => (
            <Note key={other.id ?? other.name} tone="hold" title={t('rules.outranks.title')}>
              {t('rules.outranks', { name: tr(other.name) })}
            </Note>
          ))}
          {drafted && <p className="max-w-prose text-sm text-muted">{t('rules.drafted.state')}</p>}
          {draft.observe && draft.enabled && (
            <p className="max-w-prose text-sm text-muted">
              {t('rules.observe.hint')} <TextLink {...link('rules', 'try')}>{t('rules.try')}</TextLink>
            </p>
          )}
        </div>
      )}

      <footer className="flex flex-wrap items-end gap-3 border-t border-line bg-wash px-5 py-4 sm:px-8">
        <Field label={tr('State')} className="w-48">
          <Select
            value={!draft.enabled ? 'off' : draft.observe ? 'observe' : 'on'}
            onChange={(e) =>
              setDraft({ ...draft, enabled: e.target.value !== 'off', observe: e.target.value === 'observe' })
            }
          >
            {mayDecide && <option value="on">{tr('Active')}</option>}
            <option value="observe">{tr('Only observing')}</option>
            <option value="off">{tr('Off')}</option>
          </Select>
        </Field>
        <span className="ml-auto flex gap-2">
          <Button onClick={onCancel}>{tr('Cancel')}</Button>
          <Button
            variant="primary"
            loading={saving}
            disabled={!draft.name.trim() || unbounded || selfGranted}
            onClick={() => onSave(asSent)}
          >
            {isNew && drafted ? t('rules.add_last') : tr(isNew ? 'Add at the top' : 'Save rule')}
          </Button>
        </span>
      </footer>
    </Card>
  )
}
