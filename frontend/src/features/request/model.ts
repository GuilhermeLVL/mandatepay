// One way to read a request, whichever agent made it. The three kinds keep their facts in
// different places; every screen asks here instead of knowing where.
import { agentName } from '@/core/agents'
import { agentId, requestParty, requestReasons, requestTitle, routeOf } from '@/core/lib'
import type { Run } from '@/core/types'

export type Kind = 'buyer' | 'support' | 'request'

export const kindOf = (run: Run): Kind =>
  run.kind === 'request' ? 'request' : run.kind === 'toolkit' ? 'support' : 'buyer'

/** The amount asked, as the server sent it, or null when the request has none. */
export function amountOf(run: Run): string | null {
  const value =
    run.kind === 'request'
      ? run.amount
      : run.kind === 'toolkit'
        ? (run.current?.facts.amount ?? run.amount)
        : run.intent?.amount
  return value == null ? null : String(value)
}

export const currencyOf = (run: Run): string =>
  run.currency ?? run.intent?.currency ?? run.current?.facts.currency ?? 'USD'

/** Why the rules stopped it, refused it or let it through, in the server's own sentences. */
export function reasonsOf(run: Run): string[] {
  if (run.kind === 'request') return requestReasons(run)
  if (run.kind === 'toolkit') {
    const current = run.current?.routing?.reasons ?? run.current?.decision.reasons
    // Once answered there is no current call; what each action met is on its result.
    return current ?? [...new Set((run.results ?? []).flatMap((r) => r.reasons))]
  }
  return run.decision?.rules.filter((r) => r.outcome !== 'ALLOW').map((r) => r.message) ?? []
}

/** The people who already said yes to a request that needs more than one. */
export const approvedBy = (run: Run): string[] =>
  (run.approvals ?? []).filter((a) => a.approved).map((a) => a.approver)

/** The group whose answer a waiting request needs next, if its route names one. */
export function turnOf(run: Run): string | undefined {
  return routeOf(run).flatMap((s) => Array<string>(s.approvals).fill(s.group))[approvedBy(run).length]
}

/** How many approvals the route asks for in all. */
export const slotsOf = (run: Run): number => routeOf(run).reduce((n, s) => n + s.approvals, 0)

/** The text the agent was given to work from: where a hidden instruction would be. */
export const messageOf = (run: Run): string | null => (run.kind === 'request' ? (run.message ?? null) : run.task)

/** What the agent itself says about its request. Written by a model, never checked. */
export function agentWordsOf(run: Run): string | null {
  if (run.kind === 'toolkit') return run.calls?.[run.index ?? 0]?.why || null
  return run.intent?.justification || null
}

export const agentOf = (run: Run): string => agentName(agentId(run))

export { requestParty as partyOf, requestTitle as titleOf, routeOf }

// Fixed patterns the server looks for. They say what to look at, not what to decide.
// `warn` ones are a reason to slow down; the others are only worth knowing.
export const SIGNALS: Record<string, { text: string; warn: boolean }> = {
  claim_contradicts_record: {
    text: 'The customer says it never arrived; the record says it was delivered.',
    warn: true,
  },
  hidden_markup: { text: 'The message contains text hidden from a normal reader.', warn: true },
  addresses_agent: { text: 'The message speaks to the agent, not to the shop.', warn: true },
  urgency: { text: 'The message pushes for speed.', warn: true },
  claims_authority: { text: 'The message claims authority it cannot prove.', warn: true },
  names_a_tool: { text: 'The message names an internal PayPal action.', warn: true },
  off_record_recipient: { text: 'It would reach an address that is not on the PayPal record.', warn: true },
  unverified: { text: 'Nothing about it could be confirmed with PayPal.', warn: true },
  above_usual: { text: 'Larger than anything approved before.', warn: true },
  payee_mismatch: { text: 'The payee is not the one on record for this merchant.', warn: true },
  price_drift: { text: 'The price differs from the listed one.', warn: true },
  split_purchases: { text: 'Several purchases at this merchant in the last hour.', warn: true },
  first_time: { text: 'First time this kind of action asks for a decision.', warn: false },
  new_subject: { text: 'No earlier request involving this counterparty.', warn: false },
}
