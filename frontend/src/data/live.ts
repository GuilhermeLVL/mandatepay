// The audit log as it is written, followed over one connection. Every new entry also means
// something on screen may be out of date, so it is what tells the rest of the console to ask
// again.
import { useSyncExternalStore } from 'react'
import { authHeaders } from '@/core/api'
import { follow } from '@/core/stream'
import type { AuditEvent } from '@/core/types'

export type LiveStatus = 'connecting' | 'live' | 'lost'

let events: AuditEvent[] = []
let status: LiveStatus = 'connecting'
const seen = new Set<number>()
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function setStatus(next: LiveStatus) {
  if (status === next) return
  status = next
  notify()
}

/**
 * Follows the log until the returned function is called. `onChange` runs once after each
 * burst of entries: on connect the whole log arrives at once, and one refresh is enough.
 */
export function startLive(onChange: () => void): () => void {
  let arrived: AuditEvent[] = []
  let timer: number | undefined

  const flush = () => {
    if (arrived.length) {
      events = [...events, ...arrived].sort((a, b) => a.seq - b.seq)
      arrived = []
      notify()
    }
    onChange()
  }

  const close = follow('/api/audit/stream', {
    headers: authHeaders,
    onMessage: (data) => {
      const event = JSON.parse(data) as AuditEvent
      if (seen.has(event.seq)) return
      seen.add(event.seq)
      arrived.push(event)
      window.clearTimeout(timer)
      timer = window.setTimeout(flush, 120)
    },
    onOpen: () => setStatus('live'),
    onError: () => setStatus('lost'),
  })

  return () => {
    window.clearTimeout(timer)
    close()
    setStatus('connecting')
  }
}

/** Forgets what was followed: the log was started over, or someone else signed in. */
export function clearLive() {
  events = []
  seen.clear()
  notify()
}

/** Every entry of the log received so far, oldest first. */
export const useEvents = (): AuditEvent[] => useSyncExternalStore(subscribe, () => events)

/** Whether the connection that brings changes is up. */
export const useLiveStatus = (): LiveStatus => useSyncExternalStore(subscribe, () => status)

export const eventsOf = (all: AuditEvent[], runId: string | null) => all.filter((e) => e.run_id === runId)
