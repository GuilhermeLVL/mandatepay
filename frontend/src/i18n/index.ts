// Interface language. Components are written in English; text is swapped as elements are
// created (see jsx-runtime.ts), so no component has to call a translate function.
//
// A locale is two tables: `exact` for fixed text and `patterns` for text with values in it,
// which also covers reasons the backend writes. Anything with no entry stays in English.
import { Fragment, useSyncExternalStore } from 'react'
import * as es from './es'
import * as ptBR from './pt-BR'

export type Translate = (text: string) => string
export type Pattern = [RegExp, string | ((match: RegExpMatchArray, tr: Translate) => string)]
interface Locale {
  exact: Record<string, string>
  patterns: Pattern[]
}

export const LANGUAGES = { en: 'English', 'pt-BR': 'Português', es: 'Español' } as const
export type Lang = keyof typeof LANGUAGES

const LOCALES: Partial<Record<Lang, Locale>> = { 'pt-BR': ptBR, es }
const KEY = 'mandatepay.lang'

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && saved in LANGUAGES) return saved as Lang
  } catch {
    // No storage (private mode, tests): fall through to the browser's language.
  }
  const browser = typeof navigator === 'undefined' ? '' : navigator.language.toLowerCase()
  if (browser.startsWith('pt')) return 'pt-BR'
  if (browser.startsWith('es')) return 'es'
  return 'en'
}

let lang: Lang = initial()
const listeners = new Set<() => void>()
const cache = new Map<string, string>()
let lowered: Map<string, string> | null = null

export const getLang = (): Lang => lang

/** Locale tag for numbers, dates and times. */
export const numberLocale = (): string => (lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : lang)

export function setLang(next: Lang): void {
  lang = next
  cache.clear()
  lowered = null
  try {
    localStorage.setItem(KEY, next)
  } catch {
    // Not saved; the choice lasts for this visit.
  }
  if (typeof document !== 'undefined') document.documentElement.lang = next
  listeners.forEach((notify) => notify())
}

/** Subscribes a component to the language, so everything under it re-renders on a switch. */
export function useLang(): Lang {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    () => lang,
  )
}

if (typeof document !== 'undefined') document.documentElement.lang = lang

// Text from the interface and the backend is short. Anything longer is something a customer or
// a model wrote, which is shown as written, so it is not worth a single regular expression.
const MAX_LENGTH = 400
const MAX_SENTENCES = 12
const MAX_CACHED = 5000

/** One sentence or label: fixed text first, then text with values in it. */
function single(locale: Locale, text: string): string | undefined {
  const exact = locale.exact[text]
  if (exact !== undefined) return exact
  // "Read a dispute" also serves "read a dispute", as used inside a sentence.
  if (!lowered) {
    lowered = new Map(
      Object.entries(locale.exact).map(([k, v]) => [
        k.toLowerCase(),
        v.charAt(0).toLowerCase() + v.slice(1),
      ]),
    )
  }
  if (text === text.toLowerCase()) {
    const lower = lowered.get(text)
    if (lower !== undefined) return lower
  }
  for (const [pattern, replacement] of locale.patterns) {
    const match = text.match(pattern)
    if (match) {
      return typeof replacement === 'string'
        ? text.replace(pattern, replacement)
        : replacement(match, tr)
    }
  }
  return undefined
}

function lookup(locale: Locale, text: string): string | undefined {
  if (text.length > MAX_LENGTH) return undefined
  const parts = text.split('. ')
  if (parts.length === 1 || parts.length > MAX_SENTENCES) return single(locale, text)
  // Several reasons joined into one line: translate them one by one, shortest first, since a
  // pattern's open-ended value would otherwise swallow the rest of the line. `from[i]` is the
  // translation of everything from sentence i on (null when there is none), filled from the
  // end, so each stretch of sentences is looked up once.
  const from: (string | null)[] = Array(parts.length + 1).fill(null)
  from[parts.length] = ''
  for (let start = parts.length - 1; start >= 0; start--) {
    for (let end = start; end < parts.length; end++) {
      const rest = from[end + 1]
      if (rest === null) continue
      const last = end === parts.length - 1
      const head = single(locale, parts.slice(start, end + 1).join('. ') + (last ? '' : '.'))
      if (head !== undefined) {
        from[start] = last ? head : `${head} ${rest}`
        break
      }
    }
  }
  return from[0] ?? undefined
}

/** One piece of text in the current language, or unchanged when there is no entry for it. */
export function tr(text: string): string {
  const locale = LOCALES[lang]
  if (!locale) return text
  const hit = cache.get(text)
  if (hit !== undefined) return hit
  const core = text.replace(/\s+/g, ' ').trim()
  let result = text
  if (core) {
    const found = lookup(locale, core)
    if (found !== undefined) {
      // Spaces around a fragment separate it from its neighbours; keep them.
      result = text.match(/^\s*/)![0] + found + text.match(/\s*$/)![0]
    }
  }
  // Text nobody has an entry for also lands here; do not let it pile up.
  if (cache.size >= MAX_CACHED) cache.clear()
  cache.set(text, result)
  return result
}

const ATTRIBUTES = ['placeholder', 'title', 'aria-label', 'alt']
const VERBATIM = new Set(['code', 'pre', 'script', 'style', 'textarea'])

type Props = Record<string, unknown>

/** Props of a DOM element with their text put in the current language. */
export function localize(type: unknown, props: Props | null): Props | null {
  // DOM elements and fragments: text handed to a component is translated where it lands.
  if (lang === 'en' || !props || (typeof type !== 'string' && type !== Fragment)) return props
  if (typeof type === 'string' && VERBATIM.has(type)) return props
  // The standard HTML opt-out: names and brands stay as written.
  if (props.translate === 'no') return props
  let next: Props | null = null
  const set = (key: string, value: unknown) => {
    next ??= { ...props }
    next[key] = value
  }
  const { children } = props
  if (typeof children === 'string') {
    const done = tr(children)
    if (done !== children) set('children', done)
  } else if (Array.isArray(children) && children.some((c) => typeof c === 'string')) {
    set(
      'children',
      children.map((c) => (typeof c === 'string' ? tr(c) : c)),
    )
  }
  for (const name of ATTRIBUTES) {
    const value = props[name]
    if (typeof value === 'string') {
      const done = tr(value)
      if (done !== value) set(name, done)
    }
  }
  return next ?? props
}
