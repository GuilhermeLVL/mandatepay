import { useEffect, useRef, useState } from 'react'
import { api } from '@/core/api'
import { BUILT_IN } from '@/core/conditions'
import { rulesOf, type Area, type Template } from '@/core/templates'
import type { Compared, RoutingDoc, RoutingRule } from '@/core/types'
import { useEvents } from '@/data/live'
import { AssistantHero } from '@/features/assistant/Hero'
import { assistant, useAssistant } from '@/features/assistant/store'
import { keys, queryClient, useFields, useRouting, useRuns } from '@/data/queries'
import { t, tr } from '@/i18n'
import { link, navigate } from '@/shell/route'
import { Async, Button, Card, Note, Page, PageHeader, Section, Tabs, TextLink, toast } from '@/ui'
import { Activate } from './Activate'
import { Audit } from './Audit'
import { Changes } from './Changes'
import { FlowMap } from './FlowMap'
import { EMPTY_RULE, VIEWS, type RulesView } from './model'
import { People } from './People'
import { RuleEditor } from './RuleEditor'
import { WeakerList } from './Review'
import { RuleList } from './RuleList'
import { Templates } from './Templates'
import { TryRequest } from './TryRequest'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

// Addresses the old console used for the same views.
const ALIAS: Record<string, RulesView> = { simulate: 'try' }

type TabId = Exclude<RulesView, 'templates'>

/**
 * The rules with conditions, the people and customers they name, a place to try a request, the
 * changes, and the whole flow as a picture. Edits to the rules and the people change the page
 * and are saved together, from the bar at the bottom.
 */
export function RulesPage({ part }: { part?: string }) {
  const routing = useRouting()
  return (
    <Page>
      <PageHeader
        title={t('rules.title')}
        lead={tr('When a request is like this, do that. Tried from top to bottom; the first that matches decides.')}
      />
      <Async query={routing} isEmpty={() => false}>
        {(stored) => <Editor stored={stored} part={part} />}
      </Async>
    </Page>
  )
}

function Editor({ stored, part }: { stored: RoutingDoc; part?: string }) {
  const events = useEvents()
  const runs = useRuns().data ?? []
  const catalog = useFields().data ?? BUILT_IN
  // What is on the page: the stored rules, plus whatever was changed and not saved yet.
  const [draft, setDraft] = useState<RoutingDoc | null>(null)
  const [saving, setSaving] = useState(false)
  // The rule open in the editor: its place in the list, a new one, or none.
  const [editing, setEditing] = useState<{ at: number | 'new'; rule: RoutingRule } | null>(null)
  const [area, setArea] = useState<Area | 'all'>('all')
  // The rule a person is about to turn on, shown to them first.
  const [activating, setActivating] = useState<RoutingRule | null>(null)
  // What the changes on the page would hold less than the saved rules do.
  const [compared, setCompared] = useState<{ of: RoutingDoc; found: Compared } | null>(null)
  const doc = draft ?? stored
  const dirty = draft !== null
  // An answer about an earlier state of the page says nothing about this one.
  const loosens = compared && compared.of === draft ? compared.found : null

  // The view and the agent in focus come from the address, so the browser's back button, a
  // reload and a link from another page all land on the same place. An address that is not one
  // of the views names an agent, whose rules are shown.
  const named = part ? (ALIAS[part] ?? part) : 'rules'
  const view: RulesView = (VIEWS as readonly string[]).includes(named) ? (named as RulesView) : 'rules'
  const agent = part && view === 'rules' && named !== 'rules' ? part : null

  // Leaving the page with changes that were not saved asks first.
  useEffect(() => {
    if (!dirty && !editing) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, editing])

  // Asked a moment after the last change, and only while there is one to ask about. Rules
  // the server would refuse have nothing to compare: saving says what is wrong with them.
  useEffect(() => {
    if (!draft) return
    let live = true
    const timer = setTimeout(() => {
      api
        .compareRules(draft)
        .then((found) => live && setCompared({ of: draft, found }))
        .catch(() => live && setCompared(null))
    }, 400)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [draft])

  // What the assistant, at the side of the screen, asks of this page: it is told when there
  // are changes it must not save over, and hands over a draft to edit or a rule to show.
  const asked = useAssistant()
  useEffect(() => {
    assistant.setRulesDirty(dirty)
    return () => void assistant.setRulesDirty(false)
  }, [dirty])
  const now = useRef({ stored, dirty })
  useEffect(() => {
    now.current = { stored, dirty }
  })
  useEffect(
    () =>
      assistant.attach({
        edit: (rule) => setEditing({ at: 'new', rule }),
        // A rule is turned on as the server has it, so not while the page holds changes.
        turnOn: (id) => {
          const rule = now.current.stored.rules.find((r) => r.id === id)
          if (rule && !now.current.dirty) setActivating(rule)
        },
      }),
    [],
  )

  const change = (next: Partial<RoutingDoc>) => setDraft({ ...doc, ...next })

  async function persist(next: RoutingDoc, quiet = false): Promise<boolean> {
    setSaving(true)
    try {
      const saved = await api.saveRouting(next)
      queryClient.setQueryData(keys.routing, saved)
      setDraft(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.fields }),
        queryClient.invalidateQueries({ queryKey: keys.observed }),
      ])
      if (!quiet) toast.done(tr('Saved'))
      return true
    } catch (problem) {
      toast.error(problem)
      return false
    } finally {
      setSaving(false)
    }
  }

  const open = (at: number | 'new', rule: RoutingRule) => {
    setEditing({ at, rule })
    if (view !== 'rules') navigate('rules', agent)
    window.scrollTo(0, 0)
  }

  async function saveRule(rule: RoutingRule) {
    if (!editing) return
    // A new rule goes first, where it answers before the others. A draft of the assistant
    // goes last, where it cannot answer in place of a stricter rule.
    const added = rule.origin === 'assistant' ? [...doc.rules, rule] : [rule, ...doc.rules]
    const rules = editing.at === 'new' ? added : doc.rules.map((r, i) => (i === editing.at ? rule : r))
    if (await persist({ ...doc, rules })) setEditing(null)
  }

  async function fromTemplate(template: Template) {
    // With an agent in focus, the rule is about that agent.
    const rules = rulesOf(template, doc.groups, tr, agent ?? undefined)
    if (rules.length === 1) return open('new', rules[0])
    // A set goes in whole, each rule only observing, and the list shows them.
    const taken = new Set(doc.rules.map((r) => r.name))
    const fresh = rules.filter((r) => !taken.has(r.name))
    if (fresh.length && !(await persist({ ...doc, rules: [...fresh, ...doc.rules] }))) return
    navigate('rules', agent)
  }

  /** The rules of a pack go last, each only observing, and are saved at once. */
  async function addPack(rules: RoutingRule[]) {
    if (!(await persist({ ...doc, rules: [...doc.rules, ...rules] }, true))) return
    toast.done(t('packs.added', { count: rules.length }))
    navigate('rules', agent)
  }

  /** A rule the audit proposed goes first in the list, only observing, and is saved at once. */
  async function addObserving(rule: RoutingRule) {
    if (!(await persist({ ...doc, rules: [rule, ...doc.rules] }))) return
    await queryClient.invalidateQueries({ queryKey: keys.findings })
    toast.done(t('audit.added'))
  }

  async function removeRule(index: number) {
    const before = doc
    const without = { ...doc, rules: doc.rules.filter((_, i) => i !== index) }
    const name = tr(before.rules[index].name)
    if (dirty) {
      // Other changes are waiting to be saved, and this one waits with them. It says so.
      setDraft(without)
      toast.undo(t('rules.removed.unsaved', { name }), () => setDraft(before))
      return
    }
    // Nothing else is pending, so the rule is gone as the message says it is.
    if (await persist(without, true)) toast.undo(`${tr('Rule removed:')} ${name}`, () => void persist(before, true))
  }

  const tab: TabId = view === 'templates' ? 'rules' : view

  return (
    <>
      <Tabs
        label={t('rules.title')}
        value={tab}
        // A rule that is open stays open: looking at another tab does not throw it away.
        onChange={(next) => navigate('rules', next === 'rules' ? agent : next)}
        items={[
          { id: 'rules', label: tr('Rules'), count: doc.rules.length },
          { id: 'audit', label: t('rules.tab.audit') },
          { id: 'people', label: tr('People and customers') },
          { id: 'try', label: tr('Try a request') },
          { id: 'changes', label: tr('Changes') },
          { id: 'map', label: t('rules.tab.map') },
        ]}
      >
        {editing && (
          // Kept on the page while another tab is shown, so what was typed is still there.
          <div hidden={view !== 'rules'}>
            <RuleEditor
              key={`${editing.at}:${editing.rule.name}`}
              rule={editing.rule}
              isNew={editing.at === 'new'}
              doc={doc}
              catalog={catalog}
              saving={saving}
              below={editing.at === 'new' ? doc.rules : doc.rules.slice(editing.at + 1)}
              onSave={saveRule}
              onCancel={() => setEditing(null)}
            />
          </div>
        )}
        {editing && view !== 'rules' && (
          <Note tone="hold" action={<TextLink {...link('rules', agent)}>{t('rules.open.back')}</TextLink>}>
            {t('rules.open.note')}
          </Note>
        )}
        {view === 'rules' && !editing && (
          <AssistantHero />
        )}
        {view === 'rules' && !editing && (
            <RuleList
              doc={doc}
              catalog={catalog}
              events={events}
              agent={agent}
              onAgent={(next) => navigate('rules', next)}
              onChange={change}
              onOpen={(i) => open(i, doc.rules[i])}
              onNew={() => open('new', EMPTY_RULE)}
              onTemplates={(next) => {
                setArea(next ?? 'all')
                navigate('rules', 'templates')
              }}
              onDelete={removeRule}
              onSaveAsIs={() => persist(doc)}
              dirty={dirty}
              onActivate={setActivating}
              highlight={asked.highlight}
            />
        )}
        {view === 'templates' && (
          <Templates
            key={area}
            doc={doc}
            runs={runs}
            catalog={catalog}
            blocked={dirty}
            saving={saving}
            initialArea={area}
            onUse={fromTemplate}
            onPack={addPack}
            onNew={() => open('new', EMPTY_RULE)}
          />
        )}
        {view === 'audit' && <Audit catalog={catalog} blocked={dirty} saving={saving} onAdd={addObserving} />}
        {view === 'people' && <People doc={doc} dirty={dirty} onChange={change} onImported={() => setDraft(null)} />}
        {view === 'try' && <TryRequest fields={catalog} />}
        {view === 'changes' && <Changes events={events} />}
        {view === 'map' && (
          <Card className="px-5 py-6 sm:px-8">
            <Section title={t('rules.map.title')} lead={t('rules.map.lead')}>
              <FlowMap runs={runs} events={events} />
            </Section>
          </Card>
        )}
      </Tabs>

      {activating && (
        <Activate
          rule={activating}
          catalog={catalog}
          onClose={() => setActivating(null)}
          onDone={() => {
            setActivating(null)
            void queryClient.invalidateQueries({ queryKey: keys.routing })
            void queryClient.invalidateQueries({ queryKey: keys.observed })
          }}
        />
      )}

      {dirty && !editing && loosens && loosens.count > 0 && (
        <Note tone="stop" title={t('rules.loosens.title', { count: loosens.count, tried: loosens.tried })} live>
          {t('rules.loosens.lead')}
          <WeakerList found={loosens} catalog={catalog} />
        </Note>
      )}

      {dirty && !editing && (
        <div
          role="status"
          className="arrive sticky bottom-20 z-20 flex flex-wrap items-center gap-3 rounded-md border border-line bg-sheet px-4 py-3 shadow-overlay md:bottom-4"
        >
          <span className="min-w-0 flex-1 text-sm font-semibold text-hold">{tr('You have changes that are not saved.')}</span>
          <Button disabled={saving} onClick={() => setDraft(null)}>
            {t('rules.discard')}
          </Button>
          <Button variant="primary" loading={saving} onClick={() => persist(doc)}>
            {tr('Save customers, groups and rules')}
          </Button>
        </div>
      )}
    </>
  )
}
