import { ArrowRight, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { api } from '@/core/api'
import { body, templatesOf, type Recipe } from '@/core/recipes'
import { needs, rulesOf } from '@/core/templates'
import type { AgentInfo, Run } from '@/core/types'
import { keys, queryClient, useRouting } from '@/data/queries'
import { tr } from '@/i18n'
import { link, navigate } from '@/shell/route'
import { Button, Card, CodeBlock, ConfirmDialog, Field, Input, Page, PageHeader, Section, Status, TextLink, toast } from '@/ui'
import { THEN, curl, recipeOf, sampleOf } from './model'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

const refreshAgents = () =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: keys.agents }),
    queryClient.invalidateQueries({ queryKey: keys.routing }),
    queryClient.invalidateQueries({ queryKey: keys.runs }),
  ])

/** The rules a recipe brings, each tied to the agent and only observing. Those already there stay. */
async function addRules(recipe: Recipe, id: string): Promise<void> {
  const doc = await api.routing()
  const taken = new Set(doc.rules.map((r) => r.name))
  const fresh = templatesOf(recipe)
    .flatMap((template) => rulesOf(template, doc.groups, tr, id))
    .filter((rule) => !taken.has(rule.name))
  if (fresh.length) await api.saveRouting({ ...doc, rules: [...fresh, ...doc.rules] })
}

/** A recipe before it is added: the work, the rules it brings, and the request it sends. */
export function RecipePage({ recipe }: { recipe: Recipe }) {
  const [busy, setBusy] = useState(false)
  const templates = templatesOf(recipe)

  async function add() {
    setBusy(true)
    try {
      await api.saveAgent(recipe.id, { name: tr(recipe.name), alone_below: null, currency: 'USD' })
      await addRules(recipe, recipe.id)
      await refreshAgents()
      toast.done(tr('Agent added'))
      navigate.replace('agents', recipe.id)
    } catch (problem) {
      toast.error(problem)
      setBusy(false)
    }
  }

  return (
    <Page>
      <PageHeader
        back={{ ...link('agents'), label: tr('All agents') }}
        title={tr(recipe.name)}
        lead={tr(recipe.does)}
      >
        <Button variant="primary" loading={busy} onClick={add}>
          <Plus className="size-4" aria-hidden /> {tr('Add this agent')}
        </Button>
      </PageHeader>

      <Card className="flex flex-col gap-8 px-5 py-6 sm:px-8">
        <div className="text-sm">
          <p>
            <span className="text-muted">{tr('For')}</span> <strong>{tr(recipe.who)}</strong>
          </p>
          <p className="mt-2 max-w-prose text-muted">
            {tr('Adding it registers the agent here and adds the rules below, each one only observing: they record what they would do and decide nothing until you turn them on. Until you set an amount it may handle alone, every request with money waits for a person.')}
          </p>
        </div>

        <Section title={tr('The rules it brings')}>
          <ul className="divide-y divide-line">
            {templates.map((template) => (
              <li key={template.id} className="py-3 text-sm first:pt-0 last:pb-0">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="min-w-40 flex-1 font-semibold">{tr(template.title)}</span>
                  {[...new Set(template.rules.map((r) => r.then))].map((then) => (
                    <Status key={then} tone={THEN[then].tone}>
                      {tr(THEN[then].label)}
                    </Status>
                  ))}
                </span>
                <span className="mt-0.5 block text-muted">{tr(template.text)}</span>
                {needs(template).length > 0 && (
                  <span className="mt-1 block text-xs text-muted">
                    {tr('The agent sends:')}{' '}
                    <span translate="no" className="font-mono text-ink">
                      {needs(template).join(', ')}
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Section>

        <Section
          title={tr('The request it sends')}
          lead={tr('What it wants to do, how much, to whom, and the fields of your business the rules read.')}
        >
          <CodeBlock code={body(recipe)} label="POST /requests" />
        </Section>
      </Card>
    </Page>
  )
}

/** Up to what amount an agent of yours goes through with nobody looking. */
export function AloneLimit({ agent }: { agent: AgentInfo }) {
  const [limit, setLimit] = useState(agent.alone_below ?? '')
  const [busy, setBusy] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const alone_below = String(limit).trim() === '' ? null : String(limit).trim()
      await api.saveAgent(agent.id, { name: agent.name, alone_below, currency: agent.currency })
      await refreshAgents()
      toast.done(tr('Saved'))
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      title={tr('On its own')}
      lead={tr('What it may do without asking. Anything beyond this stops and asks a person.')}
    >
      <form onSubmit={save} className="flex flex-wrap items-end gap-3">
        <Field
          label={`${tr('A request goes through with nobody looking up to')} (${agent.currency})`}
          hint={tr('Empty or 0 means every request with money waits for a person. A message that looks written to steer the agent always stops, whatever the amount.')}
          className="max-w-prose flex-1"
        >
          <Input inputMode="decimal" value={limit} placeholder="0" onChange={(e) => setLimit(e.target.value)} className="sm:max-w-40" />
        </Field>
        <Button variant="primary" type="submit" loading={busy} disabled={String(limit) === String(agent.alone_below ?? '')}>
          {tr('Save limits')}
        </Button>
      </form>
    </Section>
  )
}

/** The rules of this kind of agent that are not on the server, and a way to add them. */
export function MissingRules({ agent }: { agent: AgentInfo }) {
  const routing = useRouting().data
  const [busy, setBusy] = useState(false)
  const recipe = recipeOf(agent.id)
  if (!recipe || !routing) return null
  const missing = templatesOf(recipe).filter(
    (template) => !template.rules.some((r) => routing.rules.some((have) => have.name === tr(r.name ?? template.title))),
  )
  if (missing.length === 0) return null
  return (
    <p className="flex flex-wrap items-center gap-3 text-sm text-muted">
      <span>
        <span translate="no">{missing.length}</span> {tr('rules of this kind of agent are not here.')}
      </span>
      <Button
        size="sm"
        loading={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await addRules(recipe, agent.id)
            await refreshAgents()
          } catch (problem) {
            toast.error(problem)
          } finally {
            setBusy(false)
          }
        }}
      >
        {tr('Add them, observing')}
      </Button>
    </p>
  )
}

/** Sends the sample request of an agent of yours, to see what the rules make of it. */
export function OwnTest({ agent }: { agent: AgentInfo }) {
  const [busy, setBusy] = useState(false)
  const json = sampleOf(agent.id)

  async function send() {
    setBusy(true)
    try {
      const run: Run = await api.sendRequest(JSON.parse(json))
      await queryClient.invalidateQueries({ queryKey: keys.runs })
      navigate(run.status === 'awaiting_approval' ? 'decide' : 'history', run.id)
    } catch (problem) {
      toast.error(problem)
      setBusy(false)
    }
  }

  return (
    <Section
      title={tr('Send an example request')}
      lead={tr('What it wants to do, how much, to whom, and the fields of your business the rules read.')}
      action={
        <Button variant="primary" loading={busy} onClick={send}>
          {tr('Send an example request')} <ArrowRight className="size-4" aria-hidden />
        </Button>
      }
    >
      <CodeBlock code={json} label="POST /requests" />
    </Section>
  )
}

/** How an agent of yours calls this server before each action. */
export function OwnConnect({ agent }: { agent: AgentInfo }) {
  return (
    <Section
      title={tr('How it asks')}
      lead={tr('One call before each action. The answer says whether it may go ahead, is waiting for a person, or was refused; a request that waits is read again until it is answered.')}
    >
      <CodeBlock code={curl(sampleOf(agent.id))} label="curl" />
      <TextLink {...link('settings')}>{tr('Create a key for this agent')}</TextLink>
    </Section>
  )
}

/** Takes an agent of yours off the server, after asking. */
export function RemoveAgent({ agent }: { agent: AgentInfo }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  async function remove() {
    setBusy(true)
    try {
      await api.removeAgent(agent.id)
      await refreshAgents()
      toast.done(tr('Agent removed'))
      navigate.replace('agents')
    } catch (problem) {
      toast.error(problem)
      setBusy(false)
    }
  }

  return (
    <>
      <Button variant="danger" className="self-start" onClick={() => setOpen(true)}>
        <Trash2 className="size-4" aria-hidden /> {tr('Remove this agent')}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={remove}
        loading={busy}
        title={tr('Remove this agent?')}
        confirmLabel={tr('Yes, remove this agent')}
      >
        {tr('Its requests stay in the history. Its rules stay too, and stop matching anything.')}
      </ConfirmDialog>
    </>
  )
}
