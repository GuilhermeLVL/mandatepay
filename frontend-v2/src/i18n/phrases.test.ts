// Screens brought over from the old console keep their English sentences and look them up
// with `tr`. A sentence with no entry would silently stay in English, so every one written
// as a literal in such a screen is checked here.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import * as pt from './phrases.pt-BR'

const SRC = fileURLToPath(new URL('..', import.meta.url))

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return ['core', 'i18n', 'kit'].includes(entry.name) ? [] : files(path)
    return /\.tsx?$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : []
  })
}

// `tr('…')`, and the props and tags of the ported screens that hand their text to `tr`.
const PATTERNS = [
  /\btr\(\s*'((?:[^'\\]|\\.)+)'\s*\)/g,
  /\btr\(\s*"((?:[^"\\]|\\.)+)"\s*\)/g,
  /\b(?:title|note|label): '((?:[^'\\]|\\.)+)'/g,
  /<(?:Question|Stat|Empty)\b[^>]*?\b(?:title|note|label)="([^"]+)"/g,
  /<(?:Question|Stat)\b[\s\S]*?\bnote="([^"]+)"/g,
  /<Empty>([^<{]+)<\/Empty>/g,
]

const known = (text: string) =>
  text in pt.exact ||
  text.toLowerCase() in Object.fromEntries(Object.keys(pt.exact).map((k) => [k.toLowerCase(), 1])) ||
  pt.patterns.some(([pattern]) => pattern.test(text))

describe('sentences looked up with tr', () => {
  const marked = files(SRC).filter((path) => readFileSync(path, 'utf8').includes('looked up with `tr`'))

  it('finds the screens that use the phrase table', () => {
    expect(marked.length).toBeGreaterThan(0)
  })

  it('can tell a sentence that has no entry', () => {
    expect(known('Where did every request go?')).toBe(true)
    expect(known('This sentence was never put in the table.')).toBe(false)
  })

  it.each(marked.map((path) => [path.slice(SRC.length)]))('%s has Portuguese for every sentence', (name) => {
    const source = readFileSync(join(SRC, name), 'utf8')
    const texts = new Set<string>()
    for (const pattern of PATTERNS) {
      for (const match of source.matchAll(pattern)) texts.add(match[1].replace(/\\'/g, "'").replace(/\s+/g, ' ').trim())
    }
    const missing = [...texts].filter((text) => /[a-z]{3}/i.test(text) && !known(text))
    expect(missing).toEqual([])
  })
})
