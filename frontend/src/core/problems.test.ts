import { afterEach, describe, expect, it } from 'vitest'
import { setLang, tr } from '../i18n'
import { problem } from './problems'

afterEach(() => setLang('en'))

describe('problem', () => {
  it('passes on what the server itself said', () => {
    expect(problem(409, { detail: 'This request was already answered.' })).toBe('This request was already answered.')
  })

  it('names the field of a check and says what is wrong with it', () => {
    const detail = [
      { type: 'string_too_long', loc: ['body', 'name'], msg: 'String should have at most 80 characters', ctx: { max_length: 80 } },
      { type: 'greater_than', loc: ['body', 'amount'], msg: 'Input should be greater than 0', ctx: { gt: 0 } },
      { type: 'string_too_long', loc: ['body', 'fields', 'invoice_number'], msg: '…', ctx: { max_length: 200 } },
      { type: 'value_error', loc: ['body'], msg: "Value error, Rule 'Big' asks for 2 people of 'Finance', which has 1." },
    ]
    expect(problem(422, { detail })).toBe(
      "Name is too long (at most 80 characters). Amount must be more than 0. Field 'invoice_number' is too long (at most 200 characters). Rule 'Big' asks for 2 people of 'Finance', which has 1.",
    )
  })

  it('says something a person can act on when the server said nothing', () => {
    expect(problem(500, null)).toBe('The server had a problem (500). Try again in a moment.')
    expect(problem(403, {})).toBe('You are not allowed to do this.')
    expect(problem(418, null)).toBe('The request was refused (418).')
  })

  it('is said in the language of the page', () => {
    setLang('pt-BR')
    const detail = [
      { type: 'string_too_long', loc: ['body', 'name'], ctx: { max_length: 80 } },
      { type: 'missing', loc: ['body', 'amount'] },
    ]
    expect(tr(problem(422, { detail }))).toBe('Nome é longo demais (no máximo 80 caracteres). Valor está faltando.')
    expect(tr(problem(502, null))).toBe('O servidor teve um problema (502). Tente de novo em instantes.')
  })
})
