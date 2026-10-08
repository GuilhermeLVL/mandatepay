import { GitBranch, Plus, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { agentName } from '@/core/agents'
import {
  ACTION_LABEL,
  CUSTOM_PREFIX,
  FIELD_LABEL,
  OP_LABEL,
  blank,
  infoOf,
  isTest,
  list,
  withOp,
  type FieldInfo,
  type Op,
  type Row,
  type Test,
} from '@/core/conditions'
import { money } from '@/core/lib'
import { tr } from '@/i18n'
import { Button, IconButton, Input, Select } from '@/ui'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

// How a value of a choice reads to a person.
const CHOICE_LABEL: Record<string, string> = {
  ...ACTION_LABEL,
  support: 'Support agent',
  buyer: 'Buying agent',
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}
const choice = (value: string) => (CHOICE_LABEL[value] ? tr(CHOICE_LABEL[value]) : value)

/** What a request had for a field, as a person reads it. */
export function Had({ field, value, catalog }: { field: string; value: unknown; catalog: FieldInfo[] }) {
  const info = infoOf(field, catalog)
  if (typeof value === 'boolean') return <>{tr(value ? 'yes' : 'no')}</>
  if (info.type === 'money') return <span translate="no">{money(String(value))}</span>
  if (info.type === 'choice' && CHOICE_LABEL[String(value)]) return <>{choice(String(value))}</>
  return <span translate="no">{Array.isArray(value) ? value.join(', ') : String(value)}</span>
}

/** The name of a field as a person reads it. A field of the business keeps its own name. */
function FieldName({ name }: { name: string }) {
  if (name.startsWith(CUSTOM_PREFIX))
    return (
      <>
        {tr('Your field')} <span translate="no">{name.slice(CUSTOM_PREFIX.length)}</span>
      </>
    )
  return <>{tr(FIELD_LABEL[name] ?? name)}</>
}

function shown(test: Test, info: FieldInfo): ReactNode {
  const one = (value: string | number | boolean | null) =>
    info.type === 'money' && value !== '' && value != null ? (
      <span translate="no">{money(String(value))}</span>
    ) : info.type === 'choice' && info.choices?.includes(String(value)) && CHOICE_LABEL[String(value)] ? (
      choice(String(value))
    ) : test.field === 'agent' ? (
      // An agent the owner registered goes by the name they gave it, not by its id.
      <span translate="no">{agentName(String(value))}</span>
    ) : (
      <span translate="no">{String(value)}</span>
    )
  if (Array.isArray(test.value))
    return test.value.map((value, i) => (
      <span key={value}>
        {i > 0 && ', '}
        {one(value)}
      </span>
    ))
  return one(test.value)
}

const TAG = 'rounded-sm bg-paper px-2 py-0.5 font-semibold'

/** One test as a small tag: what is looked at, how, and against what. */
function TestTag({ test, catalog }: { test: Test; catalog: FieldInfo[] }) {
  const info = infoOf(test.field, catalog)
  const flag = info.type === 'bool' || test.op === 'exists' || test.op === 'seen_before'
  return (
    <span className={TAG}>
      {test.op === 'exists' && test.value === false ? (
        <>
          <FieldName name={test.field} /> {tr('is absent')}
        </>
      ) : flag ? (
        <>
          {test.value === false && <>{tr('Not:')} </>}
          <FieldName name={test.field} />
          {(test.op === 'exists' || test.op === 'seen_before') && <> {tr(OP_LABEL[test.op])}</>}
        </>
      ) : (
        <>
          <FieldName name={test.field} /> {tr(OP_LABEL[test.op])} {shown(test, info)}
        </>
      )}
    </span>
  )
}

/** The conditions of a rule as small tags, so a rule reads at a glance. */
export function ConditionTags({ rows, catalog }: { rows: Row[]; catalog: FieldInfo[] }) {
  if (rows.length === 0) return <span className={TAG}>{tr('anything')}</span>
  return (
    <>
      {rows.map((row, i) =>
        isTest(row) ? (
          <TestTag key={i} test={row} catalog={catalog} />
        ) : (
          <span key={i} className="flex flex-wrap items-center gap-1.5">
            {/* Each bracket stays with the tag next to it, so none is left alone on a line;
                one test alone needs none. */}
            {row.any.map((test, j) => (
              <span key={j} className="flex items-center gap-1.5">
                {j > 0 && <span className="text-muted">{tr('or')}</span>}
                {j === 0 && row.any.length > 1 && <span className="text-muted">(</span>}
                <TestTag test={test} catalog={catalog} />
                {j === row.any.length - 1 && row.any.length > 1 && <span className="text-muted">)</span>}
              </span>
            ))}
          </span>
        ),
      )}
    </>
  )
}

/** The line of one test: which field, which comparison, which value. */
function TestLine({
  test,
  catalog,
  onChange,
  onRemove,
}: {
  test: Test
  catalog: FieldInfo[]
  onChange: (next: Test) => void
  onRemove: () => void
}) {
  const info = infoOf(test.field, catalog)
  const custom = test.field.startsWith(CUSTOM_PREFIX)
  const many = test.op === 'in' || test.op === 'not_in'
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
      <Select
        fit
        aria-label={tr('What to look at')}
        value={custom ? CUSTOM_PREFIX : test.field}
        onChange={(e) => onChange(blank(e.target.value, catalog))}
      >
        {catalog
          .filter((f) => !f.custom)
          .map((f) => (
            <option key={f.name} value={f.name}>
              {tr(FIELD_LABEL[f.name] ?? f.name)}
            </option>
          ))}
        <option value={CUSTOM_PREFIX}>{tr('A field of yours')}</option>
      </Select>
      {custom && (
        <Input
          fit
          aria-label={tr('Name of your field')}
          translate="no"
          list="mandatepay-custom-fields"
          value={test.field.slice(CUSTOM_PREFIX.length)}
          onChange={(e) =>
            onChange({ ...test, field: CUSTOM_PREFIX + e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_') })
          }
          placeholder="team"
          className="w-36"
        />
      )}
      {info.ops.length > 1 && (
        <Select fit aria-label={tr('How to compare')} value={test.op} onChange={(e) => onChange(withOp(test, e.target.value as Op))}>
          {info.ops.map((op) => (
            <option key={op} value={op}>
              {tr(OP_LABEL[op])}
            </option>
          ))}
        </Select>
      )}
      {info.type === 'bool' || test.op === 'exists' || test.op === 'seen_before' ? (
        <Select
          fit
          aria-label={tr('Value')}
          value={test.value === false ? 'no' : 'yes'}
          onChange={(e) => onChange({ ...test, value: e.target.value === 'yes' })}
        >
          <option value="yes">{tr('Yes')}</option>
          <option value="no">{tr('No')}</option>
        </Select>
      ) : info.type === 'choice' && many ? (
        <span className="flex flex-wrap gap-1.5">
          {(info.choices ?? []).map((value) => {
            const on = list(test.value).includes(value)
            return (
              <button
                key={value}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({ ...test, value: on ? list(test.value).filter((v) => v !== value) : [...list(test.value), value] })
                }
                className="target pressable rounded-sm border border-line px-2.5 py-1 text-sm font-semibold text-muted hover:border-muted aria-pressed:border-brand-deep aria-pressed:bg-brand-soft aria-pressed:text-brand-deep"
              >
                {choice(value)}
              </button>
            )
          })}
        </span>
      ) : info.type === 'choice' ? (
        <Select fit aria-label={tr('Value')} value={String(test.value ?? '')} onChange={(e) => onChange({ ...test, value: e.target.value })}>
          {(info.choices ?? []).map((value) => (
            <option key={value} value={value}>
              {choice(value)}
            </option>
          ))}
        </Select>
      ) : (
        <Input
          fit
          aria-label={tr('Value')}
          type={info.type === 'text' ? 'text' : 'number'}
          min={info.type === 'text' ? undefined : 0}
          value={many ? list(test.value).join(', ') : String(test.value ?? '')}
          onChange={(e) =>
            onChange({ ...test, value: many ? e.target.value.split(',').map((v) => v.trimStart()) : e.target.value })
          }
          placeholder={many ? tr('one, another') : undefined}
          className={info.type === 'text' ? 'w-56' : 'w-32'}
        />
      )}
      <IconButton label={tr('Remove this condition')} onClick={onRemove}>
        <Trash2 className="size-4" aria-hidden />
      </IconButton>
    </div>
  )
}

const JOIN = 'shrink-0 pt-2.5 text-right text-xs font-bold text-muted uppercase'

/** The conditions of a rule, to edit: every line must hold; a group needs only one of its lines. */
export function ConditionRows({
  rows,
  catalog,
  onChange,
}: {
  rows: Row[]
  catalog: FieldInfo[]
  onChange: (rows: Row[]) => void
}) {
  const set = (index: number, row: Row | null) => onChange(rows.flatMap((r, i) => (i !== index ? [r] : row ? [row] : [])))
  const first = catalog[0]?.name ?? 'amount'
  const customs = catalog.filter((f) => f.custom)
  return (
    <div className="flex flex-col gap-2">
      <datalist id="mandatepay-custom-fields">
        {customs.map((f) => (
          <option key={f.name} value={f.name.slice(CUSTOM_PREFIX.length)} />
        ))}
      </datalist>
      {rows.length === 0 && (
        <p className="rounded-sm bg-wash px-3 py-2 text-sm text-muted">
          {tr('No condition yet: the rule applies to every request.')}
        </p>
      )}
      {rows.map((row, i) => (
        <div key={i} className="flex gap-2">
          <span className={`${JOIN} w-8`}>{i > 0 && tr('and')}</span>
          {isTest(row) ? (
            <TestLine test={row} catalog={catalog} onChange={(next) => set(i, next)} onRemove={() => set(i, null)} />
          ) : (
            <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-md bg-wash p-3">
              <p className="text-xs font-bold text-muted">{tr('Any one of these is enough')}</p>
              {row.any.map((test, j) => (
                <div key={j} className="flex gap-2">
                  <span className={`${JOIN} w-6`}>{j > 0 && tr('or')}</span>
                  <TestLine
                    test={test}
                    catalog={catalog}
                    onChange={(next) => set(i, { any: row.any.map((x, k) => (k === j ? next : x)) })}
                    onRemove={() => {
                      const left = row.any.filter((_, k) => k !== j)
                      set(i, left.length ? { any: left } : null)
                    }}
                  />
                </div>
              ))}
              <Button size="sm" variant="ghost" className="self-start" onClick={() => set(i, { any: [...row.any, blank(first, catalog)] })}>
                <Plus className="size-4" aria-hidden /> {tr('Another alternative')}
              </Button>
            </div>
          )}
        </div>
      ))}
      <div className="flex flex-wrap gap-2 pl-10">
        <Button size="sm" onClick={() => onChange([...rows, blank(first, catalog)])}>
          <Plus className="size-4" aria-hidden /> {tr('Condition')}
        </Button>
        <Button size="sm" onClick={() => onChange([...rows, { any: [blank(first, catalog), blank(first, catalog)] }])}>
          <GitBranch className="size-4" aria-hidden /> {tr('Group where one is enough')}
        </Button>
      </div>
      {customs.length > 0 && (
        <p className="pl-10 text-xs text-muted">
          {tr('Fields your systems already sent:')}{' '}
          <span translate="no">{customs.map((f) => f.name.slice(CUSTOM_PREFIX.length)).join(', ')}</span>
        </p>
      )}
    </div>
  )
}
