import { CircleAlert, CircleCheck, FileSearch, LoaderCircle, Sparkles, Trash2, X } from 'lucide-react'
import { Component, useEffect, useRef, type ReactNode } from 'react'
import { BUILT_IN } from '@/core/conditions'
import { useFields } from '@/data/queries'
import { t, tr, type Key } from '@/i18n'
import { IconButton, Note, cx } from '@/ui'
import { Result } from './Cards'
import { Composer } from './Composer'
import { assistant, useAssistant, type Step, type Turn } from './store'

/** What a step is about, next to its name: the file it reads, the sentence it drafts from. */
function about(step: Step): string | null {
  const args = step.args ?? {}
  const value = args.name ?? args.sentence ?? args.about ?? args.run_id ?? args.view
  return typeof value === 'string' ? value : null
}

/**
 * A result that cannot be drawn says so in its own box. What a model's answer leads to on the
 * screen is the least certain thing here, and it must never take the console down with it.
 */
class Shown extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() {
    return { broken: true }
  }
  render() {
    return this.state.broken ? <Note tone="hold">{t('assistant.result.broken')}</Note> : this.props.children
  }
}

function StepLine({ step }: { step: Step }) {
  const Mark = step.state === 'running' ? LoaderCircle : step.state === 'done' ? CircleCheck : CircleAlert
  const hint = about(step)
  return (
    <p className="flex items-center gap-2 font-semibold">
      <Mark
        className={cx(
          'size-4 shrink-0',
          step.state === 'running' && 'spinner text-brand',
          step.state === 'done' && 'text-mint',
          step.state === 'failed' && 'text-hold',
        )}
        aria-hidden
      />
      <span className="min-w-0 truncate">
        {t(`assistant.tool.${step.tool}` as Key)}
        {hint && (
          <span translate="no" className="font-normal text-muted">
            {' '}
            {hint}
          </span>
        )}
      </span>
    </p>
  )
}

function Answer({ turn }: { turn: Turn }) {
  const catalog = useFields().data ?? BUILT_IN
  const waiting = turn.working && !turn.say && turn.steps.length === 0
  return (
    <div className="flex flex-col gap-3 text-sm">
      {waiting && (
        <p className="flex items-center gap-2 text-muted">
          <LoaderCircle className="spinner size-4 text-brand" aria-hidden />
          {t(turn.files.length ? 'assistant.reading' : 'assistant.thinking')}
        </p>
      )}
      {turn.say && (
        // The model's own words: shown as written.
        <p translate="no" className="max-w-prose wrap-anywhere">
          {turn.say}
        </p>
      )}
      {turn.steps.map((step) => (
        <div key={step.id} className="arrive flex flex-col gap-2 rounded-md border border-line bg-sheet px-3 py-3">
          <StepLine step={step} />
          {step.error && <Note tone="hold">{tr(step.error)}</Note>}
          {step.state !== 'running' && step.result && (
            <Shown>
              <Result step={step} catalog={catalog} />
            </Shown>
          )}
        </div>
      ))}
      {turn.error && (
        <Note tone="stop" live>
          {tr(turn.error)}
        </Note>
      )}
    </div>
  )
}

const STARTERS: Key[] = ['assistant.start.1', 'assistant.start.2', 'assistant.start.3', 'assistant.start.4']

/**
 * The assistant, at the side of whatever screen is open. It stays while the screen behind it
 * changes, which is how it can take a person somewhere and show them what it found there.
 * It looks up, shows, reads documents and drafts rules; anything that decides is a person's click.
 */
export function AssistantDock() {
  const { open, turns } = useAssistant()
  const working = turns.some((turn) => turn.working)
  const end = useRef<HTMLDivElement>(null)

  // Ctrl+K (or Cmd+K) opens and closes it from anywhere.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        assistant.toggle()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  // What just arrived is brought into view.
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [turns])

  if (!open)
    return (
      // The ring places its own turning layer, so where the button floats is said one level out.
      <div className="fixed right-4 bottom-24 z-30 rounded-full shadow-overlay md:bottom-6">
        <div className="aura rounded-full" data-busy={working}>
          <button
            type="button"
            onClick={assistant.open}
            title="Ctrl+K"
            className="target pressable inline-flex items-center gap-2 rounded-full bg-sheet px-4 py-2.5 text-sm font-bold text-brand-deep"
          >
            <Sparkles className="size-4" aria-hidden /> {t('assistant.name')}
          </button>
        </div>
      </div>
    )

  return (
    <aside
      aria-label={t('assistant.name')}
      className="arrive fixed inset-x-0 top-14 bottom-0 z-40 flex flex-col border-l border-line bg-wash shadow-overlay sm:left-auto sm:w-112"
    >
      <header className="flex items-center gap-2 border-b border-line bg-sheet px-4 py-2.5">
        <span className="aura grid size-8 place-items-center rounded-full" data-busy={working}>
          <span className="grid size-full place-items-center rounded-full bg-sheet">
            <Sparkles className="size-4 text-brand-deep" aria-hidden />
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">{t('assistant.name')}</h2>
          <p className="truncate text-xs text-muted" aria-live="polite">
            {t(working ? 'assistant.working' : 'assistant.ready')}
          </p>
        </div>
        {turns.length > 0 && (
          <IconButton label={t('assistant.clear')} onClick={assistant.clear}>
            <Trash2 className="size-4" aria-hidden />
          </IconButton>
        )}
        <IconButton label={t('common.close')} onClick={assistant.close}>
          <X className="size-5" aria-hidden />
        </IconButton>
      </header>

      <div className="scroll-thin flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-4 py-4">
        {turns.length === 0 && (
          <div className="flex flex-col gap-4 text-sm">
            <p className="max-w-prose text-muted">{t('assistant.intro')}</p>
            <ul className="flex flex-col gap-2">
              {STARTERS.map((key) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => void assistant.ask(t(key))}
                    className="target pressable w-full rounded-md border border-line bg-sheet px-3.5 py-2.5 text-left font-semibold hover:border-muted"
                  >
                    {t(key)}
                  </button>
                </li>
              ))}
            </ul>
            <p className="flex items-start gap-2 rounded-md border border-dashed border-muted/40 px-3.5 py-2.5 text-muted">
              <FileSearch className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t('assistant.intro.files')}
            </p>
            <p className="text-xs text-muted">{t('assistant.intro.limits')}</p>
          </div>
        )}
        {turns.map((turn) => (
          <section key={turn.id} className="flex flex-col gap-3">
            <div className="ml-8 self-end rounded-md bg-brand-deep px-3.5 py-2 text-sm text-white">
              {turn.text && <p className="wrap-anywhere">{turn.text}</p>}
              {turn.files.length > 0 && (
                <p translate="no" className="text-xs opacity-80 wrap-anywhere">
                  {turn.files.join(', ')}
                </p>
              )}
            </div>
            <Answer turn={turn} />
          </section>
        ))}
        <div ref={end} />
      </div>

      <Composer autoFocus />
    </aside>
  )
}
