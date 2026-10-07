import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import { tr } from './i18n'
import { money, type Tone } from './lib'
import type { AuditEvent, RoutingDoc, RoutingRule } from './types'
import { Button, Pill, Sheet, Tabs, TextLink } from './ui'
import { control } from './styles'

const input = `mt-1 ${control}`
const TIERS = ['standard', 'premium', 'enterprise'] as const

const ACTIONS: Record<string, string> = {
  money_out: 'Refund',
  customer_facing: 'Something a customer receives',
  money_in: 'Capturing a payment',
  ledger: 'Changing what a customer owes',
  destructive: 'Cancelling or deleting',
  payment: 'A purchase by the buying agent',
}

const THEN: Record<RoutingRule['then'], { label: string; hint: string; tone: Tone }> = {
  allow: { label: 'Goes through alone', hint: 'the agent carries on', tone: 'ok' },
  review: { label: 'Needs approval', hint: 'it stops and waits', tone: 'hold' },
  deny: { label: 'Never allowed', hint: 'the agent is told no', tone: 'stop' },
}

const EMPTY: RoutingRule = { name: '', enabled: true, then: 'review', route: [], when: {} }

export type RulesPart = 'rules' | 'people' | 'templates' | 'changes'

// Rules for problems seen before, named the way the person who has the problem says it. Each
// one only fills in the editor: nothing is saved until the person saves it.
const TEMPLATES: {
  id: string
  about: string
  title: string
  text: string
  rule: Pick<RoutingRule, 'when' | 'then'>
  approvals?: number
}[] = [
  {
    id: 'big-refund',
    about: 'Refunds',
    title: 'The agent gave back too much money',
    text: 'From an amount you choose, a refund stops and asks a group.',
    rule: { when: { actions: ['money_out'], amount_min: '100' }, then: 'review' },
  },
  {
    id: 'repeat-refund',
    about: 'Abuse',
    title: 'The same customer asks for a refund every week',
    text: 'Counts the refunds a customer got in 30 days and sends the next one to a person.',
    rule: { when: { actions: ['money_out'], refunds_30d_min: 3 }, then: 'review' },
  },
  {
    id: 'steered',
    about: 'Manipulation',
    title: 'The customer message gave orders to the agent',
    text: 'A message with hidden text or instructions always stops for a person.',
    rule: { when: { has_signals: true }, then: 'review' },
  },
  {
    id: 'stranger',
    about: 'Refunds',
    title: 'A refund for someone we do not know',
    text: 'A customer who is not in your directory never gets a refund without a person.',
    rule: { when: { actions: ['money_out'], known_customer: false }, then: 'review' },
  },
  {
    id: 'newcomer',
    about: 'Refunds',
    title: 'New customers get a closer look',
    text: 'In the first months, every refund goes to a group.',
    rule: { when: { actions: ['money_out'], tenure_months_max: 3 }, then: 'review' },
  },
  {
    id: 'big-purchase',
    about: 'Purchases',
    title: 'Large purchases need two people',
    text: 'From an amount you choose, a purchase needs two approvals, even inside the budget.',
    rule: { when: { actions: ['payment'], amount_min: '200' }, then: 'review' },
    approvals: 2,
  },
]

/** How many tasks each rule has decided or, while only observing, would have decided. */
function timesUsed(events: AuditEvent[]): Record<string, number> {
  const seen = new Set<string>()
  const count: Record<string, number> = {}
  for (const e of events) {
    const payload = e.payload as { rule?: { id?: string } }
    const id = e.type === 'rule_applied' || e.type === 'rule_observed' ? payload.rule?.id : undefined
    if (!id || seen.has(`${e.run_id}:${id}`)) continue
    seen.add(`${e.run_id}:${id}`)
    count[id] = (count[id] ?? 0) + 1
  }
  return count
}

/** The conditional rules, the people and customers they name, and rules to start from. */
export function RoutingEditor({
  events,
  part,
  onPart,
  onEditing,
  onError,
}: {
  events: AuditEvent[]
  // Which of the three views of the rules is on screen; the others keep what was typed.
  part: RulesPart
  onPart: (next: RulesPart) => void
  // Tells the page a rule is open, so the rest steps aside.
  onEditing: (open: boolean) => void
  onError: (message: string) => void
}) {
  const [doc, setDoc] = useState<RoutingDoc | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)
  const [draft, setDraft] = useState<RoutingRule>(EMPTY)
  const [observed, setObserved] = useState<Awaited<ReturnType<typeof api.observed>> | null>(null)
  const [sheet, setSheet] = useState('')
  // The rule open in the editor: its place in the list, a new one, or none.
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [mode, setMode] = useState<'form' | 'code'>('form')
  const isOpen = editing !== null && part === 'rules'
  useEffect(() => onEditing(isOpen), [isOpen, onEditing])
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

  async function persist(next: RoutingDoc): Promise<boolean> {
    try {
      setDoc(await api.saveRouting(next))
      setDirty(false)
      setSaved(true)
      return true
    } catch (e) {
      onError((e as Error).message)
      return false
    }
  }
  const save = () => persist(doc!)

  function open(target: number | 'new', rule: RoutingRule) {
    setDraft(rule)
    setEditing(target)
    setMode('form')
    onPart('rules')
    document.querySelector('[data-scroll]')?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function fromTemplate(template: (typeof TEMPLATES)[number]) {
    const group = doc!.groups.find((g) => g.members.length >= (template.approvals ?? 1)) ?? doc!.groups[0]
    const approvals = Math.min(template.approvals ?? 1, Math.max(group?.members.length ?? 1, 1))
    open('new', {
      ...EMPTY,
      ...template.rule,
      // The name is the person's from here on, so it is written in their language.
      name: tr(template.title),
      route: group ? [{ group: group.name, approvals }] : [],
    })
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

  // The rule as the API and the MCP server take it: one entry of `rules`.
  const asSent = {
    ...draft,
    name: draft.name.trim(),
    route: draft.then === 'review' && stage.group ? steps : [],
  }

  async function saveRule() {
    const rules =
      editing === 'new'
        ? [asSent, ...doc!.rules]
        : doc!.rules.map((r, i) => (i === editing ? asSent : r))
    if (await persist({ ...doc!, rules })) setEditing(null)
  }

  const state = (rule: RoutingRule): { label: string; tone: Tone } =>
    !rule.enabled
      ? { label: 'Off', tone: 'neutral' }
      : doc.observe_only
        ? { label: 'Only observing', tone: 'hold' }
        : { label: 'Active', tone: 'ok' }

  return (
    <div className="space-y-5">
      {part === 'rules' && editing !== null && (
        <Sheet className="deal overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 px-6 pt-5 sm:px-7">
            <TextLink onClick={() => setEditing(null)} className="text-sm">
              <ArrowLeft className="size-4" aria-hidden /> All rules
            </TextLink>
            <div className="ml-auto">
              <Tabs
                look="pill"
                label="How to see this rule"
                value={mode}
                onChange={setMode}
                options={[
                  { id: 'form', label: 'Form' },
                  { id: 'code', label: 'Code' },
                ]}
              />
            </div>
          </div>

          {mode === 'code' ? (
            <div className="enter px-6 py-5 sm:px-7">
              <h2 className="text-sm font-bold text-muted">
                The same rule, as the API and the MCP server take it
              </h2>
              <pre
                translate="no"
                className="scroll-thin mt-3 overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-xs leading-relaxed text-white"
              >
                {JSON.stringify(asSent, null, 2)}
              </pre>
              <p className="mt-3 text-sm text-muted">
                One entry of the list of rules sent with PUT /routing, or the arguments of the
                save_rule tool.
              </p>
            </div>
          ) : (
            <div className="enter">
              <div className="px-6 py-5 sm:px-7">
                <input
                  aria-label="Name"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="Refunds over 500 for new customers"
                  className="title w-full bg-transparent text-xl outline-none placeholder:font-semibold placeholder:text-muted/60"
                />
              </div>

              <div className="border-t border-line px-6 py-5 sm:px-7">
                <h2 className="text-sm font-bold text-muted">When</h2>
                <p className="mt-1 text-sm text-muted">
                  Every condition you fill in must hold. One left empty is not checked.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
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
                </div>
              </div>

              <div className="border-t border-line px-6 py-5 sm:px-7">
                <h2 className="text-sm font-bold text-muted">Then</h2>
                <div role="radiogroup" aria-label="Then" className="mt-3 grid gap-2 sm:grid-cols-3">
                  {(Object.keys(THEN) as RoutingRule['then'][]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={draft.then === id}
                      onClick={() => setDraft({ ...draft, then: id })}
                      className="pressable rounded-xl border border-line px-3.5 py-2.5 text-left text-sm font-bold hover:border-muted aria-checked:border-brand-deep aria-checked:bg-brand-soft"
                    >
                      {THEN[id].label}
                      <span className="block text-xs font-normal text-muted">{THEN[id].hint}</span>
                    </button>
                  ))}
                </div>
                {draft.then === 'allow' && (
                  <p className="mt-3 text-sm text-muted">
                    An exception needs a kind of action and an amount up to. It never applies to a
                    request that looks manipulated or could not be confirmed with PayPal, nor to
                    a purchase.
                  </p>
                )}
                {draft.then === 'review' && (
                  <div className="mt-4 space-y-2">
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
                    <TextLink
                      onClick={() => setDraft({ ...draft, route: [...steps, { ...stage }] })}
                      className="text-sm"
                    >
                      <Plus className="size-4" aria-hidden /> Add another step after this one
                    </TextLink>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-line bg-wash px-6 py-4 sm:px-7">
            <label className="flex items-center gap-2 text-sm text-muted">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
              />
              On
            </label>
            <span className="ml-auto flex gap-2">
              <Button onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="primary" disabled={!draft.name.trim()} onClick={saveRule}>
                {editing === 'new' ? 'Add at the top' : 'Save rule'}
              </Button>
            </span>
          </div>
        </Sheet>
      )}

      {part === 'rules' && editing === null && (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-bold text-ink">Rules with conditions</h2>
              <p className="mt-1 max-w-prose text-sm text-muted">
                Tried from top to bottom; the first one that matches decides. When none matches,
                the limits below apply.
              </p>
            </div>
            <span className="flex gap-2">
              <Button onClick={() => onPart('templates')}>Templates</Button>
              <Button variant="primary" onClick={() => open('new', EMPTY)}>
                <Plus className="size-4" aria-hidden /> New rule
              </Button>
            </span>
          </div>

          <label className="mt-4 flex items-start gap-3 rounded-2xl bg-sheet p-4 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={doc.observe_only ?? false}
              onChange={(e) => change({ observe_only: e.target.checked })}
            />
            <span>
              <span className="flex items-center gap-1.5 font-bold text-ink">
                <Eye className="size-4" aria-hidden /> Only observe
              </span>
              <span className="block text-muted">
                Work out and record what these rules would do, but let only the limits below
                decide. Use it to try new rules before they change anything.
              </span>
            </span>
          </label>
          {observed && observed.total > 0 && (
            <div className="mt-2 rounded-2xl bg-sheet p-4 text-sm">
              <p className="font-bold">What the rules would have changed while observing</p>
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

          {doc.rules.length === 0 ? (
            <p className="mt-3 rounded-2xl bg-sheet p-5 text-sm text-muted">
              No rule with conditions yet. Start from a template, or write your own.
            </p>
          ) : (
            <ol className="mt-3 space-y-2">
              {doc.rules.map((rule, i) => (
                <li
                  key={rule.id ?? rule.name}
                  className={`row rounded-2xl bg-sheet px-5 py-4 ${rule.enabled ? '' : 'opacity-60'}`}
                >
                  <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
                    <span translate="no" className="pt-0.5 text-sm font-bold text-muted">
                      {i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => open(i, rule)}
                      className="min-w-0 flex-1 text-left font-bold hover:text-brand-deep"
                    >
                      {rule.name}
                    </button>
                    <Pill tone={state(rule).tone}>{state(rule).label}</Pill>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-6 text-sm">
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
                  <div className="mt-2 flex flex-wrap items-center gap-1 pl-6">
                    <span className="mr-auto text-xs text-muted">
                      {used[rule.id ?? ''] === undefined
                        ? 'Not used yet'
                        : used[rule.id ?? ''] === 1
                          ? 'Used once'
                          : `Used ${used[rule.id ?? '']} times`}
                    </span>
                    <label className="mr-1 flex items-center gap-1.5 text-xs text-muted">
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
                    <IconButton label="Edit rule" onClick={() => open(i, rule)}>
                      <Pencil className="size-4" aria-hidden />
                    </IconButton>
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
                </li>
              ))}
            </ol>
          )}

          <div className="mt-6">
            <h2 className="flex items-center gap-2 text-sm font-bold text-muted">
              <Lock className="size-4" aria-hidden /> What no rule can undo
            </h2>
            <ul className="mt-2 space-y-1 rounded-2xl bg-sheet p-4 text-sm text-muted">
              <li>A rule never lifts a block set by the limits.</li>
              <li>
                "Goes through alone" never applies to a request that looks manipulated or could
                not be confirmed with PayPal.
              </li>
              <li>
                The buying agent never spends beyond the signed budget: a rule can only add a
                stop to a purchase.
              </li>
            </ul>
          </div>
        </section>
      )}

      {part === 'templates' && (
        <section>
          <p className="max-w-prose text-sm text-muted">
            Rules for problems seen before. A template only fills in the editor: you change what
            you want, and nothing applies until you save it.
          </p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TEMPLATES.map((template) => (
              <li key={template.id} className="lift flex flex-col rounded-2xl bg-sheet p-5">
                <span className="eyebrow text-brand">{template.about}</span>
                <h3 className="mt-2 font-bold text-ink">{template.title}</h3>
                <p className="mt-1 flex-1 text-sm text-muted">{template.text}</p>
                <Button className="mt-4 self-start" onClick={() => fromTemplate(template)}>
                  Use this template
                </Button>
              </li>
            ))}
            <li className="flex flex-col rounded-2xl border border-dashed border-muted/40 p-5">
              <span className="eyebrow">Blank</span>
              <h3 className="mt-2 font-bold text-ink">Start from nothing</h3>
              <p className="mt-1 flex-1 text-sm text-muted">
                Write the rule with your own conditions.
              </p>
              <Button className="mt-4 self-start" onClick={() => open('new', EMPTY)}>
                <Plus className="size-4" aria-hidden /> New rule
              </Button>
            </li>
          </ul>
        </section>
      )}

      <div>
        <Sheet className={part === 'people' ? 'p-5' : 'hidden'}>
          <h2 className="font-bold text-ink">Groups</h2>
          <p className="mt-1 text-sm text-muted">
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

        <Sheet className={part === 'people' ? 'mt-4 p-5' : 'hidden'}>
          <h2 className="font-bold text-ink">Customers</h2>
          <p className="mt-1 text-sm text-muted">
            Who is on the other side. Matched by the email PayPal reports, never by what a
            message claims.
          </p>
          <ul className="mt-3 space-y-3">
            {doc.customers.map((c, i) => {
              const set = (patch: Partial<typeof c>) =>
                change({ customers: doc.customers.map((x, j) => (j === i ? { ...x, ...patch } : x)) })
              return (
                <li key={i} className="grid grid-cols-2 gap-2 rounded-lg border border-line p-3">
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
          <details className="mt-4 rounded-lg bg-paper p-3">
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
        className={`sticky bottom-3 items-center gap-3 rounded-2xl bg-sheet px-4 py-3 shadow-overlay ${dirty || saved ? 'enter flex' : 'hidden'}`}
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
      <span key={key} className="rounded-lg bg-paper px-2 py-0.5 font-semibold text-ink">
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
