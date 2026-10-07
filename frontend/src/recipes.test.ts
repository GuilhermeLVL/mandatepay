import { describe, expect, it } from 'vitest'
import { exact as es } from './i18n/es'
import { exact as pt } from './i18n/pt-BR'
import { RECIPES, RECIPE_TEXTS, body, templatesOf } from './recipes'
import { needs } from './templates'

describe('recipes', () => {
  it('names each agent once, the way a request and a key can carry it', () => {
    const ids = RECIPES.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9_]{1,40}$/)
  })

  it('points only at templates that exist', () => {
    for (const r of RECIPES) {
      expect(r.templates.length, r.id).toBeGreaterThan(0)
      expect(templatesOf(r).map((t) => t.id), r.id).toEqual(r.templates)
    }
  })

  it('sends a request the server takes: short keys, text values, a number as amount', () => {
    for (const r of RECIPES) {
      const sent = JSON.parse(body(r))
      expect(sent.agent).toBe(r.id)
      expect(Number(sent.amount), r.id).toBeGreaterThan(0)
      expect(Object.keys(sent.fields).length, r.id).toBeLessThanOrEqual(20)
      for (const [key, value] of Object.entries(sent.fields)) {
        expect(key, r.id).toMatch(/^[a-z0-9_]{1,40}$/)
        expect(typeof value, r.id).toBe('string')
      }
    }
  })

  it('sends at least one field its own rules read', () => {
    for (const r of RECIPES) {
      const read = new Set(templatesOf(r).flatMap(needs))
      if (read.size === 0) continue
      expect(Object.keys(r.sample.fields).some((k) => read.has(k)), r.id).toBe(true)
    }
  })

  it('is written in the three languages', () => {
    for (const text of RECIPE_TEXTS) {
      expect(pt[text], text).toBeTruthy()
      expect(es[text], text).toBeTruthy()
    }
  })
})
