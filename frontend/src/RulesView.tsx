import { ArrowRight } from 'lucide-react'
import { ChangesList } from './ChangesList'
import type { AgentId } from './conditions'
import { RoutingEditor, type RulesPart } from './RoutingEditor'
import { Simulate } from './Simulate'
import type { AuditEvent, Catalog, Mandate } from './types'
import { Button, PageHeader, Tabs, TextLink } from './ui'

interface Props {
  events: AuditEvent[]
  mandates: Mandate[]
  catalog: Catalog | null
  // The view on screen, from the address: one of the views, or an agent whose rules to show.
  part: string | null
  onPart: (part: string | null) => void
  // Go test, the agent in focus first when there is one.
  onTasks: (agent: AgentId | null) => void
  // Where each agent's own limits are.
  onAgents: (agent: AgentId | null) => void
  onError: (message: string) => void
}

const VIEWS: RulesPart[] = ['rules', 'people', 'templates', 'simulate', 'changes']

/** The rules with conditions: the list, the people and customers they name, a try-out, the changes. */
export function RulesView({ events, mandates, catalog, part, onPart, onTasks, onAgents, onError }: Props) {
  // The view and the agent in focus come from the address, so the browser's back button, a
  // reload and a link from another page all land on the same place.
  // An address that is not one of the views names an agent, whose rules are shown.
  const agent: AgentId | null = part && !(VIEWS as readonly string[]).includes(part) ? part : null
  const tab: RulesPart = (VIEWS as readonly string[]).includes(part ?? '') ? (part as RulesPart) : 'rules'
  // Asking for the view already on screen changes nothing, so an agent in focus stays in focus.
  const setTab = (next: RulesPart) => {
    if (next !== tab) onPart(next === 'rules' ? null : next)
  }
  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 py-7">
      <PageHeader
        title="Rules"
        lead="When a request is like this, do that. Tried from top to bottom; the first that matches decides."
      >
        <Button variant="primary" onClick={() => onTasks(agent)}>
          Go test them <ArrowRight className="size-4" aria-hidden />
        </Button>
      </PageHeader>

      <Tabs
        label="Rules"
        // Templates are one step of making a rule, not a place of their own: no tab is on there.
        value={tab}
        onChange={setTab}
        options={[
          { id: 'rules', label: 'Rules' },
          { id: 'people', label: 'People and customers' },
          { id: 'simulate', label: 'Try a request' },
          { id: 'changes', label: 'Changes' },
        ]}
      />

      <RoutingEditor
        events={events}
        part={tab}
        onPart={setTab}
        agent={agent}
        onAgent={(next) => onPart(next)}
        onError={onError}
      />

      {tab === 'simulate' && <Simulate mandates={mandates} catalog={catalog} onError={onError} />}
      {tab === 'changes' && <ChangesList events={events} />}

      {tab === 'rules' && (
        <p className="px-1 text-sm text-muted">
          When no rule matches, the limits of each agent decide.{' '}
          <TextLink onClick={() => onAgents(agent)}>See and change the limits</TextLink>
        </p>
      )}
    </div>
  )
}
