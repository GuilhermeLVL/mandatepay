import { agentName } from '@/core/agents'
import { agentId, requestAmount, requestParty, requestTitle, statusOf } from '@/core/lib'
import type { Run } from '@/core/types'
import { t, tr } from '@/i18n'
import { link, type Section } from '@/shell/route'
import { Status, Time } from '@/ui'

/**
 * One request in a list: what was asked, by which agent, for whom, how much, and how it stands.
 * The same row wherever requests are listed, so a request looks the same everywhere.
 */
export function RequestRow({ run, section }: { run: Run; section: Section }) {
  const status = statusOf(run)
  const party = requestParty(run)
  const amount = requestAmount(run)
  return (
    <a
      {...link(section, run.id)}
      className="pressable -mx-3 flex items-center gap-4 rounded-md px-3 py-3.5 hover:bg-wash"
    >
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-semibold sm:line-clamp-1">{tr(requestTitle(run))}</p>
        <p className="mt-0.5 truncate text-sm text-muted">
          {t('request.from', { agent: agentName(agentId(run)) })}
          {party && <> · {t('request.to', { party })}</>}
        </p>
      </div>
      {/* A very long amount breaks onto a second line rather than be cut: it is never shown in part. */}
      <div className="flex max-w-1/2 min-w-0 flex-col items-end gap-1">
        {amount && (
          <span translate="no" className="tabular max-w-full text-right font-bold wrap-anywhere">
            {amount}
          </span>
        )}
        <span className="flex max-w-full flex-wrap items-center justify-end gap-x-2 gap-y-1 text-xs text-muted">
          <Time iso={run.created_at} />
          <Status tone={status.tone}>{tr(status.label)}</Status>
        </span>
      </div>
    </a>
  )
}
