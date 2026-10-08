import { ChevronRight, Plus, SearchX } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { BUILT_IN_AGENTS } from '@/core/agents'
import { api } from '@/core/api'
import { money } from '@/core/lib'
import { RECIPES, templatesOf } from '@/core/recipes'
import type { AgentInfo, Run } from '@/core/types'
import { keys, queryClient, useAgents, useMandates, useRuns, useToolkit } from '@/data/queries'
import { t, tr } from '@/i18n'
import { link, navigate } from '@/shell/route'
import {
  Button,
  Card,
  Dialog,
  EmptyState,
  Field,
  Input,
  Page,
  PageHeader,
  Section,
  Skeleton,
  Tabs,
  toast,
} from '@/ui'
import { Budget } from './Budget'
import { Connect } from './Connect'
import { AloneLimit, MissingRules, OwnConnect, OwnTest, RecipePage, RemoveAgent } from './OwnAgent'
import { OWN_ABOUT, OWN_ICON, WHO, isShipped, recipeOf, runsOf, tally, type Shipped } from './model'
import { RulesAbout, Tally } from './shared'
import { SupportLimits } from './SupportLimits'
import { TestTab } from './TestTab'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

const SLUG = /^[a-z0-9_]{1,40}$/

/** One agent in the list: who it is, what it may do alone, how much it asked. */
function AgentRow({
  id,
  icon: Icon,
  name,
  about,
  line,
  runs,
}: {
  id: string
  icon: typeof OWN_ICON
  name: ReactNode
  about: string
  line: ReactNode
  runs: Run[]
}) {
  const count = tally(runs)
  return (
    <li>
      <a {...link('agents', id)} className="pressable -mx-3 flex items-center gap-4 rounded-md px-3 py-4 hover:bg-wash">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
          <Icon className="size-4.5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold wrap-anywhere">{name}</span>
          <span className="block text-sm text-muted">{about}</span>
          <span className="mt-1 block text-sm">{line}</span>
        </span>
        <span className="shrink-0 text-right text-sm text-muted">
          <span className="block">
            <strong translate="no" className="figure text-lg text-ink">
              {count.total}
            </strong>{' '}
            {t(count.total === 1 ? 'agents.requests.one' : 'agents.requests.other')}
          </span>
          {count.waiting > 0 && (
            <span className="font-semibold text-hold">
              <span translate="no">{count.waiting}</span> {tr('waiting')}
            </span>
          )}
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted max-sm:hidden" aria-hidden />
      </a>
    </li>
  )
}

const Amount = ({ children }: { children: string }) => <strong translate="no">{children}</strong>

/** A blank agent: a name and the id it sends in its requests. */
function NewAgent({ taken, onClose }: { taken: Set<string>; onClose: () => void }) {
  const [name, setName] = useState('')
  const [id, setId] = useState('')
  const [busy, setBusy] = useState(false)
  const free = SLUG.test(id) && !taken.has(id) && !isShipped(id)

  async function create(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      await api.saveAgent(id, { name: name.trim(), alone_below: null, currency: 'USD' })
      await queryClient.invalidateQueries({ queryKey: keys.agents })
      onClose()
      navigate('agents', id)
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={create} className="flex flex-col gap-4">
      <Field label={tr('Name')}>
        <Input
          value={name}
          maxLength={80}
          placeholder={tr('Refunds agent, Europe')}
          onChange={(e) => {
            setName(e.target.value)
            // The id follows the name until someone writes one by hand.
            setId(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40))
          }}
        />
      </Field>
      <Field
        label={tr('Its id in requests')}
        hint={tr('Lowercase letters, digits and underscores, up to 40.')}
        error={id && !free ? t('agents.id.taken') : undefined}
      >
        <Input translate="no" value={id} maxLength={40} onChange={(e) => setId(e.target.value)} className="font-mono" />
      </Field>
      <Button variant="primary" type="submit" loading={busy} disabled={!name.trim() || !free} className="self-start">
        <Plus className="size-4" aria-hidden /> {tr('Add')}
      </Button>
    </form>
  )
}

/** The agents this server stands in front of. One opens on a page of its own. */
function AgentsList() {
  const runs = useRuns().data ?? []
  const agents = useAgents()
  const mandates = useMandates().data
  const policy = useToolkit().data?.policy
  const [adding, setAdding] = useState(false)
  const mandate = mandates?.find((m) => !m.revoked)
  const own = agents.data ?? []
  const have = new Set(own.map((a) => a.id))

  const line: Record<Shipped, ReactNode> = {
    support: policy ? (
      <>
        {tr('Refunds up to')} <Amount>{money(policy.auto_refund_below, policy.currency)}</Amount> {tr('on its own')}
      </>
    ) : null,
    buyer: mandate ? (
      <>
        {tr('Pays up to')} <Amount>{money(mandate.auto_approve_below, mandate.currency)}</Amount> {tr('on its own')}
      </>
    ) : mandates ? (
      tr('No signed budget: it cannot pay anything.')
    ) : null,
  }
  const alone = (a: AgentInfo) =>
    Number(a.alone_below) > 0 ? (
      <>
        {tr('Goes through alone up to')} <Amount>{money(a.alone_below!, a.currency)}</Amount>
      </>
    ) : (
      tr('Every request with money waits for a person.')
    )

  return (
    <Page>
      <PageHeader
        title={t('agents.title')}
        lead={tr('Each agent with what it may do on its own. This server stands between the agent and PayPal.')}
      />

      <Card className="px-5 py-2 sm:px-6">
        <ul className="divide-y divide-line">
          {BUILT_IN_AGENTS.map((id) => (
            <AgentRow
              key={id}
              id={id}
              icon={WHO[id].icon}
              name={tr(WHO[id].name)}
              about={tr(WHO[id].about)}
              line={line[id]}
              runs={runsOf(runs, id)}
            />
          ))}
          {own.map((a) => (
            <AgentRow
              key={a.id}
              id={a.id}
              icon={OWN_ICON}
              name={<span translate="no">{a.name}</span>}
              about={tr(recipeOf(a.id)?.does ?? OWN_ABOUT)}
              line={alone(a)}
              runs={runsOf(runs, a.id)}
            />
          ))}
        </ul>
      </Card>

      <Card className="px-5 py-6 sm:px-8">
        <Section
          title={tr('Add an agent')}
          lead={tr('An agent of yours asks this server before it acts: it says what it wants to do, and gets yes, no or wait. Each of these comes with the rules for the problems of its work.')}
          action={
            <Button onClick={() => setAdding(true)}>
              <Plus className="size-4" aria-hidden /> {tr('An agent for something else')}
            </Button>
          }
        >
          <ul className="grid gap-3 *:min-w-0 sm:grid-cols-2">
            {RECIPES.filter((r) => !have.has(r.id)).map((r) => (
              <li key={r.id}>
                <a
                  {...link('agents', r.id)}
                  className="pressable flex h-full flex-col rounded-md border border-line p-4 hover:border-muted"
                >
                  <span className="font-bold">{tr(r.name)}</span>
                  <span className="mt-1 flex-1 text-sm text-muted">{tr(r.does)}</span>
                  <span className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
                    <span>{tr(r.who)}</span>
                    <span className="whitespace-nowrap">
                      <span translate="no">{templatesOf(r).length}</span> {tr(templatesOf(r).length === 1 ? 'rule' : 'rules')}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      </Card>

      <Card className="px-5 py-6 sm:px-8">
        <Section title={tr('How agents work here')}>
          <ul className="flex max-w-prose list-disc flex-col gap-1 pl-5 text-sm text-muted">
            <li>
              {tr('Each agent works on its own. It asks before it acts; the rules answer, then its own limits, then a person if it comes to that.')}
            </li>
            <li>
              {tr('Agents never call each other. Two are connected when one request says it comes after another: purchasing places the order, accounts payable pays its invoice.')}
            </li>
            <li>
              {tr('The same rules stand in front of all of them, in one order. A rule can be about one agent or about every agent.')}
            </li>
          </ul>
        </Section>
      </Card>

      <Dialog open={adding} onClose={() => setAdding(false)} title={tr('An agent for something else')} size="sm">
        <NewAgent taken={have} onClose={() => setAdding(false)} />
      </Dialog>
    </Page>
  )
}

type View = 'overview' | 'test' | 'connect'

/** Everything about one agent: what it did and may do alone, a way to test it, how it connects. */
function AgentPage({ id, view }: { id: string; view: View }) {
  const runs = runsOf(useRuns().data ?? [], id)
  const agents = useAgents()
  const toolkit = useToolkit().data
  const own = agents.data?.find((a) => a.id === id)
  const recipe = recipeOf(id)

  if (!isShipped(id) && !own) {
    if (agents.isPending) {
      return (
        <Page>
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-48" />
        </Page>
      )
    }
    // A kind of agent that is not here yet opens as what it would bring.
    if (recipe) return <RecipePage recipe={recipe} />
    return (
      <Page>
        <PageHeader back={{ ...link('agents'), label: tr('All agents') }} title={t('agents.missing.title')} />
        <Card>
          <EmptyState icon={<SearchX className="size-5" aria-hidden />} title={t('agents.missing.title')}>
            {t('agents.missing.body')}
          </EmptyState>
        </Card>
      </Page>
    )
  }

  const Icon = isShipped(id) ? WHO[id].icon : OWN_ICON
  const name = isShipped(id) ? tr(WHO[id].name) : <span translate="no">{own!.name}</span>
  const about = isShipped(id) ? tr(WHO[id].about) : tr(recipe?.does ?? OWN_ABOUT)

  return (
    <Page>
      <PageHeader
        back={{ ...link('agents'), label: tr('All agents') }}
        title={
          <span className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
              <Icon className="size-4.5" aria-hidden />
            </span>
            <span className="min-w-0 wrap-anywhere">{name}</span>
          </span>
        }
        lead={about}
      />
      <Tabs
        label={t('agents.views')}
        value={view}
        onChange={(next) => navigate('agents', id, next === 'overview' ? null : next)}
        items={[
          { id: 'overview', label: t('agents.view.overview') },
          { id: 'test', label: t('agents.view.test') },
          { id: 'connect', label: t('agents.view.connect') },
        ]}
      >
        <Card className="flex flex-col gap-8 px-5 py-6 sm:px-8">
          {view === 'overview' && (
            <>
              <Tally runs={runs} />
              {id === 'buyer' && <Budget runs={runs} />}
              {id === 'support' && (toolkit ? <SupportLimits key={JSON.stringify(toolkit.policy)} toolkit={toolkit} /> : <Skeleton className="h-40" />)}
              {own && <AloneLimit key={own.alone_below ?? ''} agent={own} />}
              <div className="flex flex-col gap-3">
                <RulesAbout agent={id} />
                {own && <MissingRules agent={own} />}
              </div>
              {own && <RemoveAgent agent={own} />}
            </>
          )}
          {view === 'test' && (isShipped(id) ? <TestTab agent={id} /> : own && <OwnTest agent={own} />)}
          {view === 'connect' && (own ? <OwnConnect agent={own} /> : <Connect />)}
        </Card>
      </Tabs>
    </Page>
  )
}

/** The agents, or one of them when the address names it. */
export function AgentsPage({ parts }: { parts: string[] }) {
  const [id, view] = parts
  if (!id) return <AgentsList />
  return <AgentPage key={id} id={id} view={view === 'test' || view === 'connect' ? view : 'overview'} />
}
