import {
  ArrowRight,
  Banknote,
  BookOpen,
  Bot,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileCheck2,
  FlaskConical,
  Footprints,
  Inbox,
  Info,
  Plug,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import { useState } from 'react'
import { api } from './api'
import { TOPICS, type Step, type Text } from './guide'
import { getLang } from './i18n'
import type { Navigate } from './route'
import type { SetupStatus } from './types'
import { Button } from './ui'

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

/** The tutorials: how to use the console, make your own cases and connect your own accounts. */
export function LearnView({
  topic,
  setup,
  onGo,
}: {
  topic: string | null
  setup: SetupStatus | null
  onGo: Navigate
}) {
  const lang = getLang()
  const say = (text: Text) => text[lang]
  const current = TOPICS.find((x) => x.id === topic) ?? TOPICS[0]
  const next = TOPICS.find((x) => x.id === current.next)
  const sandbox = setup?.payments.mode === 'paypal' && setup.payments.credentials
  const model = (setup?.models ?? []).some((m) => m.order !== null && m.configured)
  // What is already done on this server, so the guide does not send anyone to do it twice.
  const done: Record<string, boolean> = { paypal: Boolean(sandbox), models: model }
  const Icon = ICON[current.id] ?? BookOpen

  return (
    <div className="mx-auto grid max-w-6xl gap-8 py-8 lg:grid-cols-[17rem_1fr]">
      <nav aria-label="Topics" className="lg:sticky lg:top-8 lg:self-start">
        <p className="eyebrow">
          <BookOpen className="size-3.5" aria-hidden /> Guide
        </p>
        <ul className="mt-3 flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
          {TOPICS.map((x, i) => {
            const TopicIcon = ICON[x.id] ?? BookOpen
            return (
              <li key={x.id} className="shrink-0">
                <button
                  onClick={() => onGo('learn', x.id)}
                  aria-current={x.id === current.id ? 'page' : undefined}
                  className="pressable flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-muted hover:bg-sheet hover:text-ink aria-[current=page]:bg-sheet aria-[current=page]:text-brand-deep aria-[current=page]:shadow-[0_8px_24px_-18px_rgb(0_48_135/0.6)]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-deep">
                    <TopicIcon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-normal text-muted" translate="no">
                      {i + 1}
                    </span>
                    {say(x.title)}
                  </span>
                  {done[x.id] && <Check className="size-4 shrink-0 text-mint" aria-label="Done" />}
                </button>
              </li>
            )
          })}
        </ul>
        <button
          onClick={() => onGo('intro')}
          className="mt-4 flex items-center gap-2 px-3 text-sm font-semibold text-brand-deep hover:text-brand"
        >
          <Sparkles className="size-4" aria-hidden /> Replay the welcome
        </button>
      </nav>

      <article key={current.id} className="screen min-w-0 rounded-3xl bg-sheet p-6 sm:p-9">
        <p className="eyebrow">
          <Icon className="size-3.5" aria-hidden />
          <Clock className="ml-2 size-3.5" aria-hidden /> {say(current.time)}
        </p>
        <h1 className="display mt-3 text-[clamp(2.2rem,4.6vw,3.25rem)]">{say(current.title)}</h1>
        <p className="mt-3 max-w-[62ch] text-lg text-muted">{say(current.lead)}</p>
        {done[current.id] && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-mint-soft px-3.5 py-1.5 text-sm font-semibold text-mint">
            <Check className="size-4" aria-hidden /> Already connected on this server
          </p>
        )}

        {current.parts.map((part, p) => (
          <section key={p} className="mt-9">
            {part.heading && <h2 className="text-xl font-bold text-ink">{say(part.heading)}</h2>}
            {part.steps && (
              <ol className="mt-4 space-y-6">
                {part.steps.map((step, i) => (
                  <li key={i} className="flex gap-4">
                    <span
                      translate="no"
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white"
                    >
                      {i + 1}
                    </span>
                    <StepBody step={step} say={say} lang={lang} />
                  </li>
                ))}
              </ol>
            )}
            {part.points && (
              <ul className="mt-3 space-y-2.5">
                {part.points.map((point, i) => (
                  <li key={i} className="flex gap-3">
                    <Check className="mt-1 size-4 shrink-0 text-brand" aria-hidden />
                    <span className="max-w-[70ch]">{say(point)}</span>
                  </li>
                ))}
              </ul>
            )}
            {part.note && (
              <p className="mt-5 flex max-w-[75ch] gap-3 rounded-2xl bg-brand-soft px-4 py-3 text-sm text-brand-deep">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                {say(part.note)}
              </p>
            )}
          </section>
        ))}

        {current.id === 'proof' && <ProofCheck />}

        <footer className="mt-10 flex flex-wrap items-center gap-3 border-t border-line pt-6">
          {current.action && (
            <Button
              variant="primary"
              className="px-6 py-3"
              onClick={() => onGo(current.action!.view, current.action!.id)}
            >
              {say(current.action.label)} <ArrowRight className="size-4" aria-hidden />
            </Button>
          )}
          {next && (
            <Button className="px-5 py-3" onClick={() => onGo('learn', next.id)}>
              <span className="font-normal text-muted">Next topic:</span> {say(next.title)}
            </Button>
          )}
        </footer>
      </article>
    </div>
  )
}

function StepBody({
  step,
  say,
  lang,
}: {
  step: Step
  say: (text: Text) => string
  lang: string
}) {
  // Pictures exist in English and Portuguese; other languages get the English ones.
  const folder = lang === 'pt-BR' ? 'pt-BR' : 'en'
  const [missing, setMissing] = useState(false)
  return (
    <div className="min-w-0 flex-1 pt-1">
      <p className="max-w-[70ch]">{say(step.text)}</p>
      {step.code && <Code text={step.code} />}
      {step.link && (
        <a
          href={step.link.href}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-deep"
        >
          {say(step.link.label)} <ExternalLink className="size-3.5" aria-hidden />
        </a>
      )}
      {step.shot && !missing && (
        <img
          src={`/guide/${folder}/${step.shot}.png`}
          alt=""
          loading="lazy"
          onError={() => setMissing(true)}
          className="mt-3 w-full max-w-2xl rounded-2xl border border-line shadow-[0_18px_40px_-28px_rgb(0_48_135/0.5)]"
        />
      )}
    </div>
  )
}

function Code({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // No clipboard access: the text can still be selected by hand.
    }
  }
  return (
    <div className="relative mt-3 max-w-2xl">
      <pre className="overflow-x-auto rounded-2xl bg-ink p-4 pr-24 font-mono text-xs leading-relaxed text-white">
        {text}
      </pre>
      <button
        onClick={copy}
        className="pressable absolute top-2.5 right-2.5 flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white hover:bg-white/25"
      >
        {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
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
      setResult({
        valid: false,
        signed_by_this_server: false,
        problems: ['This is not a readable evidence packet.'],
      })
    }
  }

  return (
    <section className="mt-8 max-w-2xl rounded-2xl border border-dashed border-line p-5">
      <h2 className="font-bold text-ink">Check a proof file</h2>
      <label className="pressable mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold text-brand-deep hover:bg-brand-soft">
        <Upload className="size-4" aria-hidden /> Choose a file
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
        <span translate="no" className="ml-3 font-mono text-xs text-muted">
          {name}
        </span>
      )}
      {result === 'busy' && <p className="mt-3 text-sm text-muted">Checking.</p>}
      {result && result !== 'busy' && (
        <div
          role="status"
          className={`enter mt-3 rounded-xl px-4 py-3 text-sm ${result.valid ? 'bg-mint-soft text-mint' : 'bg-stop-soft text-stop'}`}
        >
          <p className="font-bold">
            {result.valid ? 'Intact: nothing in this file was changed.' : 'This file was changed or is not a proof.'}
          </p>
          {result.valid && (
            <p className="mt-1">
              {result.signed_by_this_server
                ? "Signed with this server's key."
                : "Signed with another server's key, not this one's."}
            </p>
          )}
          {result.problems.map((problem) => (
            <p key={problem} className="mt-1">
              {problem}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}
