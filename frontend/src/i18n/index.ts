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

function lookup(locale: Locale, text: string): string | undefined {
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
  // Several reasons joined into one line: translate them one by one. Tried before the
  // patterns, whose open-ended values would otherwise swallow the rest of the line.
  for (let at = text.indexOf('. '); at !== -1; at = text.indexOf('. ', at + 1)) {
    const head = lookup(locale, text.slice(0, at + 1))
    if (head === undefined) continue
    const tail = lookup(locale, text.slice(at + 2))
    if (tail !== undefined) return `${head} ${tail}`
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
