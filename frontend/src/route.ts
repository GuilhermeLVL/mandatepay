import { useCallback, useEffect, useMemo, useState } from 'react'

// Where you are lives in the address, so the browser's back and forward buttons work, a reload
// stays put, and a screen can be linked to.
//   (nothing)              the start page
//   #console               the inbox: what is waiting for a decision
//   #console/inbox/<id>    one request, open in the inbox
//   #console/test          the lab: ready-made examples and your own tests
//   #console/run/<id>      one task, followed step by step
//   #console/activity/<id> a past task, open in the list
//   #console/rules/<view>   a view of the rules, or the rules of one agent (support, buyer)
//   #console/test/<agent>   the examples of one agent
//   #console/agents        the agents this server stands in front of
//   #console/lab/<id>      the harness as a graph, following one request
//   #console/learn/<id>    one topic of the guide
export const VIEWS = [
  'home',
  'test',
  'run',
  'activity',
  'audit',
  'rules',
  'agents',
  'lab',
  'setup',
  'learn',
] as const
export type View = (typeof VIEWS)[number]


export interface Route {
  console: boolean
  view: View
  id: string | null
}

export function parse(hash: string): Route {
  const [root, view, id] = hash.replace(/^#\/?/, '').split('/')
  if (root !== 'console') return { console: false, view: 'home', id: null }
  // An open request lives under `inbox`; anything unknown opens the inbox itself.
  const known = (VIEWS as readonly string[]).includes(view) ? (view as View) : 'home'
  return { console: true, view: known, id: id ? decodeURIComponent(id) : null }
}

export function format(view: View, id?: string | null): string {
  const tail = id ? `/${encodeURIComponent(id)}` : ''
  if (view === 'home') return id ? `#console/inbox${tail}` : '#console'
  return `#console/${view}${tail}`
}

export interface Navigate {
  (view: View, id?: string | null, options?: { replace?: boolean }): void
  /** Leave the console for the start page. */
  out: () => void
}

export function useRoute(): [Route, Navigate] {
  const [route, setRoute] = useState(() => parse(window.location.hash))

  useEffect(() => {
    const sync = () => setRoute(parse(window.location.hash))
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [])

  const move = useCallback((url: string, replace = false) => {
    if (url === window.location.pathname + window.location.hash) return
    window.history[replace ? 'replaceState' : 'pushState'](null, '', url)
    setRoute(parse(window.location.hash))
    window.scrollTo(0, 0)
    document.querySelector('[data-scroll]')?.scrollTo(0, 0)
  }, [])

  const navigate = useMemo(() => {
    const go = (view: View, id?: string | null, options?: { replace?: boolean }) =>
      move(window.location.pathname + format(view, id), options?.replace)
    return Object.assign(go, { out: () => move(window.location.pathname) }) as Navigate
  }, [move])
  return [route, navigate]
}
