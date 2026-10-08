// What the console knows from the server, asked once and shared: two screens that need the
// rules get the same answer, and each can tell "on its way" from "failed" from "nothing there".
import { QueryClient, useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { setAgents } from '@/core/agents'
import { api, setApproverCode } from '@/core/api'
import type { Run } from '@/core/types'
import { clearLive, startLive } from './live'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // The live feed says when something changed, so an answer is good until it does.
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
})

export const keys = {
  me: ['me'] as const,
  runs: ['runs'] as const,
  mandates: ['mandates'] as const,
  catalog: ['catalog'] as const,
  toolkit: ['toolkit'] as const,
  setup: ['setup'] as const,
  routing: ['routing'] as const,
  fields: ['fields'] as const,
  observed: ['observed'] as const,
  agents: ['agents'] as const,
  chain: ['chain'] as const,
  insights: ['insights'] as const,
  findings: ['findings'] as const,
  keys: ['keys'] as const,
  dossier: (id: string) => ['dossier', id] as const,
  providerRecord: (id: string) => ['provider-record', id] as const,
}

// What an entry in the log cannot change: who you are, what is for sale, what is connected.
const SETTLED: readonly string[] = ['me', 'catalog', 'setup']

/** Asks again for everything a new log entry could have changed. */
export function refreshLive() {
  return queryClient.invalidateQueries({ predicate: (q) => !SETTLED.includes(String(q.queryKey[0])) })
}

export const useMe = () => useQuery({ queryKey: keys.me, queryFn: api.me, staleTime: Infinity })

/**
 * Who is using the console. A server with sign-in on answers nothing without a code: until
 * someone signs in it is `locked`, there is nothing to load, and nothing is asked for.
 */
export function useSession() {
  const me = useMe()
  const locked = Boolean(me.data?.sign_in_required && !me.data.approver)
  return { me, locked, ready: me.data !== undefined && !locked }
}

/** Signs in with a code, or out with none, and loads everything again as that person. */
export async function signIn(code: string) {
  setApproverCode(code)
  const me = await api.me()
  if (code && me.sign_in_required && !me.approver) {
    setApproverCode('')
    throw new Error('That approver code was not recognised.')
  }
  queryClient.setQueryData(keys.me, me)
  clearLive()
  const others = { predicate: (q: { queryKey: readonly unknown[] }) => q.queryKey[0] !== 'me' }
  // Signed out of a server that asks for a code: what the last person saw is forgotten, and
  // nothing is asked for until someone signs in.
  if (me.sign_in_required && !me.approver) queryClient.removeQueries(others)
  else await queryClient.invalidateQueries(others)
  return me
}

const working = (runs: Run[] | undefined) =>
  Boolean(runs?.some((r) => r.status === 'running' || r.status === 'resuming'))

export function useRuns() {
  const { ready } = useSession()
  return useQuery({
    queryKey: keys.runs,
    queryFn: api.runs,
    enabled: ready,
    // The live feed normally says when something changed. While an agent is working, also ask
    // directly, so a feed that went quiet (a proxy, a dropped connection) cannot freeze the page.
    refetchInterval: (query) => (working(query.state.data) ? 1500 : false),
  })
}

/** Oldest first: the one that has waited longest is the next to decide. */
export const waitingOf = (runs: Run[]) => runs.filter((r) => r.status === 'awaiting_approval').reverse()

function useReady<T>(queryKey: readonly unknown[], queryFn: () => Promise<T>, staleTime?: number) {
  const { ready } = useSession()
  return useQuery({ queryKey, queryFn, enabled: ready, staleTime })
}

export const useMandates = () => useReady(keys.mandates, api.mandates)
export const useCatalog = () => useReady(keys.catalog, api.catalog, Infinity)
export const useToolkit = () => useReady(keys.toolkit, api.toolkit)
export const useSetup = () => useReady(keys.setup, api.setup, 5 * 60_000)
export const useRouting = () => useReady(keys.routing, api.routing)
export const useFields = () => useReady(keys.fields, () => api.fields().then((r) => r.fields))
export const useObserved = () => useReady(keys.observed, api.observed)
export const useChain = () => useReady(keys.chain, api.verify)
export const useInsights = () => useReady(keys.insights, api.insights)
export const useFindings = () => useReady(keys.findings, api.findings)
export const useKeys = () => useReady(keys.keys, api.keys)

/** The agents the owner registered. Also kept where a request reads who asked (core/agents). */
export const useAgents = () =>
  useReady(keys.agents, () =>
    api.agents().then((agents) => {
      setAgents(agents)
      return agents
    }),
  )

export function useDossier(runId: string | null | undefined) {
  const { ready } = useSession()
  return useQuery({
    queryKey: keys.dossier(runId ?? ''),
    queryFn: () => api.dossier(runId!),
    enabled: ready && Boolean(runId),
  })
}

/** Where an approved request ends up: nowhere (simulated) or the PayPal Sandbox. */
export type World = 'simulated' | 'sandbox'

export function useWorld(): World | null {
  const setup = useSetup().data
  if (!setup) return null
  return setup.payments.mode === 'paypal' && setup.payments.credentials ? 'sandbox' : 'simulated'
}

/** Follows the log for as long as someone may see the console, and refreshes on what arrives. */
export function useLiveFeed() {
  const { ready, me } = useSession()
  const who = ready ? (me.data?.approver ?? 'anyone') : null
  useEffect(() => {
    if (who === null) return
    return startLive(refreshLive)
  }, [who])
}
