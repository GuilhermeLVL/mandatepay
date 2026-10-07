import { describe, expect, it } from 'vitest'
import { splitEvents } from './stream'

describe('splitEvents', () => {
  it('returns each complete message and keeps the unfinished tail', () => {
    const { messages, rest } = splitEvents('data: {"seq":1}\n\ndata: {"seq":2}\n\ndata: {"se')
    expect(messages).toEqual(['{"seq":1}', '{"seq":2}'])
    expect(rest).toBe('data: {"se')
  })

  it('joins what arrived in pieces', () => {
    const first = splitEvents('data: {"seq"')
    expect(first.messages).toEqual([])
    const second = splitEvents(first.rest + ':3}\n\n')
    expect(second.messages).toEqual(['{"seq":3}'])
    expect(second.rest).toBe('')
  })

  it('ignores comments and keep-alive lines, and accepts CRLF', () => {
    const { messages } = splitEvents(': ping\n\nevent: audit\r\ndata: {"seq":4}\r\n\r\n')
    expect(messages).toEqual(['{"seq":4}'])
  })

  it('joins a message sent over several data lines', () => {
    expect(splitEvents('data: a\ndata: b\n\n').messages).toEqual(['a\nb'])
  })
})
