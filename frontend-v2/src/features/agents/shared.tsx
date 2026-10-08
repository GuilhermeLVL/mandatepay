import { ArrowRight } from 'lucide-react'
import { BUILT_IN_AGENTS, registeredAgents } from '@/core/agents'
import { agentsOf } from '@/core/conditions'
import type { Run } from '@/core/types'
import { useRouting } from '@/data/queries'
import { tr } from '@/i18n'
import { link } from '@/shell/route'
import { Section, Skeleton, Status, TextLink } from '@/ui'
import { THEN, tally } from './model'

// The copy of the agent screens came over from the old console with its Portuguese already
// written, so it is looked up with `tr` (checked by i18n/phrases.test.ts).

/** What an agent asked for so far, as five figures. */
export function Tally({ runs }: { runs: Run[] }) {
  const count = tally(runs)
  const stats: [string, number][] = [
    [tr('Requests'), count.total],
    [tr('Went through alone'), count.alone],
    [tr('Waiting'), count.waiting],
    [tr('Answered by a person'), count.person],
    [tr('Blocked by the rules'), count.blocked],
  ]
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4">
      {stats.map(([label, value]) => (
        <div key={label} className="flex flex-col-reverse">
          <dt className="text-xs text-muted">{label}</dt>
          <dd translate="no" className="figure text-title">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** The rules with conditions that name this agent, with the way to edit them. */
export function RulesAbout({ agent }: { agent: string }) {
  const routing = useRouting()
  const everyone = [...BUILT_IN_AGENTS, ...registeredAgents().map((a) => a.id)]
  const rules = (routing.data?.rules ?? []).filter((rule) => agentsOf(rule, everyone).includes(agent))
  return (
    <Section
      title={tr('Rules about this agent')}
      lead={tr('Rules with conditions are tried before the limits above.')}
      action={
        <TextLink {...link('rules', agent)}>
          {tr('Open in Rules')} <ArrowRight className="size-4" aria-hidden />
        </TextLink>
      }
    >
      {routing.isPending ? (
        <Skeleton className="h-16" />
      ) : rules.length === 0 ? (
        <p className="text-sm text-muted">
          {tr('No rule with conditions is about this agent. Only its limits apply to it.')}
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {rules.map((rule) => (
            <li key={rule.id ?? rule.name} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
              <span className="min-w-40 flex-1 font-semibold">{tr(rule.name)}</span>
              <Status tone={THEN[rule.then].tone}>{tr(THEN[rule.then].label)}</Status>
              {(!rule.enabled || rule.observe || routing.data?.observe_only) && (
                <Status tone="neutral">{tr(!rule.enabled ? 'Off' : 'Only observing')}</Status>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
