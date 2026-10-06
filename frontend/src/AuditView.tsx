import { clock } from './lib'
import type { AuditEvent, ChainStatus } from './types'
import { Sheet, short } from './ui'

export function AuditView({ events, chain }: { events: AuditEvent[]; chain: ChainStatus | null }) {
  return (
    <Sheet>
      <div className="border-b border-line px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-deep">Audit log</h1>
          {chain && (
            <span
              className={`rounded-full px-3 py-1 text-sm font-semibold ${chain.valid ? 'bg-mint-soft text-mint' : 'bg-stop-soft text-stop'}`}
            >
              {chain.valid ? 'Intact: no entry was altered' : `Altered at entry ${chain.broken_at_seq}`}
            </span>
          )}
        </div>
        <p className="mt-1 max-w-[70ch] text-sm text-muted">
          Each entry is hashed together with the one before it, so editing or deleting any past
          entry breaks every hash after it.
          {chain && ` Mandates and receipts are signed with Ed25519 key ${chain.public_key}.`}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="px-5 py-2 font-medium">Entry</th>
              <th className="px-3 py-2 font-medium">Time</th>
              <th className="px-3 py-2 font-medium">Event</th>
              <th className="px-3 py-2 font-medium">Run</th>
              <th className="px-3 py-2 font-medium">Previous hash</th>
              <th className="px-3 py-2 font-medium">Hash</th>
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
                <td className="px-3 py-2 font-medium">{e.type.replaceAll('_', ' ')}</td>
                <td className="px-3 py-2 text-muted">{e.run_id ?? ''}</td>
                <td className="px-3 py-2 text-muted">{short(e.prev_hash, 12)}</td>
                <td className="px-3 py-2">{short(e.hash, 12)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Sheet>
  )
}
