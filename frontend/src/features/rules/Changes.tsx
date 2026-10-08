import { History } from 'lucide-react'
import { configChanges, type Change, type Detail } from '@/core/changes'
import type { AuditEvent } from '@/core/types'
import { tr } from '@/i18n'
import { Card, EmptyState, Time } from '@/ui'

// The copy here is looked up with `tr` (checked by i18n/phrases.test.ts).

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
export function Changes({ events }: { events: AuditEvent[] }) {
  const changes = configChanges(events)
  if (changes.length === 0)
    return (
      <Card>
        <EmptyState icon={<History className="size-5" aria-hidden />} title={tr('Nothing was changed yet.')}>
          {tr('Every change to rules, limits, budgets and keys shows up here.')}
        </EmptyState>
      </Card>
    )
  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-prose text-sm text-muted">
        {tr('Read from the audit log, so it cannot be edited here and it is covered by the same check.')}
      </p>
      <Card className="px-5 py-2 sm:px-6">
        <ol className="divide-y divide-line">
          {changes.map((change) => (
            <li key={change.seq} className="grid gap-x-4 gap-y-1 py-4 sm:grid-cols-4">
              <Time iso={change.at} className="text-sm text-muted" />
              <div className="min-w-0 sm:col-span-3">
                <p className="font-bold">
                  {tr(TITLE[change.kind])}
                  {change.name && (
                    <>
                      {': '}
                      <span translate="no" className="wrap-anywhere">
                        {change.name}
                      </span>
                    </>
                  )}
                </p>
                {change.by && (
                  <p className="text-sm text-muted">
                    {tr('by')} <span translate="no">{change.by}</span>
                  </p>
                )}
                {(change.details.length > 0 || change.customers) && (
                  <ul className="mt-2 flex flex-col gap-0.5 text-sm text-muted">
                    {change.details.map((d) => (
                      <li key={`${d.what}-${d.verb}-${d.name}`}>
                        {tr(VERB[d.what][d.verb])} <span className="font-semibold text-ink wrap-anywhere">{tr(d.name)}</span>
                      </li>
                    ))}
                    {change.customers && (
                      <li>
                        {tr('Customers on record:')}{' '}
                        <span translate="no" className="font-semibold text-ink">
                          {change.customers[0]} → {change.customers[1]}
                        </span>
                      </li>
                    )}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
