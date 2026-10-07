import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  LayoutTemplate,
  Lock,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { BUILT_IN_AGENTS, agentName, registeredAgents } from './agents'
import { api } from './api'
import { ConditionRows, ConditionTags } from './ConditionEditor'
import {
  BUILT_IN,
  agentsOf,
  bounded,
  suppliedByRequest,
  toMatch,
  toRows,
  type AgentId,
  type FieldInfo,
  type Row,
} from './conditions'
import { tr } from './i18n'
import { AREAS, TEMPLATES, find, lacks, needs, rulesOf, type Area, type Template } from './templates'
import { money, type Tone } from './lib'
import type { AuditEvent, RoutingDoc, RoutingRule } from './types'
import { Button, Input, Pill, Sheet, Tabs, TextLink } from './ui'
import { control } from './styles'

const input = `mt-1 ${control}`
const TIERS = ['standard', 'premium', 'enterprise'] as const

const THEN: Record<RoutingRule['then'], { label: string; hint: string; tone: Tone }> = {
  allow: { label: 'Goes through alone', hint: 'the agent carries on', tone: 'ok' },
  review: { label: 'Needs approval', hint: 'it stops and waits', tone: 'hold' },
  deny: { label: 'Never allowed', hint: 'the agent is told no', tone: 'stop' },
}

const EMPTY: RoutingRule = { name: '', enabled: true, then: 'review', route: [], when: {} }

// What was last loaded, kept between visits to the page: coming back shows the rules at once
// instead of an empty page that fills in a moment later. A fresh copy still replaces it.
let remembered: { doc: RoutingDoc | null; catalog: FieldInfo[] } = { doc: null, catalog: BUILT_IN }

export type RulesPart = 'rules' | 'people' | 'templates' | 'simulate' | 'changes'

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
  agent,
  onAgent,
  onError,
}: {
  events: AuditEvent[]
  // Which of the three views of the rules is on screen; the others keep what was typed.
  part: RulesPart
  onPart: (next: RulesPart) => void
  // The agent whose rules are in focus, or null for all of them.
  agent: AgentId | null
  onAgent: (next: AgentId | null) => void
  onError: (message: string) => void
}) {
  const [doc, setDoc] = useState<RoutingDoc | null>(remembered.doc)
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(false)
  const [draft, setDraft] = useState<RoutingRule>(EMPTY)
  const [observed, setObserved] = useState<Awaited<ReturnType<typeof api.observed>> | null>(null)
  const [sheet, setSheet] = useState('')
  // The rule open in the editor: its place in the list, a new one, or none.
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [mode, setMode] = useState<'form' | 'code'>('form')
  // Which templates the library shows.
  const [area, setArea] = useState<Area | 'all'>('all')
  const [wanted, setWanted] = useState('')
  // The conditions of the rule in the editor, as the lines the form shows.
  const [rows, setRows] = useState<Row[]>([])
  // Groups inside groups: the form cannot show them, so the conditions are left as they are.
  const [deep, setDeep] = useState(false)
  const [catalog, setCatalog] = useState<FieldInfo[]>(remembered.catalog)
  const [imported, setImported] = useState<string | null>(null)

  useEffect(() => {
    api.routing().then(
      (fresh) => {
        remembered = { ...remembered, doc: fresh }
        setDoc(fresh)
      },
      (e: Error) => onError(e.message),
    )
    api.observed().then(setObserved, () => {})
    api.fields().then(
      (answer) => {
        remembered = { ...remembered, catalog: answer.fields }
        setCatalog(answer.fields)
      },
      () => {},
    )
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
      const stored = await api.saveRouting(next)
      remembered = { ...remembered, doc: stored }
      setDoc(stored)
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
    const shape = toRows(rule)
    setRows(shape.rows)
    setDeep(shape.deep)
    setDraft(rule)
    setEditing(target)
    setMode('form')
    onPart('rules')
    document.querySelector('[data-scroll]')?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function fromTemplate(template: Template) {
    // With an agent in focus, the rule is about that agent.
    const rules = rulesOf(template, doc!.groups, tr, agent ?? undefined)
    if (rules.length === 1) return open('new', rules[0])
    // A set goes in whole, each rule only observing, and the list shows them.
    const taken = new Set(doc!.rules.map((r) => r.name))
    const fresh = rules.filter((r) => !taken.has(r.name))
    if (fresh.length && !(await persist({ ...doc!, rules: [...fresh, ...doc!.rules] }))) return
    onPart('rules')
  }

  function move(index: number, by: number) {
    const rules = [...doc!.rules]
    const [rule] = rules.splice(index, 1)
    rules.splice(index + by, 0, rule)
    change({ rules })
  }

  // A rule saved with no step is answered by anyone, once. Opened again it stays that way
  // instead of becoming "the first group".
  const stage = draft.route[0] ?? { group: editing === 'new' ? (doc.groups[0]?.name ?? '') : '', approvals: 1 }
  // A rule that needs approval has at least one step.
  const steps = draft.route.length ? draft.route : [stage]
  const setStep = (index: number, patch: Partial<typeof stage>) =>
    setDraft({ ...draft, route: steps.map((s, i) => (i === index ? { ...s, ...patch } : s)) })
  const used = timesUsed(events)
  const everyAgent = [...BUILT_IN_AGENTS, ...registeredAgents().map((a) => a.id)]
  const shown = find(area, wanted, tr)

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
      : doc.observe_only || rule.observe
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
                <div className="mt-3">
                  {deep ? (
                    <p className="rounded-lg bg-paper px-3 py-2 text-sm text-muted">
                      This rule has groups inside groups, which this form cannot show. Its
                      conditions are kept as they are; change them through the API.
                    </p>
                  ) : (
                    <>
                      <ConditionRows rows={rows} catalog={catalog} onChange={setRows} />
                      {everything && (
                        <p className="mt-2 text-sm font-semibold text-hold">
                          No condition is filled in: this rule is about every request of every agent.
                        </p>
                      )}
                    </>
                  )}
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
                  <p className={`mt-3 text-sm ${unbounded ? 'font-semibold text-hold' : 'text-muted'}`}>
                    An exception needs a kind of action and an amount "up to", on lines that must
                    hold. It never applies to a request that looks manipulated or could not be
                    confirmed with PayPal, nor to a purchase.
                  </p>
                )}
                {selfGranted && (
                  <p className="mt-2 text-sm font-semibold text-stop">
                    An exception cannot depend on a field of yours: whoever sends the request
                    writes it, so the agent could grant itself the exception.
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
                            {(steps.length === 1 || !step.group) && <option value="">Anyone</option>}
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
                            value={step.group ? step.approvals : 1}
                            disabled={!step.group}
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
              State
              <select
                value={!draft.enabled ? 'off' : draft.observe ? 'observe' : 'on'}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    enabled: e.target.value !== 'off',
                    observe: e.target.value === 'observe',
                  })
                }
                className={`${control} w-auto py-1.5`}
              >
                <option value="on">Active</option>
                <option value="observe">Only observing</option>
                <option value="off">Off</option>
              </select>
            </label>
            <span className="ml-auto flex gap-2">
              <Button onClick={() => setEditing(null)}>Cancel</Button>
              <Button
                variant="primary"
                disabled={!draft.name.trim() || unbounded || selfGranted}
                onClick={saveRule}
              >
                {editing === 'new' ? 'Add at the top' : 'Save rule'}
              </Button>
            </span>
          </div>
        </Sheet>
      )}

      {part === 'rules' && editing === null && (
        <section>
          {(doc.unreadable?.length ?? 0) > 0 && (
            <p role="alert" className="mb-4 rounded-2xl bg-stop-soft p-4 text-sm text-stop">
              <strong>
                A saved rule could not be read and was left out:{' '}
                <span translate="no">{doc.unreadable!.join(', ')}</span>.
              </strong>{' '}
              Until the rules are saved again, nothing goes through without a person. Write the
              rule again if you still need it, then save.
              <Button className="mt-3 block" onClick={save}>
                Save the rules as they are
              </Button>
            </p>
          )}
          {doc.observe_only && (
            <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-hold-soft px-4 py-3 text-sm text-hold">
              <Eye className="size-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1">
                Every rule is only observing: they record what they would do and the limits of
                each agent decide.
              </span>
              <Button onClick={() => change({ observe_only: false })}>Let the rules decide</Button>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Tabs
              look="pill"
              label="Which agent"
              value={agent ?? 'all'}
              onChange={(next) => onAgent(next === 'all' ? null : next)}
              options={[
                { id: 'all', label: 'Every agent' },
                ...everyAgent.map((id) => ({ id, label: agentName(id) })),
              ]}
            />
            <span className="ml-auto flex gap-2">
              <Button variant="soft" onClick={() => onPart('templates')}>
                <LayoutTemplate className="size-4" aria-hidden /> Start from a template
                <span translate="no" className="rounded-full bg-sheet px-1.5 text-xs">
                  {TEMPLATES.length}
                </span>
              </Button>
              <Button variant="primary" onClick={() => open('new', EMPTY)}>
                <Plus className="size-4" aria-hidden /> New rule
              </Button>
            </span>
          </div>

          {doc.rules.length === 0 ? (
            <div className="mt-3 rounded-2xl bg-sheet p-5">
              <p className="text-sm text-muted">
                No rule with conditions yet. Start from a template, or write your own.
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {AREAS.map((a) => (
                  <li key={a.id}>
                    <Button
                      variant="soft"
                      onClick={() => {
                        setArea(a.id)
                        onPart('templates')
                      }}
                    >
                      {a.label}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : agent && !doc.rules.some((rule) => agentsOf(rule, everyAgent).includes(agent)) ? (
            <p className="mt-3 rounded-2xl bg-sheet p-5 text-sm text-muted">
              No rule with conditions is about this agent. Only its limits apply to it.
            </p>
          ) : (
            <ol className="mt-3 space-y-2">
              {doc.rules.map((rule, i) => (
                <li
                  key={rule.id ?? rule.name}
                  // The place in the whole list stays: it is the order the rules are tried in.
                  hidden={agent !== null && !agentsOf(rule, everyAgent).includes(agent)}
                  className={`row group rounded-2xl bg-sheet px-5 py-4 ${rule.enabled ? '' : 'opacity-60'}`}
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
                    <ConditionTags rows={toRows(rule).rows} catalog={catalog} />
                    <span className="text-muted">then</span>
                    <Pill tone={THEN[rule.then].tone}>{THEN[rule.then].label}</Pill>
                    {rule.route.map((s) => (
                      <span key={s.group} className="font-semibold" translate="no">
                        {s.group} ×{s.approvals}
                      </span>
                    ))}
                  </div>
                  {/* What is done to a rule stays out of the way until the rule is pointed at. */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1 pl-6">
                    <span className="mr-auto text-xs text-muted">
                      {used[rule.id ?? ''] === undefined
                        ? 'Not used yet'
                        : used[rule.id ?? ''] === 1
                          ? 'Used once'
                          : `Used ${used[rule.id ?? '']} times`}
                    </span>
                    <span className="flex gap-1 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 max-lg:opacity-100">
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
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}

          <div className="mt-5 space-y-2">
            <details className="rounded-2xl bg-sheet px-5 py-3 text-sm">
              <summary className="flex cursor-pointer items-center gap-2 font-semibold text-muted">
                <Lock className="size-4" aria-hidden /> What no rule can undo
              </summary>
              <ul className="mt-2 space-y-1 text-muted">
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
            </details>
            <details className="rounded-2xl bg-sheet px-5 py-3 text-sm">
              <summary className="flex cursor-pointer items-center gap-2 font-semibold text-muted">
                <Eye className="size-4" aria-hidden /> Try every rule without letting any decide
              </summary>
              <label className="mt-2 flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={doc.observe_only ?? false}
                  onChange={(e) => change({ observe_only: e.target.checked })}
                />
                <span className="text-muted">
                  Work out and record what the rules would do, but let only the limits of each
                  agent decide. To try one rule, set its own state to "Only observing" instead.
                </span>
              </label>
              {observed && observed.total > 0 && (
                <div className="mt-3 border-t border-line pt-3">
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
            </details>
          </div>
        </section>
      )}

      {part === 'templates' && (
        <section>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <TextLink onClick={() => onPart('rules')} className="text-sm">
              <ArrowLeft className="size-4" aria-hidden /> All rules
            </TextLink>
            <label className="relative ml-auto">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <Input
                fit
                type="search"
                aria-label="Search the templates"
                placeholder="Search"
                value={wanted}
                // A word is looked for everywhere, not only in the area that was open.
                onChange={(e) => {
                  setWanted(e.target.value)
                  if (e.target.value) setArea('all')
                }}
                className="w-48 pl-9"
              />
            </label>
          </div>
          <p className="mt-3 max-w-prose text-sm text-muted">
            Rules for problems seen before, in the words of who has them. A template only fills in
            the editor, and its rule starts by observing: nothing decides until you say so.
          </p>
          <div className="mt-4">
            <Tabs
              look="pill"
              label="Area"
              value={area}
              onChange={setArea}
              options={[
                { id: 'all' as const, label: 'All', count: TEMPLATES.length },
                ...AREAS.map((a) => ({
                  id: a.id,
                  label: a.label,
                  count: TEMPLATES.filter((x) => x.area === a.id).length,
                })),
              ]}
            />
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((template) => (
              <li key={template.id} className="lift flex flex-col rounded-2xl bg-sheet p-5">
                <h3 className="font-bold text-ink">{template.title}</h3>
                <p className="mt-1 flex-1 text-sm text-muted">{template.text}</p>
                <p className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  {[...new Set(template.rules.map((r) => r.then))].map((then) => (
                    <Pill key={then} tone={THEN[then].tone}>
                      {THEN[then].label}
                    </Pill>
                  ))}
                  {template.rules.some((r) => r.approvals > 1) && (
                    <span className="font-semibold text-muted">Two people</span>
                  )}
                </p>
                {needs(template).length > 0 && (
                  <p className="mt-2 text-xs text-muted">
                    The agent sends:{' '}
                    <span translate="no" className="font-mono text-ink">
                      {needs(template).join(', ')}
                    </span>
                  </p>
                )}
                {lacks(template, doc.groups) != null && (
                  <p className="mt-3 text-xs font-semibold text-hold">
                    It needs a group with <span translate="no">{lacks(template, doc.groups)}</span> people.{' '}
                    <TextLink onClick={() => onPart('people')} className="text-xs">
                      Set up the group
                    </TextLink>
                  </p>
                )}
                <Button
                  className="mt-4 self-start"
                  disabled={lacks(template, doc.groups) != null}
                  onClick={() => fromTemplate(template)}
                >
                  {template.rules.length > 1 ? 'Add these rules, observing' : 'Use this template'}
                </Button>
              </li>
            ))}
            <li className="flex flex-col rounded-2xl border border-dashed border-muted/40 p-5">
              <h3 className="font-bold text-ink">Start from nothing</h3>
              <p className="mt-1 flex-1 text-sm text-muted">
                Write the rule with your own conditions.
              </p>
              <Button className="mt-4 self-start" onClick={() => open('new', EMPTY)}>
                <Plus className="size-4" aria-hidden /> New rule
              </Button>
            </li>
          </ul>
          {shown.length === 0 && (
            <p className="mt-3 text-sm text-muted">No template says that. Try another word.</p>
          )}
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
        className={`sticky bottom-3 items-center gap-3 rounded-2xl bg-sheet px-4 py-3 shadow-overlay ${dirty ? 'enter flex' : 'hidden'}`}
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
