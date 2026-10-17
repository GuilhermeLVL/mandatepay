import { ArrowUp, Mic, Paperclip, Square, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useSetup } from '@/data/queries'
import { getLang, t } from '@/i18n'
import { IconButton, Textarea, cx, toast } from '@/ui'
import { assistant, useAssistant } from './store'
import { useDictation } from './useDictation'

// What the server takes (app/assistant/documents.py).
const MAX_FILES = 12
const MAX_BYTES = 4_000_000
const ACCEPT = '.pdf,.txt,.md,.csv,.tsv,.json,.log,.eml,.html,.htm,.xml'

interface Held {
  name: string
  // The bytes, base64.
  data: string
}

/** The bytes of a file as base64, read in the browser: a file is sent only when the person sends. */
function encode(file: File): Promise<Held> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error(t('assistant.files.unread', { name: file.name })))
    reader.onload = () => resolve({ name: file.name, data: String(reader.result).split(',')[1] ?? '' })
    reader.readAsDataURL(file)
  })
}

/**
 * Where a person says what they want: typed, spoken or with documents attached. A document is
 * sent to the model this server is connected to, and the composer says so before it goes.
 */
export function Composer({ autoFocus }: { autoFocus?: boolean }) {
  const { turns } = useAssistant()
  const working = turns.some((turn) => turn.working)
  const [text, setText] = useState('')
  const [files, setFiles] = useState<Held[]>([])
  const picker = useRef<HTMLInputElement>(null)
  const setup = useSetup().data
  const models = (setup?.models ?? []).filter((m) => m.configured && m.order !== null).map((m) => m.label)

  function send(said = text) {
    if (working || (!said.trim() && !files.length)) return
    void assistant.ask(said, files)
    setText('')
    setFiles([])
  }

  const voice = useDictation(getLang() === 'pt-BR' ? 'pt-BR' : 'en-US', setText, (heard) => send(heard))

  async function attach(list: FileList | null) {
    const picked = Array.from(list ?? [])
    const large = picked.find((file) => file.size > MAX_BYTES)
    if (large) toast.error(t('assistant.files.large', { name: large.name }))
    const fits = picked.filter((file) => file.size <= MAX_BYTES).slice(0, MAX_FILES - files.length)
    if (picked.length - (large ? 1 : 0) > fits.length) toast.error(t('assistant.files.many', { count: MAX_FILES }))
    try {
      const read = await Promise.all(fits.map(encode))
      setFiles((held) => [...held, ...read.filter((one) => !held.some((h) => h.name === one.name))])
    } catch (problem) {
      toast.error(problem)
    }
    if (picker.current) picker.current.value = ''
  }

  return (
    <div
      className="flex flex-col gap-2 border-t border-line bg-sheet px-4 py-3"
      // A file dropped anywhere on the composer is attached.
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        void attach(e.dataTransfer.files)
      }}
    >
      {files.length > 0 && (
        <>
          <ul className="flex flex-wrap gap-1.5">
            {files.map((file) => (
              <li key={file.name} className="inline-flex max-w-full items-center gap-1 rounded-full bg-brand-soft py-0.5 pr-1 pl-2.5 text-xs font-semibold text-brand-deep">
                <span translate="no" className="truncate">
                  {file.name}
                </span>
                <button
                  type="button"
                  aria-label={t('assistant.files.remove', { name: file.name })}
                  onClick={() => setFiles(files.filter((one) => one !== file))}
                  className="target pressable grid size-5 place-items-center rounded-full hover:bg-brand/15"
                >
                  <X className="size-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">
            {t('assistant.files.note')} <span translate="no">{models.join(', ') || '-'}</span>.
          </p>
        </>
      )}
      <div className="flex items-end gap-2">
        <Textarea
          rows={files.length ? 1 : 2}
          maxLength={500}
          autoFocus={autoFocus}
          aria-label={t('assistant.ask.label')}
          placeholder={t(voice.listening ? 'assistant.listening' : files.length ? 'assistant.ask.files' : 'assistant.ask.placeholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send()
            }
          }}
          className="resize-none"
        />
        <input ref={picker} type="file" multiple accept={ACCEPT} hidden onChange={(e) => void attach(e.target.files)} />
        <IconButton label={t('assistant.files.attach')} onClick={() => picker.current?.click()} disabled={working}>
          <Paperclip className="size-4" aria-hidden />
        </IconButton>
        {voice.supported && (
          <IconButton
            label={t(voice.listening ? 'assistant.voice.stop' : 'assistant.voice.start')}
            aria-pressed={voice.listening}
            onClick={voice.listening ? voice.stop : voice.start}
            disabled={working}
            className={cx(voice.listening && 'pulse border-stop bg-stop-soft text-stop')}
          >
            <Mic className="size-4" aria-hidden />
          </IconButton>
        )}
        {working ? (
          <IconButton label={t('assistant.stop')} variant="secondary" onClick={assistant.stop}>
            <Square className="size-4" aria-hidden />
          </IconButton>
        ) : (
          <IconButton label={t('assistant.send')} variant="primary" onClick={() => send()} disabled={!text.trim() && !files.length}>
            <ArrowUp className="size-4" aria-hidden />
          </IconButton>
        )}
      </div>
      {voice.problem && (
        <p role="alert" className="text-xs font-semibold text-stop">
          {t(voice.problem === 'denied' ? 'assistant.voice.denied' : 'assistant.voice.failed')}
        </p>
      )}
    </div>
  )
}
