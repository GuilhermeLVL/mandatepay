import type { CSSProperties, ReactNode } from 'react'
import { configChanges, type Change, type Detail } from './changes'
import { when } from './lib'
import type { AuditEvent } from './types'

const TITLE: Record<Change['kind'], string> = {
  rules: 'Rules, groups or customers were saved',
  limits: "The support agent's limits were changed",
  budget_signed: 'A budget was signed',
  budget_revoked: 'A budget was revoked',
  key_created: 'A key was created',
  key_revoked: 'A key was revoked',
  reset: 'The demonstration was started over',
}

const VERB: Record<Detail['what'], Record<Detail['verb'], string>> = {
  rule: {
    added: 'Rule added:',
    removed: 'Rule removed:',
    on: 'Rule turned on:',
    off: 'Rule turned off:',
    changed: 'Rule now ends differently:',
  },
  group: {
    added: 'Group added:',
    removed: 'Group removed:',
    on: 'Group changed:',
    off: 'Group changed:',
    changed: 'Group changed:',
  },
}

/** Who changed the configuration, when, and what the change was, newest first. */
export function ChangesList({ events }: { events: AuditEvent[] }) {
  const changes = configChanges(events)
  if (changes.length === 0)
    return (
      <p className="rounded-2xl bg-sheet p-5 text-sm text-muted">
        Nothing was changed yet. Every change to rules, limits, budgets and keys shows up here.
      </p>
    )
  const line = (key: string, body: ReactNode) => (
    <li key={key} className="text-sm text-muted">
      {body}
    </li>
  )
  return (
    <section>
      <p className="max-w-prose text-sm text-muted">
        Read from the audit log, so it cannot be edited here and it is covered by the same check.
      </p>
      <ol className="mt-4 space-y-2">
        {changes.map((change, i) => (
          <li
            key={change.seq}
            className="enter grid gap-x-4 gap-y-1 rounded-2xl bg-sheet px-5 py-4 sm:grid-cols-[7.5rem_1fr]"
            style={{ '--i': Math.min(i, 10) } as CSSProperties}
          >
            <span translate="no" className="text-sm text-muted">
              {when(change.at)}
            </span>
            <div>
              <p className="font-bold text-ink">
                {TITLE[change.kind]}
                {change.name && (
                  <>
                    {': '}
                    <span translate="no">{change.name}</span>
                  </>
                )}
              </p>
              {change.by && (
                <p className="text-sm text-muted">
                  by <span translate="no">{change.by}</span>
                </p>
              )}
              {(change.details.length > 0 || change.customers) && (
                <ul className="mt-2 space-y-0.5">
                  {change.details.map((d) =>
                    line(
                      `${d.what}-${d.verb}-${d.name}`,
                      <>
                        {VERB[d.what][d.verb]}{' '}
                        <span translate="no" className="font-semibold text-ink">
                          {d.name}
                        </span>
                      </>,
                    ),
                  )}
                  {change.customers &&
                    line(
                      'customers',
                      <>
                        Customers on record:{' '}
                        <span translate="no" className="font-semibold text-ink">
                          {change.customers[0]} → {change.customers[1]}
                        </span>
                      </>,
                    )}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
