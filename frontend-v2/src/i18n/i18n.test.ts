import { afterAll, describe, expect, it } from 'vitest'
import { en } from './en'
import { setLang, t, tn, tr } from './index'
import { ptBR } from './pt-BR'

afterAll(() => setLang('en'))

const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('what the screens say', () => {
  it('has the same keys in both languages', () => {
    expect(Object.keys(ptBR).sort()).toEqual(Object.keys(en).sort())
  })

  it('takes the same values in both languages', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(holes(ptBR[key]), key).toEqual(holes(en[key]))
    }
  })

  it('leaves no text empty', () => {
    for (const [key, text] of [...Object.entries(en), ...Object.entries(ptBR)]) {
      expect(text.trim(), key).not.toBe('')
    }
  })

  it('has both forms of every sentence about a count', () => {
    const keys = Object.keys(en)
    for (const key of keys.filter((k) => k.endsWith('.one'))) {
      expect(keys, key).toContain(key.replace(/\.one$/, '.other'))
    }
  })

  it('fills in values and picks the form for the count', () => {
    setLang('en')
    expect(t('shell.signedInAs', { name: 'ana' })).toBe('Signed in as ana')
    expect(tn('nav.waiting', 1)).toBe('1 request waiting for you')
    expect(tn('nav.waiting', 3)).toBe('3 requests waiting for you')
    setLang('pt-BR')
    expect(tn('nav.waiting', 1)).toBe('1 pedido esperando você')
    expect(tn('nav.waiting', 0)).toBe('0 pedidos esperando você')
  })
})

describe('sentences that arrive in English', () => {
  it('are left alone in English', () => {
    setLang('en')
    expect(tr('Waiting for you')).toBe('Waiting for you')
  })

  it('are looked up in Portuguese, with their values', () => {
    setLang('pt-BR')
    expect(tr('Waiting for you')).not.toBe('Waiting for you')
    expect(tr('Amount is in BRL, limits are in USD.')).toBe('O valor está em BRL, os limites estão em USD.')
  })

  it('stay as written when nobody has an entry for them', () => {
    setLang('pt-BR')
    expect(tr('Pagar a nota INV-2041')).toBe('Pagar a nota INV-2041')
  })
})
