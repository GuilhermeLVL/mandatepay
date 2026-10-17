// Speaking instead of typing, with what the browser already has. Chrome, Edge and Safari
// turn speech into text themselves (and send the sound to their own service to do it);
// where a browser cannot, `supported` is false and no microphone is shown.
import { useEffect, useRef, useState } from 'react'

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onend: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

const Engine = (): (new () => Recognition) | undefined => {
  if (typeof window === 'undefined') return undefined
  const scope = window as unknown as Record<string, new () => Recognition>
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition
}

/**
 * `onText` gets what was heard so far, again and again while the person speaks; `onDone` gets
 * the whole of it when they stop. `problem` is why listening ended early: "denied" when the
 * microphone was refused, "failed" for anything else.
 */
export function useDictation(lang: string, onText: (text: string) => void, onDone: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [problem, setProblem] = useState<'denied' | 'failed' | null>(null)
  const engine = useRef<Recognition | null>(null)
  const heard = useRef('')
  // The latest callbacks, without starting to listen again each time they change.
  const text = useRef(onText)
  const done = useRef(onDone)
  useEffect(() => {
    text.current = onText
    done.current = onDone
  })
  useEffect(() => () => engine.current?.abort(), [])

  function start() {
    const Make = Engine()
    if (!Make || listening) return
    const recognition = new Make()
    recognition.lang = lang
    recognition.continuous = false
    recognition.interimResults = true
    heard.current = ''
    recognition.onresult = (event) => {
      heard.current = Array.from(event.results, (result) => result[0].transcript).join(' ').trim()
      text.current(heard.current)
    }
    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return
      setProblem(event.error === 'not-allowed' || event.error === 'service-not-allowed' ? 'denied' : 'failed')
    }
    recognition.onend = () => {
      setListening(false)
      engine.current = null
      if (heard.current) done.current(heard.current)
    }
    engine.current = recognition
    setProblem(null)
    setListening(true)
    try {
      recognition.start()
    } catch {
      setListening(false)
      setProblem('failed')
    }
  }

  return { supported: Boolean(Engine()), listening, problem, start, stop: () => engine.current?.stop() }
}
