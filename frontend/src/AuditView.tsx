import { clock } from './lib'
import type { AuditEvent, ChainStatus } from './types'
import { PageHeader, Pill, Sheet, short } from './ui'

export function AuditView({ events, chain }: { events: AuditEvent[]; chain: ChainStatus | null }) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit log"
        lead={
          <>
            Each entry is hashed together with the one before it, so editing or deleting any past
            entry breaks every hash after it.
            {chain && ` Budgets and receipts are signed with Ed25519 key ${chain.public_key}.`}
          </>
        }
      >
        {chain && (
          <Pill tone={chain.valid ? 'ok' : 'stop'}>
            {chain.valid ? 'Intact: no entry was altered' : `Altered at entry ${chain.broken_at_seq}`}
          </Pill>
        )}
      </PageHeader>
      {/* Said out loud: a signature that started late does not vouch for what came before. */}
      {chain && (chain.unsigned_before ?? 0) > 0 && (
        <p className="rounded-2xl bg-hold-soft px-4 py-3 text-sm text-hold">
          {`The first ${chain.unsigned_before} entries were written before this log was signed. The signature does not cover them.`}
        </p>
      )}
    <Sheet>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="px-5 py-2 font-normal">Entry</th>
              <th className="px-3 py-2 font-normal">Time</th>
              <th className="px-3 py-2 font-normal">Event</th>
              <th className="px-3 py-2 font-normal">Run</th>
              <th className="px-3 py-2 font-normal">Previous hash</th>
              <th className="px-3 py-2 font-normal">Hash</th>
            </tr>
          </thead>
          <tbody>
            {[...events].reverse().map((e) => (
              <tr
                key={e.seq}
                className={`border-t border-line ${chain?.broken_at_seq != null && e.seq >= chain.broken_at_seq ? 'bg-stop-soft' : ''}`}
              >
                <td className="px-5 py-2">{e.seq}</td>
                <td className="px-3 py-2">{clock(e.ts)}</td>
                <td className="px-3 py-2 font-normal">{e.type.replaceAll('_', ' ')}</td>
                <td className="px-3 py-2 text-muted">{e.run_id ?? ''}</td>
                <td className="px-3 py-2 text-muted">{short(e.prev_hash, 12)}</td>
                <td className="px-3 py-2">{short(e.hash, 12)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Sheet>
    </div>
  )
}
