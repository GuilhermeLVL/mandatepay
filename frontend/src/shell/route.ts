import { useSyncExternalStore } from 'react'

// Where you are lives in the address, so the browser's back and forward buttons work, a reload
// stays put, and a screen can be linked to.
//   (nothing)                  the start page
//   #/decide[/<id>]            what is waiting for a decision, one request at a time
//   #/history                  every request, with its day
//   #/history/<id>[/path]      one request: what happened, and the way it took
//   #/history/insights         what the history adds up to
//   #/history/log              the signed record of everything
//   #/rules[/<view>]           the rules: people, try, changes, map
//   #/agents[/<id>[/<view>]]   the agents, and one of them: test, connect
//   #/settings                 what this server is connected to
//   #/guide[/<topic>]          how to do things
export const SECTIONS = ['decide', 'history', 'rules', 'agents', 'settings', 'guide', 'kit'] as const
export type Section = (typeof SECTIONS)[number]

export interface Route {
  /** The start page, outside the console. */
  landing: boolean
  section: Section
  /** What follows the section in the address: an id, then a view of it. */
  parts: string[]
}

/** The sections of the console this one replaces, still named by the guide and by old links. */
export type LegacyView =
  | 'home'
  | 'test'
  | 'run'
  | 'activity'
  | 'audit'
  | 'rules'
  | 'agents'
  | 'lab'
  | 'setup'
  | 'learn'

/** Where an address of the old console lives now. */
export function fromLegacy(view: string | undefined, id?: string | null): { section: Section; parts: string[] } {
  const one = id ? [id] : []
  switch (view) {
    case 'inbox':
    case 'home':
    case undefined:
    case '':
      return { section: 'decide', parts: one }
    case 'activity':
      return { section: 'history', parts: id === 'analysis' ? ['insights'] : one }
    case 'run':
      return { section: 'history', parts: one }
    case 'audit':
      return { section: 'history', parts: ['log'] }
    case 'lab':
      return id ? { section: 'history', parts: [id, 'path'] } : { section: 'rules', parts: ['map'] }
    case 'test':
      return { section: 'agents', parts: id ? [id, 'test'] : [] }
    case 'rules':
      return { section: 'rules', parts: one }
    case 'agents':
      return { section: 'agents', parts: one }
    case 'setup':
      return { section: 'settings', parts: [] }
    case 'learn':
      return { section: 'guide', parts: one }
    default:
      return { section: 'decide', parts: [] }
  }
}

const decode = (part: string) => {
  try {
    return decodeURIComponent(part)
  } catch {
    return part
  }
}

export function parse(hash: string): Route {
  const [root, ...rest] = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decode)
  if (!root) return { landing: true, section: 'decide', parts: [] }
  if (root === 'console') return { landing: false, ...fromLegacy(rest[0], rest[1]) }
  // The component kit is a development page: `_kit` keeps it out of the way of real names.
  const name = root === '_kit' ? 'kit' : root
  // Anything unknown opens what is waiting, which is what the console is for.
  if (!(SECTIONS as readonly string[]).includes(name)) return { landing: false, section: 'decide', parts: [] }
  return { landing: false, section: name as Section, parts: rest }
}

export function format(section: Section, ...parts: (string | null | undefined)[]): string {
  const tail = parts.filter((p): p is string => Boolean(p)).map(encodeURIComponent)
  return ['#', section === 'kit' ? '_kit' : section, ...tail].join('/')
}

export interface Navigate {
  (section: Section, ...parts: (string | null | undefined)[]): void
  /** The same, without leaving an entry to go back to. */
  replace: (section: Section, ...parts: (string | null | undefined)[]) => void
  /** Leave the console for the start page. */
  out: () => void
}

let current = typeof window === 'undefined' ? parse('') : parse(window.location.hash)
const listeners = new Set<() => void>()

const LEGACY = /^#\/?console(\/|$)/

function sync() {
  current = parse(window.location.hash)
  // An address of the old console is rewritten to where the screen lives now.
  if (LEGACY.test(window.location.hash)) {
    const url = window.location.pathname + window.location.search + format(current.section, ...current.parts)
    window.history.replaceState(null, '', url)
  }
  listeners.forEach((notify) => notify())
}

function move(hash: string, replace = false) {
  const url = window.location.pathname + window.location.search + hash
  if (url === window.location.pathname + window.location.search + window.location.hash) return
  window.history[replace ? 'replaceState' : 'pushState'](null, '', url)
  sync()
  window.scrollTo(0, 0)
}

export const navigate: Navigate = Object.assign(
  (section: Section, ...parts: (string | null | undefined)[]) => move(format(section, ...parts)),
  {
    replace: (section: Section, ...parts: (string | null | undefined)[]) =>
      move(format(section, ...parts), true),
    out: () => move(''),
  },
)

/** A link's address and what a plain click on it does; a click with a modifier opens a tab. */
export function link(section: Section, ...parts: (string | null | undefined)[]) {
  return {
    href: format(section, ...parts),
    onClick: (e: { defaultPrevented: boolean; button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; preventDefault: () => void }) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      navigate(section, ...parts)
      // A link opens another screen: reading starts at its top, for a keyboard and a screen
      // reader as much as for the eye.
      document.getElementById('content')?.focus({ preventScroll: true })
    },
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', sync)
  window.addEventListener('popstate', sync)
  if (LEGACY.test(window.location.hash)) sync()
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, () => current)
}
