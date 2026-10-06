/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { afterAll, describe, expect, it } from 'vitest'
import * as es from './es'
import { localize, setLang, tr } from './index'
import * as ptBR from './pt-BR'

afterAll(() => setLang('en'))

describe('tr', () => {
  it('leaves English alone', () => {
    setLang('en')
    expect(tr('Approve')).toBe('Approve')
  })

  it('translates fixed text and keeps the spaces around a fragment', () => {
    setLang('pt-BR')
    expect(tr('Approve')).toBe('Aprovar')
    expect(tr(' of ')).toBe(' de ')
    expect(tr('Read a\n  dispute')).toBe('Ler uma disputa')
  })

  it('fills values into text the backend writes', () => {
    setLang('pt-BR')
    expect(tr('Amount 900 is above the limit of 500.')).toBe(
      'O valor 900 está acima do limite de 500.',
    )
    expect(tr('Done at PayPal: read a dispute')).toBe('Feito no PayPal: ler uma disputa')
  })

  it('translates several reasons joined into one line', () => {
    setLang('pt-BR')
    const joined =
      'Recipient outside the allowed domains: a@x.example. ' +
      'Recipient taken from text the agent read, not from the PayPal record: a@x.example.'
    expect(tr(joined)).toBe(
      'Destinatário fora dos domínios permitidos: a@x.example. ' +
        'Destinatário tirado do texto que o agente leu, não do registro do PayPal: a@x.example.',
    )
  })

  it('gives up quickly on long text with many sentences', () => {
    setLang('pt-BR')
    // What a hostile customer message looks like to the translator: nothing matches, and
    // every sentence break is another place it could have split.
    for (const count of [11, 40, 400]) {
      const message = Array.from({ length: count }, (_, i) => `Amount ${i} is fine`).join('. ')
      const started = performance.now()
      expect(tr(message)).toBe(message)
      expect(performance.now() - started).toBeLessThan(200)
    }
  })

  it('still translates a short run of reasons where only the whole line matches', () => {
    setLang('pt-BR')
    expect(tr('Rejected by gui. Not today')).toBe('Rejeitado por gui. Not today')
  })

  it('returns text it does not know unchanged', () => {
    setLang('es')
    expect(tr('billing@payments-verify.example')).toBe('billing@payments-verify.example')
  })
})

describe('localize', () => {
  it('translates children and labels of DOM elements, and nothing else', () => {
    setLang('es')
    expect(localize('button', { children: ['Approve', 7], title: 'Reject' })).toEqual({
      children: ['Aprobar', 7],
      title: 'Rechazar',
    })
    const props = { children: 'Approve' }
    expect(localize(() => null, props)).toBe(props)
    expect(localize('span', { translate: 'no', children: 'Pay' })).toEqual({
      translate: 'no',
      children: 'Pay',
    })
  })
})

describe('locales', () => {
  it('cover the same text', () => {
    expect(Object.keys(es.exact).sort()).toEqual(Object.keys(ptBR.exact).sort())
    expect(es.patterns.map(([p]) => p.source)).toEqual(ptBR.patterns.map(([p]) => p.source))
  })

  it('have an entry for every piece of static text in the components', () => {
    const dir = fileURLToPath(new URL('..', import.meta.url))
    const missing: string[] = []
    for (const name of readdirSync(dir).filter((f) => f.endsWith('.tsx'))) {
      const source = ts.createSourceFile(
        name,
        readFileSync(join(dir, name), 'utf8'),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      )
      const visit = (node: ts.Node) => {
        if (ts.isJsxText(node)) {
          const text = node.text.replace(/\s+/g, ' ').trim()
          // Punctuation, the brand name and the like need no translation.
          if (/[A-Za-z]{2}/.test(text) && text !== 'Mandate' && !(text in ptBR.exact)) {
            missing.push(`${name}: ${text}`)
          }
        }
        ts.forEachChild(node, visit)
      }
      visit(source)
    }
    expect(missing).toEqual([])
  })
})
