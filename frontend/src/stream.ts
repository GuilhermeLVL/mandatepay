// A reader for a server-sent event stream that goes through `fetch`, so the request can carry
// the sign-in header. The browser's own EventSource cannot, and a code in the address would end
// up in logs and history.

/** Takes what has arrived so far and returns the complete messages in it and what is left. */
export function splitEvents(buffer: string): { messages: string[]; rest: string } {
  const blocks = buffer.replace(/\r\n/g, '\n').split('\n\n')
  const rest = blocks.pop() ?? ''
  const messages = blocks
    .map((block) =>
      block
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).replace(/^ /, ''))
        .join('\n'),
    )
    .filter(Boolean)
  return { messages, rest }
}

interface Handlers {
  headers: () => Record<string, string>
  onMessage: (data: string) => void
  onOpen: () => void
  onError: () => void
}

/** Follows a stream until closed, coming back after a pause whenever the connection drops. */
export function follow(url: string, { headers, onMessage, onOpen, onError }: Handlers): () => void {
  const stop = new AbortController()
  let retry: number | undefined

  async function connect() {
    try {
      const response = await fetch(url, {
        headers: { Accept: 'text/event-stream', ...headers() },
        signal: stop.signal,
      })
      if (!response.ok || !response.body) throw new Error(String(response.status))
      onOpen()
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        const { messages, rest } = splitEvents(buffer + value)
        buffer = rest
        messages.forEach(onMessage)
      }
      throw new Error('closed')
    } catch {
      if (stop.signal.aborted) return
      onError()
      retry = window.setTimeout(connect, 2000)
    }
  }

  connect()
  return () => {
    window.clearTimeout(retry)
    stop.abort()
  }
}
