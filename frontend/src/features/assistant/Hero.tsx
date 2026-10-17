import { ArrowUp, FileSearch, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { t, type Key } from '@/i18n'
import { Button, Input } from '@/ui'
import { assistant, useAssistant } from './store'

const IDEAS: Key[] = ['suggest.example.1', 'suggest.example.2', 'assistant.start.2']

/**
 * The way into the assistant from the rules: say a rule, ask a question, or hand over
 * documents to be read. What is asked here is answered at the side of the screen.
 */
export function AssistantHero() {
  const { turns } = useAssistant()
  const working = turns.some((turn) => turn.working)
  const [text, setText] = useState('')

  function ask(said = text) {
    if (!said.trim()) return
    void assistant.ask(said)
    setText('')
  }

  return (
    <div className="aura shadow-card" data-busy={working}>
      <section className="flex flex-col gap-4 bg-sheet px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-deep">
            <Sparkles className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold">{t('assistant.hero.title')}</h2>
            <p className="mt-0.5 max-w-prose text-sm text-muted">{t('assistant.hero.lead')}</p>
          </div>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            ask()
          }}
        >
          <Input
            aria-label={t('assistant.ask.label')}
            placeholder={t('suggest.example.1')}
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-w-48 flex-1"
            fit
          />
          <Button type="submit" variant="primary" disabled={!text.trim() || working}>
            <ArrowUp className="size-4" aria-hidden /> {t('assistant.hero.ask')}
          </Button>
          <Button onClick={assistant.open}>
            <FileSearch className="size-4" aria-hidden /> {t('assistant.hero.files')}
          </Button>
        </form>
        <ul className="flex flex-wrap gap-2">
          {IDEAS.map((key) => (
            <li key={key}>
              <Button size="sm" disabled={working} onClick={() => ask(t(key))}>
                {t(key)}
              </Button>
            </li>
          ))}
        </ul>
        <p className="max-w-prose text-xs text-muted">{t('assistant.hero.limits')}</p>
      </section>
    </div>
  )
}
