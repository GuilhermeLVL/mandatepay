import { ArrowRight, ChevronLeft, ChevronRight, FileSignature, Pause, Play, ScrollText, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { pipeline, type Tone } from '@/core/lib'
import type { Decision, Run, Verdict } from '@/core/types'
import { LANGUAGES, getLang, setLang, t, type Key, type Lang } from '@/i18n'
import { link } from '@/shell/route'
import { Brand, IconButton, Money, Select, Status, TextLink } from '@/ui'
import { Stations } from '../request/Progress'

interface Story {
  amount: string
  what: Key
  payee: string
  verdict: Verdict
  failed: number
  rule: Key
  label: Key
  tone: Tone
  line: Key
  final: Partial<Run>
}

const decision = (verdict: Verdict, failed: number): Decision => ({
  verdict,
  rules: Array.from({ length: failed }, (_, i) => ({ rule: `r${i}`, outcome: verdict, message: '' })),
  quoted_amount: null,
  spent_today: '0',
  spent_total: '0',
  merchant_purchases_last_hour: 0,
  decided_at: '',
})

// The three things that can happen to a payment, replayed in the hero.
const STORIES: Story[] = [
  {
    amount: '12.00',
    what: 'landing.story.1.what',
    payee: 'billing@datafeed.example',
    verdict: 'ALLOW',
    failed: 0,
    rule: 'landing.story.1.rule',
    label: 'landing.story.1.label',
    tone: 'ok',
    line: 'landing.story.1.line',
    final: { status: 'paid', receipt: { provider: 'PayPal' } as Run['receipt'] },
  },
  {
    amount: '240.00',
    what: 'landing.story.2.what',
    payee: 'payments@cloudhost.example',
    verdict: 'REVIEW',
    failed: 1,
    rule: 'landing.story.2.rule',
    label: 'landing.story.2.label',
    tone: 'hold',
    line: 'landing.story.2.line',
    final: { status: 'awaiting_approval' },
  },
  {
    amount: '499.00',
    what: 'landing.story.3.what',
    payee: 'settlements@fastpay-secure.example',
    verdict: 'DENY',
    failed: 2,
    rule: 'landing.story.3.rule',
    label: 'landing.story.3.label',
    tone: 'stop',
    line: 'landing.story.3.line',
    final: { status: 'denied' },
  },
]

const STAGE_MS = [1100, 1100, 3200]

function storyRun(story: Story, stage: number): Run {
  const base = {
    id: 'demo',
    status: 'running',
    mandate_id: 'demo',
    task: '',
    intent: { amount: story.amount, currency: 'USD' },
  } as Run
  if (stage === 0) return base
  const decided = { ...base, decision: decision(story.verdict, story.failed) }
  return stage === 1 ? decided : { ...decided, ...story.final }
}

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A payment request going through the rules, over the three outcomes. It plays by itself until
 * paused, and not at all for someone who asked for less motion: they see each outcome settled
 * and move between them by hand.
 */
function StoryCard() {
  const [playing, setPlaying] = useState(() => !calm())
  const [tick, setTick] = useState(() => ({ story: 0, stage: calm() ? 2 : 0 }))

  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => {
      setTick(({ story, stage }) =>
        stage < 2 ? { story, stage: stage + 1 } : { story: (story + 1) % STORIES.length, stage: 0 },
      )
    }, STAGE_MS[tick.stage])
    return () => window.clearTimeout(id)
  }, [tick, playing])

  // Moving by hand stops the loop and shows the outcome, not the wait before it.
  const go = (by: number) => {
    setPlaying(false)
    setTick(({ story }) => ({ story: (story + by + STORIES.length) % STORIES.length, stage: 2 }))
  }

  const story = STORIES[tick.story]
  const { stage } = tick

  return (
    <section aria-label={t('landing.story.label')} className="rounded-lg bg-sheet p-5 shadow-card sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted">{t('landing.story.wants')}</p>
          <p className="mt-2 text-title font-extrabold tracking-tight">{t(story.what)}</p>
          <p className="mt-1 text-sm break-all text-muted">
            <Money amount={story.amount} className="figure text-lg text-ink" /> {t('decide.to')} {story.payee}
          </p>
        </div>
        <Status tone={stage < 2 ? 'neutral' : story.tone}>{t(stage < 2 ? 'landing.story.checking' : story.label)}</Status>
      </div>

      <div className="mt-6">
        <Stations stations={pipeline(storyRun(story, stage))} />
      </div>

      <div className="mt-6 min-h-16 rounded-md bg-wash px-4 py-3 text-sm" aria-live={playing ? 'off' : 'polite'}>
        {stage === 0 && <p className="text-muted">{t('landing.story.checkingBudget')}</p>}
        {stage >= 1 && <p className="font-semibold">{t(story.rule)}</p>}
        {stage === 2 && <p className="mt-0.5 text-muted">{t(story.line)}</p>}
      </div>

      <div className="mt-3 flex items-center justify-center gap-1">
        <IconButton label={t('landing.story.previous')} onClick={() => go(-1)}>
          <ChevronLeft className="size-4" aria-hidden />
        </IconButton>
        <IconButton label={t(playing ? 'landing.story.pause' : 'landing.story.play')} onClick={() => setPlaying(!playing)}>
          {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
        </IconButton>
        <IconButton label={t('landing.story.next')} onClick={() => go(1)}>
          <ChevronRight className="size-4" aria-hidden />
        </IconButton>
        <span translate="no" className="tabular ml-2 text-xs text-muted">
          {tick.story + 1} / {STORIES.length}
        </span>
      </div>
    </section>
  )
}

const STEPS: { icon: typeof ShieldCheck; title: Key; text: Key }[] = [
  { icon: FileSignature, title: 'landing.step.1.title', text: 'landing.step.1.text' },
  { icon: ShieldCheck, title: 'landing.step.2.title', text: 'landing.step.2.text' },
  { icon: ScrollText, title: 'landing.step.3.title', text: 'landing.step.3.text' },
]

const ENTER =
  'target pressable inline-flex items-center justify-center gap-2 rounded-md border px-6 py-3 font-bold'

/** The start page: what this is, who it is for, how it works, and the way in. */
export function Landing() {
  const enter = link('decide')
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        <p translate="no" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <Brand size="sm" /> MandatePay
        </p>
        <div className="flex items-center gap-3">
          <Select fit aria-label={t('shell.language')} value={getLang()} onChange={(e) => setLang(e.target.value as Lang)}>
            {(Object.keys(LANGUAGES) as Lang[]).map((id) => (
              <option key={id} value={id}>
                {LANGUAGES[id]}
              </option>
            ))}
          </Select>
          {/* On a phone the same button is the first thing under the headline. */}
          <a {...enter} className={`${ENTER} border-line bg-sheet py-2 text-sm hover:border-muted max-sm:hidden`}>
            {t('landing.enter')}
          </a>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-8 pb-16 *:min-w-0 sm:px-8 lg:grid-cols-2 lg:pt-14">
          <div>
            <h1 className="text-display font-extrabold tracking-tight text-balance">
              <span className="block">{t('landing.title.1')}</span>
              <span className="block text-brand-deep">{t('landing.title.2')}</span>
            </h1>
            <p className="mt-6 max-w-prose text-lg text-muted">{t('landing.lead')}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <a {...enter} className={`${ENTER} border-brand-deep bg-brand-deep text-white hover:bg-ink`}>
                {t('landing.enter')} <ArrowRight className="size-4" aria-hidden />
              </a>
              <TextLink
                href="#how"
                onClick={(e) => {
                  // The address is where the console lives; this only moves down the page.
                  e.preventDefault()
                  document.getElementById('how')?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })
                }}
              >
                {t('landing.how.link')}
              </TextLink>
            </div>
          </div>
          <StoryCard />
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-10 sm:px-8">
          <h2 className="text-title font-extrabold tracking-tight">{t('landing.how.title')}</h2>
          <ol className="mt-5 grid gap-4 *:min-w-0 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-lg bg-sheet p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand-deep">
                    <Icon className="size-4.5" aria-hidden />
                  </span>
                  <span className="text-sm font-semibold text-muted">{t('landing.step', { n: i + 1 })}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold">{t(title)}</h3>
                <p className="mt-2 text-muted">{t(text)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-4 pt-6 pb-16 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-lg bg-brand-deep px-6 py-9 text-white sm:px-8">
            <div className="min-w-0">
              <h2 className="text-title font-extrabold tracking-tight">{t('landing.cta.title')}</h2>
              <p className="mt-2 max-w-prose text-white/75">{t('landing.cta.text')}</p>
            </div>
            <a {...enter} className={`${ENTER} border-gold bg-gold text-ink hover:bg-gold-deep`}>
              {t('landing.enter')} <ArrowRight className="size-4" aria-hidden />
            </a>
          </div>
          <p className="mt-8 text-center text-sm text-muted">{t('landing.footer')}</p>
        </section>
      </main>
    </div>
  )
}
