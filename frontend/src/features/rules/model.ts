// What the rules screens share, apart from how they are drawn.
import { money } from '@/core/lib'
import type { AuditEvent, Finding, RoutingRule } from '@/core/types'
import { t, type Key } from '@/i18n'

// The sentences here are looked up with `tr` where they are shown.

export const THEN_HINT: Record<RoutingRule['then'], string> = {
  allow: 'the agent carries on',
  review: 'it stops and waits',
  deny: 'the agent is told no',
}

// A rule written by hand starts as the templates' do: watching, deciding nothing.
export const EMPTY_RULE: RoutingRule = { name: '', enabled: true, observe: true, then: 'review', route: [], when: {} }

export const TIERS = ['standard', 'premium', 'enterprise'] as const

/** The views of the rules that have an address of their own. */
export const VIEWS = ['rules', 'audit', 'people', 'try', 'changes', 'map', 'templates'] as const
export type RulesView = (typeof VIEWS)[number]

/** How many requests each rule has decided or, while only observing, would have decided. */
export function timesUsed(events: AuditEvent[]): Record<string, number> {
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

/** What the server counted, as a sentence. The numbers are its own; none is worked out here. */
export function sentence(finding: Pick<Finding, 'id' | 'count'> & Partial<Finding>): string {
  const kind = finding.id.split(':')[0]
  const limit = finding.limit ? money(finding.limit) : ''
  return t(`audit.f.${kind}` as Key, {
    count: finding.count,
    of: finding.of ?? 0,
    over: finding.over ?? 0,
    recipients: finding.recipients ?? 0,
    hours: finding.hours ?? 0,
    line: (finding.line ?? 0) + 1,
    seconds: finding.seconds ?? 0,
    person: finding.person ?? '',
    usual: finding.usual ? money(finding.usual) : '',
    limit,
  })
}
