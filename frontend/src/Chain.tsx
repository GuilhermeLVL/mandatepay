import { CornerDownRight } from 'lucide-react'
import { agentName } from './agents'
import { agentId, related, requestTitle, statusOf } from './lib'
import type { Run } from './types'
import { Pill } from './ui'

function Link({ run, onOpen, note }: { run: Run; onOpen: (id: string) => void; note: string }) {
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(run.id)}
        className="pressable row flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl px-2 py-1.5 text-left text-sm hover:bg-paper"
      >
        <span className="text-xs text-muted">{note}</span>
        <span translate={run.kind === 'request' ? 'no' : undefined} className="min-w-0 flex-1 truncate font-semibold">
          {requestTitle(run)}
        </span>
        <span translate="no" className="text-xs text-muted">
          {agentName(agentId(run))}
        </span>
        <Pill tone={statusOf(run).tone}>{statusOf(run).label}</Pill>
      </button>
    </li>
  )
}

/**
 * How this request connects to others. Agents never call each other: each asks on its own, and
 * two are linked only when one request says it comes after another, or was sent again.
 */
export function Chain({ run, runs, onOpen }: { run: Run; runs: Run[]; onOpen: (id: string) => void }) {
  const { before, after } = related(run, runs)
  if (before.length === 0 && after.length === 0) return null
  return (
    <div>
      <p className="eyebrow flex items-center gap-1.5">
        <CornerDownRight className="size-3.5" aria-hidden /> Connected requests
      </p>
      <ul className="-mx-2 mt-1">
        {before.map((r) => (
          <Link key={r.id} run={r} onOpen={onOpen} note={run.rerun_of === r.id ? 'Sent again from' : 'Comes after'} />
        ))}
        {after.map((r) => (
          <Link key={r.id} run={r} onOpen={onOpen} note={r.rerun_of === run.id ? 'Sent again as' : 'Followed by'} />
        ))}
      </ul>
    </div>
  )
}
