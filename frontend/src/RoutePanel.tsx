import { Building2, Check, GitBranch, UserRound } from 'lucide-react'
import { money } from './lib'
import type { RoutingOutcome } from './types'

/** Who the customer is, which rule decided, and whose approval the request is waiting for. */
export function RoutePanel({
  routing,
  approved,
  currency,
}: {
  routing: RoutingOutcome
  // Names of the people who already approved this request.
  approved: string[]
  currency: string
}) {
  const { customer, rule, route } = routing
  if (!customer && !rule && !routing.subject) return null
  // Where each step's approvals start in the list of people who already approved.
  const starts = route.map((_, i) => route.slice(0, i).reduce((n, s) => n + s.approvals, 0))

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-lg border border-line p-3">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <Building2 className="size-3.5" aria-hidden /> Customer
        </p>
        {customer ? (
          <>
            <p className="mt-1 font-semibold" translate="no">
              {customer.name || customer.email}
            </p>
            <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-4 text-sm">
              <dt>Category</dt>
              <dd className="font-semibold capitalize" translate="no">
                {customer.tier}
              </dd>
              {customer.tenure_months !== null && (
                <>
                  <dt>Months as a customer</dt>
                  <dd className="font-semibold">{customer.tenure_months}</dd>
                </>
              )}
              <dt>Paid so far</dt>
              <dd className="font-semibold">{money(customer.lifetime_value, currency)}</dd>
              <dt>Refunds in the last 30 days</dt>
              <dd className="font-semibold">{routing.refunds_30d}</dd>
            </dl>
          </>
        ) : (
          <>
            <p className="mt-1 font-semibold break-all" translate="no">
              {routing.subject}
            </p>
            <p className="text-sm text-hold">Not in your customer directory</p>
          </>
        )}
      </div>

      <div className="rounded-lg border border-line p-3">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted">
          <GitBranch className="size-3.5" aria-hidden /> Who decides
        </p>
        <p className="mt-1 text-sm">
          {rule ? (
            <>
              By the rule <span className="font-semibold">{rule.name}</span>
            </>
          ) : (
            'No special rule: the base limits apply'
          )}
        </p>
        {route.length === 0 ? (
          <p className="mt-2 flex items-center gap-1.5 text-sm">
            <UserRound className="size-4 text-hold" aria-hidden /> Anyone who may approve, once
          </p>
        ) : (
          <ol className="mt-2 space-y-1.5">
            {route.map((stage, i) => {
              const have = approved.slice(starts[i], starts[i] + stage.approvals)
              const done = have.length >= stage.approvals
              return (
                <li key={`${stage.group}-${i}`} className="flex flex-wrap items-center gap-2 text-sm">
                  <span
                    className={`grid size-5 place-items-center rounded-full text-xs font-semibold ${done ? 'bg-brand-deep text-white' : 'bg-gold text-ink'}`}
                  >
                    {done ? <Check className="size-3" aria-hidden /> : i + 1}
                  </span>
                  <span className="font-semibold" translate="no">
                    {stage.group}
                  </span>
                  <span className="text-muted">
                    {have.length} of {stage.approvals}
                  </span>
                  {have.length > 0 && (
                    <span className="text-muted" translate="no">
                      ({have.join(', ')})
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </div>
  )
}
