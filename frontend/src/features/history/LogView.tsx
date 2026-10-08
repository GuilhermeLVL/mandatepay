import { useState } from 'react'
import { eventLabel } from '@/core/trace'
import type { AuditEvent, ChainStatus } from '@/core/types'
import { useChain } from '@/data/queries'
import { t, tn, tr } from '@/i18n'
import { link } from '@/shell/route'
import { Button, Card, EmptyState, Mono, Note, Skeleton, Table, Td, Th, Time } from '@/ui'

// A log grows without end; a page of it is enough to read, and the rest is one press away.
const PAGE = 100

const short = (hash: string | null) => (hash ? `${hash.slice(0, 12)}…` : '–')

function Integrity({ chain }: { chain: ChainStatus }) {
  return (
    <>
      <Note tone={chain.valid ? 'ok' : 'stop'} title={chain.valid ? t('log.intact') : t('log.altered', { seq: chain.broken_at_seq ?? 0 })}>
        {t('log.how')}
        {chain.public_key && (
          <>
            {' '}
            {t('log.key')} <Mono>{chain.public_key}</Mono>
          </>
        )}
      </Note>
      {/* Said out loud: a signature that started late does not vouch for what came before. */}
      {(chain.unsigned_before ?? 0) > 0 && <Note tone="hold">{tn('log.unsigned', chain.unsigned_before ?? 0)}</Note>}
    </>
  )
}

/** The signed record of everything that happened on this server, newest first. */
export function LogView({ events }: { events: AuditEvent[] }) {
  const chain = useChain()
  const [shown, setShown] = useState(PAGE)
  const newest = [...events].reverse()
  const broken = chain.data?.broken_at_seq

  return (
    <div className="flex flex-col gap-4">
      {chain.data ? <Integrity chain={chain.data} /> : chain.isPending && <Skeleton className="h-16" />}
      <Card className="px-5 py-4 sm:px-6">
        {events.length === 0 ? (
          <EmptyState title={t('log.empty')} />
        ) : (
          <>
            <Table label={t('log.title')}>
              <thead>
                <tr>
                  <Th>{t('log.entry')}</Th>
                  <Th>{t('log.time')}</Th>
                  <Th>{t('log.event')}</Th>
                  <Th>{t('log.request')}</Th>
                  <Th>{t('log.previous')}</Th>
                  <Th>{t('log.hash')}</Th>
                </tr>
              </thead>
              <tbody>
                {newest.slice(0, shown).map((e) => (
                  <tr key={e.seq} className={broken != null && e.seq >= broken ? 'bg-stop-soft' : ''}>
                    <Td className="tabular">{e.seq}</Td>
                    <Td>
                      <Time iso={e.ts} />
                    </Td>
                    <Td className="font-semibold">{tr(eventLabel(e.type))}</Td>
                    <Td>
                      {e.run_id ? (
                        <a {...link('history', e.run_id)} className="rounded-sm underline-offset-2 hover:underline">
                          <Mono className="break-normal whitespace-nowrap">{e.run_id}</Mono>
                        </a>
                      ) : (
                        <span className="text-muted">–</span>
                      )}
                    </Td>
                    <Td translate="no" className="font-mono text-xs text-muted" title={e.prev_hash}>
                      {short(e.prev_hash)}
                    </Td>
                    <Td translate="no" className="font-mono text-xs" title={e.hash}>
                      {short(e.hash)}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-muted">
              <span>{t('log.showing', { shown: Math.min(shown, newest.length), total: newest.length })}</span>
              {shown < newest.length && <Button onClick={() => setShown(shown + PAGE)}>{t('log.more')}</Button>}
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
