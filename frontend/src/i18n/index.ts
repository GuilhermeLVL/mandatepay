// Interface language. Two kinds of text, two ways in:
//   t('key')   what a screen says, written per language in en.ts and pt-BR.ts;
//   tr('text') a sentence that arrives in English, from the server or from the modules in
//              core/ that describe a request, looked up in the phrase table.
import { useSyncExternalStore } from 'react'
import { en } from './en'
import { ptBR } from './pt-BR'

export type Key = keyof typeof en
export type Messages = Record<Key, string>
export type Translate = (text: string) => string
export type Pattern = [RegExp, string | ((match: RegExpMatchArray, tr: Translate) => string)]

export const LANGUAGES = { en: 'English', 'pt-BR': 'Português' } as const
export type Lang = keyof typeof LANGUAGES

const MESSAGES: Record<Lang, Messages> = { en, 'pt-BR': ptBR }
const STORE_KEY = 'mandatepay.lang'

function initial(): Lang {
  try {
    const saved = localStorage.getItem(STORE_KEY)
    if (saved && saved in LANGUAGES) return saved as Lang
  } catch {
    // No storage (private mode, tests): fall through to the browser's language.
  }
  const browser = typeof navigator === 'undefined' ? '' : navigator.language.toLowerCase()
  return browser.startsWith('pt') ? 'pt-BR' : 'en'
}

let lang: Lang = initial()

// The phrase table is large and only Portuguese needs it, so it is fetched when that language
// is first used. Until it arrives a sentence stays in English.
interface Phrases {
  exact: Record<string, string>
  patterns: Pattern[]
}
let phrases: Phrases | null = null
let loading: Promise<void> | null = null

/** Resolves once the current language has everything it needs to be shown. */
export function ready(): Promise<void> {
  if (lang === 'en' || phrases) return Promise.resolve()
  loading ??= import('./phrases.pt-BR').then((table) => {
    phrases = table
    cache.clear()
    lowered = null
    listeners.forEach((notify) => notify())
  })
  return loading
}
const listeners = new Set<() => void>()
const cache = new Map<string, string>()
let lowered: Map<string, string> | null = null

export const getLang = (): Lang => lang

/** Locale tag for numbers, dates and times. */
export const numberLocale = (): string => (lang === 'en' ? 'en-US' : lang)

export function setLang(next: Lang): void {
  lang = next
  cache.clear()
  lowered = null
  try {
    localStorage.setItem(STORE_KEY, next)
  } catch {
    // Not saved; the choice lasts for this visit.
  }
  if (typeof document !== 'undefined') document.documentElement.lang = next
  // Everything is drawn again now, and once more when the phrase table arrives.
  listeners.forEach((notify) => notify())
  void ready()
}

/** The language, for the one component that redraws everything under it on a switch. */
export function useLang(): string {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify)
      return () => listeners.delete(notify)
    },
    // Changes when the language does and again when its phrase table has arrived.
    () => (lang === 'en' || phrases ? lang : `${lang}:loading`),
  )
}

if (typeof document !== 'undefined') document.documentElement.lang = lang

type Params = Record<string, string | number>

const fill = (text: string, params?: Params) =>
  params ? text.replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole)) : text

/** What a screen says, in the current language. `{name}` takes a value from `params`. */
export function t(key: Key, params?: Params): string {
  return fill(MESSAGES[lang][key] ?? en[key] ?? key, params)
}

type CountBase = Key extends infer K ? (K extends `${infer B}.one` ? B : never) : never

/** A sentence about a count: `<key>.one` for exactly one, `<key>.other` for the rest. */
export function tn(key: CountBase, count: number, params?: Params): string {
  const form = (count === 1 ? `${key}.one` : `${key}.other`) as Key
  return t(form, { count, ...params })
}

// Text from the server and from core/ is short. Anything longer is something a customer or a
// model wrote, which is shown as written, so it is not worth a single regular expression.
const MAX_LENGTH = 400
const MAX_SENTENCES = 12
const MAX_CACHED = 5000

/** One sentence or label: fixed text first, then text with values in it. */
function single(table: Phrases, text: string): string | undefined {
  const exact = table.exact[text]
  if (exact !== undefined) return exact
  // "Read a dispute" also serves "read a dispute", as used inside a sentence.
  lowered ??= new Map(
    Object.entries(table.exact).map(([k, v]) => [k.toLowerCase(), v.charAt(0).toLowerCase() + v.slice(1)]),
  )
  if (text === text.toLowerCase()) {
    const lower = lowered.get(text)
    if (lower !== undefined) return lower
  }
  for (const [pattern, replacement] of table.patterns) {
    const match = text.match(pattern)
    if (match) {
      return typeof replacement === 'string' ? text.replace(pattern, replacement) : replacement(match, tr)
    }
  }
  return undefined
}

function lookup(table: Phrases, text: string): string | undefined {
  if (text.length > MAX_LENGTH) return undefined
  const parts = text.split('. ')
  if (parts.length === 1 || parts.length > MAX_SENTENCES) return single(table, text)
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
      const head = single(table, parts.slice(start, end + 1).join('. ') + (last ? '' : '.'))
      if (head !== undefined) {
        from[start] = last ? head : `${head} ${rest}`
        break
      }
    }
  }
  return from[0] ?? undefined
}

/** A sentence that arrived in English, in the current language; unchanged when there is no entry. */
export function tr(text: string): string {
  if (lang === 'en' || !phrases) return text
  const hit = cache.get(text)
  if (hit !== undefined) return hit
  const core = text.replace(/\s+/g, ' ').trim()
  let result = text
  if (core) {
    const found = lookup(phrases, core)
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
