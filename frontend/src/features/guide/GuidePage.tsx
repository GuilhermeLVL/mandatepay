import {
  ArrowRight,
  Banknote,
  BookOpen,
  Bot,
  Check,
  Clock,
  ExternalLink,
  FileCheck2,
  FlaskConical,
  Footprints,
  Inbox,
  Plug,
  Scale,
  SlidersHorizontal,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { api } from '@/core/api'
import { TOPICS, type Step, type Text } from '@/core/guide'
import { useSetup, useWorld } from '@/data/queries'
import { getLang, t, tr } from '@/i18n'
import { fromLegacy, link } from '@/shell/route'
import { Card, CodeBlock, Note, Page, Status, TextLink } from '@/ui'

const ICON: Record<string, LucideIcon> = {
  tour: Footprints,
  inbox: Inbox,
  own: FlaskConical,
  rules: SlidersHorizontal,
  real: Scale,
  paypal: Banknote,
  models: Bot,
  proof: FileCheck2,
  mcp: Plug,
}

type Verdict = { valid: boolean; signed_by_this_server: boolean; problems: string[] }

/** Checks a downloaded proof file against itself and against this server's key. */
function ProofCheck() {
  const [result, setResult] = useState<Verdict | 'busy' | null>(null)
  const [name, setName] = useState('')

  async function check(file: File | undefined) {
    if (!file) return
    setName(file.name)
    setResult('busy')
    try {
      setResult(await api.verifyEvidence(JSON.parse(await file.text())))
    } catch {
      setResult({ valid: false, signed_by_this_server: false, problems: [t('guide.proof.unreadable')] })
    }
  }

  return (
    <section className="flex max-w-2xl flex-col gap-3 rounded-md border border-dashed border-line p-5">
      <h2 className="text-lg font-bold">{t('guide.proof.title')}</h2>
      <div className="flex flex-wrap items-center gap-3">
        <label className="target pressable inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-sheet px-4 py-2 text-sm font-bold hover:border-muted has-focus-visible:outline-2 has-focus-visible:outline-brand">
          <Upload className="size-4" aria-hidden /> {t('guide.proof.choose')}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              check(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        {name && (
          <span translate="no" className="font-mono text-xs break-all text-muted">
            {name}
          </span>
        )}
      </div>
      {result === 'busy' && <p className="text-sm text-muted">{t('guide.proof.checking')}</p>}
      {result && result !== 'busy' && (
        <Note tone={result.valid ? 'ok' : 'stop'} live title={t(result.valid ? 'guide.proof.intact' : 'guide.proof.changed')}>
          {result.valid && <p>{t(result.signed_by_this_server ? 'guide.proof.ours' : 'guide.proof.theirs')}</p>}
          {result.problems.map((problem) => (
            <p key={problem}>{tr(problem)}</p>
          ))}
        </Note>
      )}
    </section>
  )
}

function StepBody({ step, say, lang }: { step: Step; say: (text: Text) => string; lang: string }) {
  // A picture that is not there (a new step, a language without its own) is simply left out.
  const [missing, setMissing] = useState(false)
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
      <p className="max-w-prose">{say(step.text)}</p>
      {step.code && <CodeBlock code={step.code} className="max-w-2xl" />}
      {step.link && (
        <TextLink href={step.link.href} target="_blank" rel="noreferrer noopener" className="self-start text-sm">
          {say(step.link.label)} <ExternalLink className="size-3.5" aria-hidden />
        </TextLink>
      )}
      {step.shot && !missing && (
        <img
          src={`/guide/${lang}/${step.shot}.png`}
          // The step above says what the picture shows; read aloud it would only repeat it.
          alt=""
          loading="lazy"
          width={1200}
          height={760}
          onError={() => setMissing(true)}
          className="mt-1 h-auto w-full max-w-2xl rounded-md border border-line shadow-card"
        />
      )}
    </div>
  )
}

/** The tutorials: how to use the console, make your own cases and connect your own accounts. */
export function GuidePage({ topic }: { topic?: string }) {
  const lang = getLang()
  const say = (text: Text) => text[lang]
  const setup = useSetup().data
  const sandbox = useWorld() === 'sandbox'
  const current = TOPICS.find((x) => x.id === topic) ?? TOPICS[0]
  const next = TOPICS.find((x) => x.id === current.next)
  const model = (setup?.models ?? []).some((m) => m.order !== null && m.configured)
  // What is already done on this server, so the guide does not send anyone to do it twice.
  const done: Record<string, boolean> = { paypal: sandbox, models: model }
  const Icon = ICON[current.id] ?? BookOpen
  // The guide names the place to go by the section it had in the old console.
  const action = current.action ? fromLegacy(current.action.view, current.action.id) : null

  return (
    <Page width="full" className="lg:grid lg:grid-cols-4 lg:items-start">
      <nav aria-label={t('guide.topics')} className="min-w-0 lg:sticky lg:top-20">
        <p className="flex items-center gap-2 text-xs font-bold text-muted">
          <BookOpen className="size-3.5" aria-hidden /> {t('guide.title')}
        </p>
        <ul className="scroll-thin mt-3 flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
          {TOPICS.map((x, i) => {
            const TopicIcon = ICON[x.id] ?? BookOpen
            return (
              <li key={x.id} className="shrink-0">
                <a
                  {...link('guide', x.id)}
                  aria-current={x.id === current.id ? 'page' : undefined}
                  className="pressable flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-muted hover:bg-sheet hover:text-ink aria-[current=page]:bg-sheet aria-[current=page]:text-brand-deep aria-[current=page]:shadow-card"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-sm bg-brand-soft text-brand-deep">
                    <TopicIcon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span translate="no" className="tabular block text-xs font-normal text-muted">
                      {i + 1}
                    </span>
                    {say(x.title)}
                  </span>
                  {done[x.id] && <Check className="size-4 shrink-0 text-mint" aria-label={t('guide.done')} />}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      <Card className="flex min-w-0 flex-col gap-8 px-5 py-6 sm:px-9 sm:py-8 lg:col-span-3">
        <header className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-xs font-bold text-muted">
            <Icon className="size-3.5" aria-hidden />
            <Clock className="ml-2 size-3.5" aria-hidden /> {say(current.time)}
          </p>
          <h1 className="text-title font-extrabold tracking-tight text-balance">{say(current.title)}</h1>
          <p className="max-w-prose text-lg text-muted">{say(current.lead)}</p>
          {done[current.id] && (
            <span>
              <Status tone="ok">{t('guide.connected')}</Status>
            </span>
          )}
        </header>

        {current.parts.map((part, p) => (
          <section key={p} className="flex flex-col gap-4">
            {part.heading && <h2 className="text-lg font-bold">{say(part.heading)}</h2>}
            {part.steps && (
              <ol className="flex flex-col gap-6">
                {part.steps.map((step, i) => (
                  <li key={i} className="flex gap-4">
                    <span
                      translate="no"
                      className="tabular grid size-8 shrink-0 place-items-center rounded-full bg-brand-deep text-sm font-bold text-white"
                    >
                      {i + 1}
                    </span>
                    <StepBody step={step} say={say} lang={lang} />
                  </li>
                ))}
              </ol>
            )}
            {part.points && (
              <ul className="flex flex-col gap-2.5">
                {part.points.map((point, i) => (
                  <li key={i} className="flex gap-3">
                    <Check className="mt-1 size-4 shrink-0 text-brand-deep" aria-hidden />
                    <span className="max-w-prose">{say(point)}</span>
                  </li>
                ))}
              </ul>
            )}
            {part.note && <Note>{say(part.note)}</Note>}
          </section>
        ))}

        {current.id === 'proof' && <ProofCheck />}

        <footer className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
          {current.action && action && (
            <a
              {...link(action.section, ...action.parts)}
              className="target pressable inline-flex items-center gap-2 rounded-md border border-brand-deep bg-brand-deep px-6 py-3 font-bold text-white hover:bg-ink"
            >
              {say(current.action.label)} <ArrowRight className="size-4" aria-hidden />
            </a>
          )}
          {next && (
            <a
              {...link('guide', next.id)}
              className="target pressable inline-flex items-center gap-2 rounded-md border border-line bg-sheet px-5 py-3 text-sm font-bold hover:border-muted"
            >
              <span className="font-normal text-muted">{t('guide.next')}</span> {say(next.title)}
            </a>
          )}
        </footer>
      </Card>
    </Page>
  )
}
