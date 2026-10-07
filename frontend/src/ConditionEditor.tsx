import { agentName } from './agents'
import { GitBranch, Plus, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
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
} from './conditions'
import { money } from './lib'
import { Input, Select, TextLink } from './ui'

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
const choice = (value: string) => CHOICE_LABEL[value] ?? value

/** What a request had for a field, as a person reads it. */
export function Had({ field, value, catalog }: { field: string; value: unknown; catalog: FieldInfo[] }) {
  const info = infoOf(field, catalog)
  if (typeof value === 'boolean') return <>{value ? 'yes' : 'no'}</>
  if (info.type === 'money') return <span translate="no">{money(String(value))}</span>
  if (info.type === 'choice' && CHOICE_LABEL[String(value)]) return <>{choice(String(value))}</>
  return <span translate="no">{Array.isArray(value) ? value.join(', ') : String(value)}</span>
}

/** The name of a field as a person reads it. A field of the business keeps its own name. */
function FieldName({ name }: { name: string }) {
  if (name.startsWith(CUSTOM_PREFIX))
    return (
      <>
        Your field <span translate="no">{name.slice(CUSTOM_PREFIX.length)}</span>
      </>
    )
  return <>{FIELD_LABEL[name] ?? name}</>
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

/** One test as a small tag: what is looked at, how, and against what. */
function TestTag({ test, catalog }: { test: Test; catalog: FieldInfo[] }) {
  const info = infoOf(test.field, catalog)
  const flag = info.type === 'bool' || test.op === 'exists' || test.op === 'seen_before'
  return (
    <span className="rounded-lg bg-paper px-2 py-0.5 font-semibold text-ink">
      {test.op === 'exists' && test.value === false ? (
        <>
          <FieldName name={test.field} /> is absent
        </>
      ) : flag ? (
        <>
          {test.value === false && <>Not: </>}
          <FieldName name={test.field} />
          {(test.op === 'exists' || test.op === 'seen_before') && <> {OP_LABEL[test.op]}</>}
        </>
      ) : (
        <>
          <FieldName name={test.field} /> {OP_LABEL[test.op]} {shown(test, info)}
        </>
      )}
    </span>
  )
}

/** The conditions of a rule as small tags, so a rule reads at a glance. */
export function ConditionTags({ rows, catalog }: { rows: Row[]; catalog: FieldInfo[] }) {
  if (rows.length === 0)
    return <span className="rounded-lg bg-paper px-2 py-0.5 font-semibold text-ink">anything</span>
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
                {j > 0 && <span className="text-muted">or</span>}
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

const cell = 'py-1.5'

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
  const yesNo = (
    <Select
      fit
      aria-label="Value"
      value={test.value === false ? 'no' : 'yes'}
      onChange={(e) => onChange({ ...test, value: e.target.value === 'yes' })}
      className={cell}
    >
      <option value="yes">Yes</option>
      <option value="no">No</option>
    </Select>
  )
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        fit
        aria-label="What to look at"
        value={custom ? CUSTOM_PREFIX : test.field}
        onChange={(e) => onChange(blank(e.target.value, catalog))}
        className={cell}
      >
        {catalog
          .filter((f) => !f.custom)
          .map((f) => (
            <option key={f.name} value={f.name}>
              {FIELD_LABEL[f.name] ?? f.name}
            </option>
          ))}
        <option value={CUSTOM_PREFIX}>A field of yours</option>
      </Select>
      {custom && (
        <Input
          fit
          aria-label="Name of your field"
          translate="no"
          list="mandatepay-custom-fields"
          value={test.field.slice(CUSTOM_PREFIX.length)}
          onChange={(e) =>
            onChange({
              ...test,
              field: CUSTOM_PREFIX + e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
            })
          }
          placeholder="team"
          className={`${cell} w-36`}
        />
      )}
      {info.ops.length > 1 && (
        <Select
          fit
          aria-label="How to compare"
          value={test.op}
          onChange={(e) => onChange(withOp(test, e.target.value as Op))}
          className={cell}
        >
          {info.ops.map((op) => (
            <option key={op} value={op}>
              {OP_LABEL[op]}
            </option>
          ))}
        </Select>
      )}
      {info.type === 'bool' || test.op === 'exists' || test.op === 'seen_before' ? (
        yesNo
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
                  onChange({
                    ...test,
                    value: on
                      ? list(test.value).filter((v) => v !== value)
                      : [...list(test.value), value],
                  })
                }
                className="pressable rounded-lg border border-line px-2.5 py-1 text-sm font-semibold text-muted hover:border-muted aria-pressed:border-brand-deep aria-pressed:bg-brand-soft aria-pressed:text-brand-deep"
              >
                {choice(value)}
              </button>
            )
          })}
        </span>
      ) : info.type === 'choice' ? (
        <Select
          fit
          aria-label="Value"
          value={String(test.value ?? '')}
          onChange={(e) => onChange({ ...test, value: e.target.value })}
          className={cell}
        >
          {(info.choices ?? []).map((value) => (
            <option key={value} value={value}>
              {choice(value)}
            </option>
          ))}
        </Select>
      ) : (
        <Input
          fit
          aria-label="Value"
          type={info.type === 'text' ? 'text' : 'number'}
          min={info.type === 'text' ? undefined : 0}
          value={many ? list(test.value).join(', ') : String(test.value ?? '')}
          onChange={(e) =>
            onChange({ ...test, value: many ? e.target.value.split(',').map((v) => v.trimStart()) : e.target.value })
          }
          placeholder={many ? 'one, another' : undefined}
          className={`${cell} ${info.type === 'text' ? 'w-56' : 'w-32'}`}
        />
      )}
      <button
        type="button"
        aria-label="Remove this condition"
        title="Remove this condition"
        onClick={onRemove}
        className="pressable grid size-7 place-items-center rounded-full text-muted hover:bg-brand-soft hover:text-brand-deep"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  )
}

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
  const set = (index: number, row: Row | null) =>
    onChange(rows.flatMap((r, i) => (i !== index ? [r] : row ? [row] : [])))
  const first = catalog[0]?.name ?? 'amount'
  const customs = catalog.filter((f) => f.custom)
  return (
    <div className="space-y-2">
      <datalist id="mandatepay-custom-fields">
        {customs.map((f) => (
          <option key={f.name} value={f.name.slice(CUSTOM_PREFIX.length)} />
        ))}
      </datalist>
      {rows.length === 0 && (
        <p className="rounded-lg bg-paper px-3 py-2 text-sm text-muted">
          No condition yet: the rule applies to every request.
        </p>
      )}
      {rows.map((row, i) => (
        <div key={i} className="flex gap-2">
          <span className="w-8 shrink-0 pt-2 text-right text-xs font-bold text-muted uppercase">
            {i > 0 && 'and'}
          </span>
          {isTest(row) ? (
            <TestLine
              test={row}
              catalog={catalog}
              onChange={(next) => set(i, next)}
              onRemove={() => set(i, null)}
            />
          ) : (
            <div className="min-w-0 flex-1 space-y-2 rounded-xl bg-paper p-3">
              <p className="text-xs font-bold text-muted">Any one of these is enough</p>
              {row.any.map((test, j) => (
                <div key={j} className="flex gap-2">
                  <span className="w-6 shrink-0 pt-2 text-right text-xs font-bold text-muted uppercase">
                    {j > 0 && 'or'}
                  </span>
                  <TestLine
                    test={test}
                    catalog={catalog}
                    onChange={(next) => set(i, { any: row.any.map((t, k) => (k === j ? next : t)) })}
                    onRemove={() => {
                      const left = row.any.filter((_, k) => k !== j)
                      set(i, left.length ? { any: left } : null)
                    }}
                  />
                </div>
              ))}
              <TextLink
                onClick={() => set(i, { any: [...row.any, blank(first, catalog)] })}
                className="text-sm"
              >
                <Plus className="size-4" aria-hidden /> Another alternative
              </TextLink>
            </div>
          )}
        </div>
      ))}
      <div className="flex flex-wrap gap-x-5 gap-y-2 pl-10">
        <TextLink onClick={() => onChange([...rows, blank(first, catalog)])} className="text-sm">
          <Plus className="size-4" aria-hidden /> Condition
        </TextLink>
        <TextLink
          onClick={() => onChange([...rows, { any: [blank(first, catalog), blank(first, catalog)] }])}
          className="text-sm"
        >
          <GitBranch className="size-4" aria-hidden /> Group where one is enough
        </TextLink>
      </div>
      {customs.length > 0 && (
        <p className="pl-10 text-xs text-muted">
          Fields your systems already sent:{' '}
          <span translate="no">{customs.map((f) => f.name.slice(CUSTOM_PREFIX.length)).join(', ')}</span>
        </p>
      )}
    </div>
  )
}
