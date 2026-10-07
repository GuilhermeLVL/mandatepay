// What changed in the configuration, read from the audit log: who saved the rules, changed a
// limit, signed or revoked a budget, made or revoked a key, or started the demonstration over.
import type { AuditEvent } from './types'

export type ChangeKind =
  | 'rules'
  | 'limits'
  | 'budget_signed'
  | 'budget_revoked'
  | 'key_created'
  | 'key_revoked'
  | 'reset'

export interface Detail {
  what: 'rule' | 'group'
  verb: 'added' | 'removed' | 'on' | 'off' | 'changed'
  name: string
}

export interface Change {
  seq: number
  at: string
  kind: ChangeKind
  by: string | null
  // A name the change is about: the key, the budget.
  name: string | null
  details: Detail[]
  // Customers on record before and after, when the number moved.
  customers: [number, number] | null
}

// Maps, not plain objects: names come from the log and from what people typed, and a name such
// as "constructor" must not be found on a prototype.
const KIND = new Map<string, ChangeKind>([
  ['routing_changed', 'rules'],
  ['guard_policy_changed', 'limits'],
  ['mandate_created', 'budget_signed'],
  ['mandate_revoked', 'budget_revoked'],
  ['key_created', 'key_created'],
  ['key_revoked', 'key_revoked'],
  ['demo_reset', 'reset'],
])

interface Saved {
  rules?: { name: string; then: string; enabled: boolean }[]
  groups?: Record<string, string[]>
  customers?: number
}

/** What differs between two saves of the rules, by name. */
function diff(before: Saved, after: Saved): Detail[] {
  const details: Detail[] = []
  const was = new Map((before.rules ?? []).map((r) => [r.name, r]))
  const now = new Map((after.rules ?? []).map((r) => [r.name, r]))
  for (const [name, rule] of now) {
    const old = was.get(name)
    if (!old) details.push({ what: 'rule', verb: 'added', name })
    else if (old.enabled !== rule.enabled)
      details.push({ what: 'rule', verb: rule.enabled ? 'on' : 'off', name })
    else if (old.then !== rule.then) details.push({ what: 'rule', verb: 'changed', name })
  }
  for (const name of was.keys())
    if (!now.has(name)) details.push({ what: 'rule', verb: 'removed', name })
  const groupsWas = new Map(Object.entries(before.groups ?? {}))
  const groupsNow = new Map(Object.entries(after.groups ?? {}))
  for (const [name, members] of groupsNow) {
    const old = groupsWas.get(name)
    if (old === undefined) details.push({ what: 'group', verb: 'added', name })
    else if (old.join() !== members.join()) details.push({ what: 'group', verb: 'changed', name })
  }
  for (const name of groupsWas.keys())
    if (!groupsNow.has(name)) details.push({ what: 'group', verb: 'removed', name })
  return details
}

/** Every change to the configuration, newest first. */
export function configChanges(events: AuditEvent[]): Change[] {
  const changes: Change[] = []
  let saved: Saved | null = null
  for (const event of [...events].sort((a, b) => a.seq - b.seq)) {
    const kind = KIND.get(event.type)
    if (!kind) continue
    const payload = event.payload as Saved & { by?: string; name?: string }
    const change: Change = {
      seq: event.seq,
      at: event.ts,
      kind,
      by: typeof payload.by === 'string' ? payload.by : null,
      name: typeof payload.name === 'string' ? payload.name : null,
      details: [],
      customers: null,
    }
    if (kind === 'rules') {
      // The first save on record has nothing to be compared with.
      if (saved) {
        change.details = diff(saved, payload)
        const [was, now] = [saved.customers ?? 0, payload.customers ?? 0]
        if (was !== now) change.customers = [was, now]
      }
      saved = payload
    }
    // Starting over puts the rules back: the next save is compared with nothing.
    if (kind === 'reset') saved = null
    changes.push(change)
  }
  return changes.reverse()
}
