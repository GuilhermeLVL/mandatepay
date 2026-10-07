import { describe, expect, it } from 'vitest'
import { bounded, isTest, toMatch, toRows, type Node } from './conditions'
import { exact as es } from './i18n/es'
import { exact as pt } from './i18n/pt-BR'
import { AREAS, TEMPLATES, TEMPLATE_TEXTS, find, needs } from './templates'

const depth = (node: Node): number =>
  isTest(node) ? 0 : 1 + Math.max(...('all' in node ? node.all : node.any).map(depth))

describe('templates', () => {
  it('names each template once and puts it in a known area', () => {
    const ids = TEMPLATES.map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
    const areas = AREAS.map((a) => a.id)
    for (const x of TEMPLATES) expect(areas).toContain(x.area)
    for (const a of areas) expect(TEMPLATES.some((x) => x.area === a)).toBe(true)
  })

  it('holds only rules the form can show and send back unchanged', () => {
    for (const x of TEMPLATES) {
      expect(x.rules.length).toBeGreaterThan(0)
      for (const rule of x.rules) {
        const { rows, deep } = toRows({ when: {}, match: rule.match })
        expect(deep, x.id).toBe(false)
        expect(depth(rule.match), x.id).toBeLessThanOrEqual(2)
        expect(toMatch(rows), x.id).toEqual(rule.match)
      }
    }
  })

  it('never lets a request through on its own word', () => {
    // "Goes through alone" would have to be bounded and could not read what the request says.
    for (const x of TEMPLATES)
      for (const rule of x.rules)
        if (rule.then === 'allow') {
          expect(bounded(toRows({ when: {}, match: rule.match }).rows), x.id).toBe(true)
          expect(needs(x), x.id).toEqual([])
        }
  })

  it('gives every rule of a set a name of its own', () => {
    for (const x of TEMPLATES.filter((y) => y.rules.length > 1)) {
      const names = x.rules.map((r) => r.name)
      expect(names.every(Boolean), x.id).toBe(true)
      expect(new Set(names).size, x.id).toBe(names.length)
    }
  })

  it('is written in the three languages', () => {
    for (const text of TEMPLATE_TEXTS) {
      expect(pt[text], text).toBeTruthy()
      expect(es[text], text).toBeTruthy()
    }
  })

  it('lists the fields the agent has to send', () => {
    const one = TEMPLATES.find((x) => x.id === 'no-return')!
    expect(needs(one)).toEqual(['return_required', 'return_received'])
    expect(needs(TEMPLATES.find((x) => x.id === 'big-refund')!)).toEqual([])
  })

  it('finds by area and by what the text says in the language on screen', () => {
    expect(find('brazil', '', (s) => s).every((x) => x.area === 'brazil')).toBe(true)
    expect(find('all', 'boleto', (s) => pt[s] ?? s).map((x) => x.id)).toEqual(['boleto-cnpj'])
    expect(find('all', 'po_number', (s) => s).map((x) => x.id)).toEqual(['no-po'])
    expect(find('sales', 'boleto', (s) => s)).toEqual([])
  })
})
