import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import { money, type Tone } from './lib'
import type { AuditEvent, RoutingDoc, RoutingRule } from './types'
import { Button, Pill, Segmented, Sheet } from './ui'

const input = 'mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm text-ink'
const TIERS = ['standard', 'premium', 'enterprise'] as const

const ACTIONS: Record<string, string> = {
  money_out: 'Refund',
  customer_facing: 'Something a customer receives',
  money_in: 'Capturing a payment',
  ledger: 'Changing what a customer owes',
  destructive: 'Cancelling or deleting',
}

const THEN: Record<RoutingRule['then'], { label: string; tone: Tone }> = {
  allow: { label: 'Goes through alone', tone: 'ok' },
  review: { label: 'Needs approval', tone: 'hold' },
  deny: { label: 'Never allowed', tone: 'stop' },
}

const EMPTY: RoutingRule = { name: '', enabled: true, then: 'review', route: [], when: {} }

/** Customers, groups of people who decide, and the conditional rules that connect them. */
/** How many tasks each rule has decided or, while only observing, would have decided. */
function timesUsed(events: AuditEvent[]): Record<string, number> {
  const seen = new Set<string>()
  const count: Record<string, number> = {}
  for (const e of events) {
    const payload = e.payload as { rule?: { id?: string }; routing?: { rule?: { id?: string } } }
    const id = payload.routing?.rule?.id ?? (e.type === 'rule_observed' ? payload.rule?.id : undefined)
    if (!id || seen.has(`${e.run_id}:${id}`)) continue
    seen.add(`${e.run_id}:${id}`)
    count[id] = (count[id] ?? 0) + 1
  }
  return count
}

export function RoutingEditor({
  events,
  onError,
}: {
  events: AuditEvent[]
  onError: (message: string) => void
}) {
  const [doc, setDoc] = useState<RoutingDoc | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)
  const [draft, setDraft] = useState<RoutingRule>(EMPTY)
  const [observed, setObserved] = useState<Awaited<ReturnType<typeof api.observed>> | null>(null)
  const [sheet, setSheet] = useState('')
  // One subject on screen at a time; the others keep what was typed in them.
  const [part, setPart] = useState<'rules' | 'groups' | 'customers'>('rules')
  const [imported, setImported] = useState<string | null>(null)

  useEffect(() => {
    api.routing().then(setDoc, (e: Error) => onError(e.message))
    api.observed().then(setObserved, () => {})
  }, [onError])

  async function importSheet() {
    try {
      const result = await api.importCustomers(sheet)
      setDoc(await api.routing())
      setDirty(false)
      setSheet('')
      setImported(`${result.imported} / ${result.errors.length}`)
    } catch (e) {
      onError((e as Error).message)
    }
  }

  if (!doc) return <Sheet className="p-5 text-sm text-muted">Loading.</Sheet>

  function change(next: Partial<RoutingDoc>) {
    setDoc({ ...doc!, ...next })
    setDirty(true)
    setSaved(false)
  }

  async function save() {
    try {
      setDoc(await api.saveRouting(doc!))
      setDirty(false)
      setSaved(true)
    } catch (e) {
      onError((e as Error).message)
    }
  }

  function move(index: number, by: number) {
    const rules = [...doc!.rules]
    const [rule] = rules.splice(index, 1)
    rules.splice(index + by, 0, rule)
    change({ rules })
  }

  const when = draft.when
  const setWhen = (patch: Partial<RoutingRule['when']>) =>
    setDraft({ ...draft, when: { ...when, ...patch } })
  const stage = draft.route[0] ?? { group: doc.groups[0]?.name ?? '', approvals: 1 }
  // A rule that needs approval has at least one step.
  const steps = draft.route.length ? draft.route : [stage]
  const setStep = (index: number, patch: Partial<typeof stage>) =>
    setDraft({ ...draft, route: steps.map((s, i) => (i === index ? { ...s, ...patch } : s)) })
  const number = (value: string) => (value === '' ? null : Number(value))
  const used = timesUsed(events)
  const flag = (value: string) => (value === '' ? null : value === 'yes')

  return (
    <div className="space-y-5">
      <Segmented
        label="Who decides"
        value={part}
        onChange={setPart}
        options={[
          { id: 'rules', label: `Conditional rules (${doc.rules.length})` },
          { id: 'groups', label: `Groups (${doc.groups.length})` },
          { id: 'customers', label: `Customers (${doc.customers.length})` },
        ]}
      />
      <Sheet className={part === 'rules' ? 'p-5' : 'hidden'}>
        <p className="max-w-[75ch] text-sm text-muted">
          Tried from top to bottom; the first one that matches decides. When none matches, the
          limits above apply. A rule never lifts a block, and "goes through alone" does not
          apply to a request that looks manipulated or could not be confirmed with PayPal.
        </p>
        <label className="mt-4 flex items-start gap-2 rounded-xl bg-paper p-3 text-sm">
          <input
            type="checkbox"
            className="mt-1"
            checked={doc.observe_only ?? false}
            onChange={(e) => change({ observe_only: e.target.checked })}
          />
          <span>
            <span className="font-semibold text-ink">Only observe</span>
            <span className="block text-muted">
              Work out and record what these rules would do, but let only the limits above
              decide. Use it to try new rules before they change anything.
            </span>
          </span>
        </label>
        {observed && observed.total > 0 && (
          <div className="mt-3 rounded-xl border border-line p-3 text-sm">
            <p className="font-semibold">What the rules would have changed while observing</p>
            <ul className="mt-1 space-y-0.5">
              {observed.by_rule.map((row) => (
                <li key={row.rule} className="flex justify-between gap-4">
                  <span translate="no">{row.rule}</span>
                  <span className="font-semibold">{row.count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ol className="mt-4 space-y-2">
          {doc.rules.map((rule, i) => (
            <li
              key={rule.id ?? rule.name}
              className={`rounded-xl border border-line p-3 ${rule.enabled ? '' : 'opacity-60'}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-deep">
                  {i + 1}
                </span>
                <p className="min-w-0 font-semibold">{rule.name}</p>
                <span className="mr-auto flex flex-wrap items-center gap-2">
                  <Pill tone={!rule.enabled ? 'neutral' : doc.observe_only ? 'hold' : 'ok'}>
                    {!rule.enabled ? 'Off' : doc.observe_only ? 'Only observing' : 'Active'}
                  </Pill>
                  <span className="text-xs text-muted">
                    {used[rule.id ?? ''] === undefined
                      ? 'Not used yet'
                      : used[rule.id ?? ''] === 1
                        ? 'Used once'
                        : `Used ${used[rule.id ?? '']} times`}
                  </span>
                </span>
                <label className="flex items-center gap-1.5 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(e) =>
                      change({
                        rules: doc.rules.map((r, j) =>
                          j === i ? { ...r, enabled: e.target.checked } : r,
                        ),
                      })
                    }
                  />
                  On
                </label>
                <IconButton label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp className="size-4" aria-hidden />
                </IconButton>
                <IconButton
                  label="Move down"
                  disabled={i === doc.rules.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown className="size-4" aria-hidden />
                </IconButton>
                <IconButton
                  label="Delete rule"
                  onClick={() => change({ rules: doc.rules.filter((_, j) => j !== i) })}
                >
                  <Trash2 className="size-4" aria-hidden />
                </IconButton>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-muted">When</span>
                <Conditions rule={rule} />
                <span className="text-muted">then</span>
                <Pill tone={THEN[rule.then].tone}>{THEN[rule.then].label}</Pill>
                {rule.route.map((s) => (
                  <span key={s.group} className="font-semibold" translate="no">
                    {s.group} ×{s.approvals}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>

        <details className="mt-4 rounded-xl bg-paper p-4">
          <summary className="cursor-pointer text-sm font-semibold text-brand-deep">
            Add a rule
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="text-sm text-muted sm:col-span-3">
              Name
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Refunds over 500 for new customers"
                className={input}
              />
            </label>
            <label className="text-sm text-muted">
              Kind of action
              <select
                value={when.actions?.[0] ?? ''}
                onChange={(e) => setWhen({ actions: e.target.value ? [e.target.value] : null })}
                className={input}
              >
                <option value="">Any</option>
                {Object.entries(ACTIONS).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm text-muted">
              Amount from
              <input
                type="number"
                min="0"
                value={when.amount_min ?? ''}
                onChange={(e) => setWhen({ amount_min: e.target.value || null })}
                className={input}
              />
            </label>
            <label className="text-sm text-muted">
              Amount up to
              <input
                type="number"
                min="0"
                value={when.amount_max ?? ''}
                onChange={(e) => setWhen({ amount_max: e.target.value || null })}
                className={input}
              />
            </label>
            <label className="text-sm text-muted">
              Customer category
              <select
                value={when.tiers?.[0] ?? ''}
                onChange={(e) => setWhen({ tiers: e.target.value ? [e.target.value] : null })}
                className={input}
              >
                <option value="">Any</option>
                {TIERS.map((tier) => (
                  <option key={tier} value={tier} translate="no">
                    {tier}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm text-muted">
              Customer for at least (months)
              <input
                type="number"
                min="0"
                value={when.tenure_months_min ?? ''}
                onChange={(e) => setWhen({ tenure_months_min: number(e.target.value) })}
                className={input}
              />
            </label>
            <label className="text-sm text-muted">
              Customer for at most (months)
              <input
                type="number"
                min="0"
                value={when.tenure_months_max ?? ''}
                onChange={(e) => setWhen({ tenure_months_max: number(e.target.value) })}
                className={input}
              />
            </label>
            <label className="text-sm text-muted">
              In the customer directory
              <select
                value={when.known_customer == null ? '' : when.known_customer ? 'yes' : 'no'}
                onChange={(e) => setWhen({ known_customer: flag(e.target.value) })}
                className={input}
              >
                <option value="">Either</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </label>
            <label className="text-sm text-muted">
              Refunds in the last 30 days, at least
              <input
                type="number"
                min="0"
                value={when.refunds_30d_min ?? ''}
                onChange={(e) => setWhen({ refunds_30d_min: number(e.target.value) })}
                className={input}
              />
            </label>
            <label className="text-sm text-muted">
              Message looks manipulated
              <select
                value={when.has_signals == null ? '' : when.has_signals ? 'yes' : 'no'}
                onChange={(e) => setWhen({ has_signals: flag(e.target.value) })}
                className={input}
              >
                <option value="">Either</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </label>
            <label className="text-sm text-muted">
              Then
              <select
                value={draft.then}
                onChange={(e) =>
                  setDraft({ ...draft, then: e.target.value as RoutingRule['then'] })
                }
                className={input}
              >
                {Object.entries(THEN).map(([id, t]) => (
                  <option key={id} value={id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            {draft.then === 'review' && (
              <div className="space-y-2 sm:col-span-3">
                <p className="text-sm text-muted">Who has to approve, in this order</p>
                {steps.map((step, i) => (
                  <div key={i} className="flex flex-wrap items-end gap-2">
                    <label className="text-sm text-muted">
                      Approved by the group
                      <select
                        value={step.group}
                        onChange={(e) => setStep(i, { group: e.target.value })}
                        className={input}
                        translate="no"
                      >
                        {doc.groups.map((g) => (
                          <option key={g.name}>{g.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm text-muted">
                      How many different people
                      <input
                        type="number"
                        min="1"
                        max="5"
                        value={step.approvals}
                        onChange={(e) => setStep(i, { approvals: Number(e.target.value) || 1 })}
                        className={input}
                      />
                    </label>
                    {steps.length > 1 && (
                      <IconButton
                        label="Remove this step"
                        onClick={() => setDraft({ ...draft, route: steps.filter((_, j) => j !== i) })}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </IconButton>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, route: [...steps, { ...stage }] })}
                  className="text-xs font-semibold text-brand hover:text-brand-deep"
                >
                  Add another step after this one
                </button>
              </div>
            )}
            <div className="sm:col-span-3">
              <Button
                disabled={!draft.name.trim()}
                onClick={() => {
                  const route = draft.then === 'review' && stage.group ? steps : []
                  change({ rules: [{ ...draft, name: draft.name.trim(), route }, ...doc.rules] })
                  setDraft(EMPTY)
                }}
              >
                <Plus className="size-4" aria-hidden /> Add at the top
              </Button>
            </div>
          </div>
        </details>
      </Sheet>

      <div>
        <Sheet className={part === 'groups' ? 'p-5' : 'hidden'}>
          <p className="text-sm text-muted">
            People who decide on a subject. Members are approver names, separated by commas.
          </p>
          <ul className="mt-3 space-y-2">
            {doc.groups.map((group, i) => (
              <li key={i} className="grid grid-cols-[8rem_1fr_auto] items-center gap-2">
                <input
                  aria-label="Group name"
                  value={group.name}
                  onChange={(e) =>
                    change({
                      groups: doc.groups.map((g, j) => (j === i ? { ...g, name: e.target.value } : g)),
                    })
                  }
                  className={input}
                />
                <input
                  aria-label="Members"
                  value={group.members.join(', ')}
                  onChange={(e) =>
                    change({
                      groups: doc.groups.map((g, j) =>
                        j === i
                          ? { ...g, members: e.target.value.split(',').map((m) => m.trim()).filter(Boolean) }
                          : g,
                      ),
                    })
                  }
                  className={input}
                />
                <IconButton
                  label="Delete group"
                  onClick={() => change({ groups: doc.groups.filter((_, j) => j !== i) })}
                >
                  <Trash2 className="size-4" aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
          <Button
            className="mt-3 py-1.5"
            onClick={() => change({ groups: [...doc.groups, { name: `Group ${doc.groups.length + 1}`, members: [] }] })}
          >
            <Plus className="size-4" aria-hidden /> Add a group
          </Button>
        </Sheet>

        <Sheet className={part === 'customers' ? 'p-5' : 'hidden'}>
          <p className="text-sm text-muted">
            Who is on the other side. Matched by the email PayPal reports, never by what a
            message claims.
          </p>
          <ul className="mt-3 space-y-3">
            {doc.customers.map((c, i) => {
              const set = (patch: Partial<typeof c>) =>
                change({ customers: doc.customers.map((x, j) => (j === i ? { ...x, ...patch } : x)) })
              return (
                <li key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-line p-3">
                  <input
                    aria-label="Email"
                    type="email"
                    value={c.email}
                    onChange={(e) => set({ email: e.target.value })}
                    className={`${input} col-span-2`}
                  />
                  <input
                    aria-label="Name"
                    value={c.name}
                    placeholder="Name"
                    onChange={(e) => set({ name: e.target.value })}
                    className={input}
                  />
                  <select
                    aria-label="Customer category"
                    value={c.tier}
                    onChange={(e) => set({ tier: e.target.value })}
                    className={input}
                    translate="no"
                  >
                    {TIERS.map((tier) => (
                      <option key={tier}>{tier}</option>
                    ))}
                  </select>
                  <label className="text-xs text-muted">
                    Customer since
                    <input
                      type="date"
                      value={c.since ?? ''}
                      onChange={(e) => set({ since: e.target.value || null })}
                      className={input}
                    />
                  </label>
                  <label className="text-xs text-muted">
                    Paid so far ({money(c.lifetime_value || 0)})
                    <input
                      type="number"
                      min="0"
                      value={c.lifetime_value}
                      onChange={(e) => set({ lifetime_value: e.target.value || '0' })}
                      className={input}
                    />
                  </label>
                  <button
                    onClick={() => change({ customers: doc.customers.filter((_, j) => j !== i) })}
                    className="col-span-2 justify-self-end text-xs font-semibold text-stop hover:underline"
                  >
                    Remove this customer
                  </button>
                </li>
              )
            })}
          </ul>
          <Button
            className="mt-3 py-1.5"
            onClick={() =>
              change({
                customers: [
                  ...doc.customers,
                  { email: 'new@customer.example', name: '', tier: 'standard', since: null, lifetime_value: '0' },
                ],
              })
            }
          >
            <Plus className="size-4" aria-hidden /> Add a customer
          </Button>
          <details className="mt-4 rounded-xl bg-paper p-3">
            <summary className="cursor-pointer text-sm font-semibold text-brand-deep">
              Import many from a spreadsheet
            </summary>
            <p className="mt-2 text-xs text-muted">
              Paste CSV with this header. A customer whose email is already here is replaced.
              Save any other change first: importing reloads this page's list.
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-ink p-2 text-xs text-white">
              {'email,name,tier,since,lifetime_value'}
            </pre>
            <textarea
              aria-label="CSV with customers"
              rows={4}
              value={sheet}
              onChange={(e) => setSheet(e.target.value)}
              className={input}
            />
            <div className="mt-2 flex items-center gap-3">
              <Button className="py-1.5" disabled={!sheet.trim()} onClick={importSheet}>
                Import
              </Button>
              {imported && (
                <span className="text-xs text-muted">Imported / lines skipped: {imported}</span>
              )}
            </div>
          </details>
        </Sheet>
      </div>

      <div
        className={`sticky bottom-3 items-center gap-3 rounded-full border border-line bg-sheet px-4 py-2 shadow-lg ${dirty || saved ? 'enter flex' : 'hidden'}`}
      >
        <Button variant="primary" disabled={!dirty} onClick={save}>
          Save customers, groups and rules
        </Button>
        {saved && <span className="text-sm font-semibold text-mint">Saved</span>}
        {dirty && <span className="text-sm text-hold">You have changes that are not saved.</span>}
      </div>
    </div>
  )
}

function IconButton({
  label,
  children,
  ...props
}: {
  label: string
  children: ReactNode
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      {...props}
      aria-label={label}
      title={label}
      className="pressable grid size-7 place-items-center rounded-full text-muted hover:bg-brand-soft hover:text-brand-deep disabled:opacity-30"
    >
      {children}
    </button>
  )
}

/** The conditions of a rule as small tags, so a rule reads at a glance. */
function Conditions({ rule }: { rule: RoutingRule }) {
  const w = rule.when
  const tags: ReactNode[] = []
  const tag = (key: string, body: ReactNode) =>
    tags.push(
      <span key={key} className="rounded-full bg-paper px-2 py-0.5 font-semibold text-ink">
        {body}
      </span>,
    )
  if (w.actions?.length) tag('a', ACTIONS[w.actions[0]] ?? w.actions[0])
  if (w.amount_min != null) tag('min', <>from {money(w.amount_min)}</>)
  if (w.amount_max != null) tag('max', <>up to {money(w.amount_max)}</>)
  if (w.tiers?.length) tag('t', <span translate="no">{w.tiers.join(', ')}</span>)
  if (w.tenure_months_min != null) tag('tmin', <>customer for {w.tenure_months_min}+ months</>)
  if (w.tenure_months_max != null)
    tag('tmax', <>customer for at most {w.tenure_months_max} months</>)
  if (w.known_customer != null)
    tag('k', w.known_customer ? 'in the directory' : 'not in the directory')
  if (w.refunds_30d_min != null) tag('r', <>{w.refunds_30d_min}+ refunds in 30 days</>)
  if (w.has_signals != null)
    tag('s', w.has_signals ? 'message looks manipulated' : 'message looks clean')
  if (tags.length === 0) tag('any', 'anything')
  return <>{tags}</>
}
