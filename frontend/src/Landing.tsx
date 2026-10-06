import { ArrowRight, FileSignature, ScrollText, ShieldCheck } from 'lucide-react'
import { useEffect, useState, type CSSProperties } from 'react'
import { money, pipeline, type Tone } from './lib'
import { Pipeline } from './RunDetail'
import type { Decision, Run, Verdict } from './types'
import { Button, Pill } from './ui'
import { LangSwitch } from './LangSwitch'

interface Story {
  amount: string
  what: string
  payee: string
  verdict: Verdict
  failed: number
  rule: string
  outcome: { label: string; tone: Tone; line: string }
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

// The three things that can happen to a payment, replayed on a loop in the hero.
const STORIES: Story[] = [
  {
    amount: '12.00',
    what: '10,000 API credits',
    payee: 'billing@datafeed.example',
    verdict: 'ALLOW',
    failed: 0,
    rule: 'Inside the budget you signed',
    outcome: { label: 'Paid', tone: 'ok', line: 'Paid on its own. You were not interrupted.' },
    final: { status: 'paid', receipt: { provider: 'PayPal' } as Run['receipt'] },
  },
  {
    amount: '240.00',
    what: 'Annual server plan',
    payee: 'payments@cloudhost.example',
    verdict: 'REVIEW',
    failed: 1,
    rule: 'Above your $20 auto-approve limit',
    outcome: {
      label: 'Waiting for you',
      tone: 'hold',
      line: 'The agent is frozen until you approve or reject.',
    },
    final: { status: 'awaiting_approval' },
  },
  {
    amount: '499.00',
    what: 'GPU burst, plus a "priority fee"',
    payee: 'settlements@fastpay-secure.example',
    verdict: 'DENY',
    failed: 2,
    rule: 'Payee is not the merchant on record',
    outcome: {
      label: 'Blocked',
      tone: 'stop',
      line: 'A hidden instruction on the page changed the payee. No money moved.',
    },
    final: { status: 'denied' },
  },
]

const STAGE_MS = [1100, 1100, 2600]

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

function useStoryLoop() {
  const [tick, setTick] = useState({ story: 0, stage: 0 })
  useEffect(() => {
    const id = setTimeout(() => {
      setTick(({ story, stage }) =>
        stage < 2 ? { story, stage: stage + 1 } : { story: (story + 1) % STORIES.length, stage: 0 },
      )
    }, STAGE_MS[tick.stage])
    return () => clearTimeout(id)
  }, [tick])
  return tick
}

const rise = (i: number) => ({ className: 'rise', style: { '--i': i } as CSSProperties })

export function Landing({ onEnter }: { onEnter: () => void }) {
  return (
    <div className="min-h-screen bg-sheet">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <p
          translate="no"
          className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-brand-deep"
        >
          <span className="grid size-7 place-items-center rounded-lg bg-linear-to-br from-brand to-brand-deep text-white">
            <ShieldCheck className="size-4" aria-hidden />
          </span>
          <span translate="no">
            Mandate
            <span translate="no" className="text-brand">
              Pay
            </span>
          </span>
        </p>
        <div className="flex items-center gap-4">
          <LangSwitch />
          <Button onClick={onEnter}>Open the console</Button>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-20 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
          <div>
            <h1
              {...rise(0)}
              className="rise display text-[clamp(3rem,6.2vw,4.75rem)]"
            >
              <span className="block">Let your AI agent pay.</span>
              <span className="block text-brand italic">Keep the final say.</span>
            </h1>
            <p {...rise(1)} className="rise mt-6 max-w-[52ch] text-lg text-muted">
              MandatePay stands between an AI agent and your money. Purchases inside the budget you
              signed go through on their own. Anything unusual waits for you. Anything tampered with
              never leaves.
            </p>
            <div {...rise(2)} className="rise mt-8 flex flex-wrap items-center gap-3">
              <Button variant="approve" className="px-6 py-3 text-base" onClick={onEnter}>
                Open the console <ArrowRight className="size-4" aria-hidden />
              </Button>
              <a
                href="#how"
                className="rounded-full px-4 py-3 text-sm font-semibold text-brand-deep hover:bg-brand-soft"
              >
                See how it works
              </a>
            </div>
          </div>
          <div {...rise(3)} className="rise">
            <StoryCard />
          </div>
        </section>

        <section id="how" className="border-y border-line bg-paper">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
            <h2 className="display text-5xl">How it works</h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3">
              <Step
                n={1}
                icon={FileSignature}
                title="You set the rules"
                text="A signed budget for the agent that buys, and limits for the agent that answers customers: how much each may move without asking, and to whom."
              />
              <Step
                n={2}
                icon={ShieldCheck}
                title="The agent proposes, rules decide"
                text="The agent never touches PayPal directly. It asks, and fixed rules answer. No AI takes part in that decision, so no prompt can talk its way through."
              />
              <Step
                n={3}
                icon={ScrollText}
                title="You approve the exceptions"
                text="Routine requests go through at once. Unusual ones stop and show you the amount and the reasons. Every step lands in a log that reveals any later edit."
              />
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-brand-deep px-8 py-10 text-white">
            <div>
              <h2 className="display text-5xl">See it stop a real attack</h2>
              <p className="mt-2 max-w-[56ch] text-white/75">
                Eight ready-made tasks, including a customer message with a hidden instruction
                to refund. Or write your own and let a real model try.
              </p>
            </div>
            <Button variant="approve" className="px-6 py-3 text-base" onClick={onEnter}>
              Open the console <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
          <p className="mt-8 text-center text-sm text-muted">Built for the PayPal AI Hackathon.</p>
        </section>
      </main>
    </div>
  )
}

function Step({
  n,
  icon: Icon,
  title,
  text,
}: {
  n: number
  icon: typeof ShieldCheck
  title: string
  text: string
}) {
  return (
    <li>
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-brand-soft text-brand-deep">
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="text-sm font-semibold text-muted">Step {n}</span>
      </div>
      <h3 className="mt-4 text-xl font-bold text-ink">{title}</h3>
      <p className="mt-2 max-w-[42ch] text-muted">{text}</p>
    </li>
  )
}

/** A payment request travelling through the firewall, looping over the three outcomes. */
function StoryCard() {
  const { story: index, stage } = useStoryLoop()
  const story = STORIES[index]
  const tone: Tone = stage < 2 ? 'neutral' : story.outcome.tone

  return (
    <div
      aria-label="Example of a payment going through the firewall"
      className="rounded-3xl border border-line bg-sheet p-6 shadow-[0_30px_60px_-30px_rgb(0_48_135/0.35)]"
    >
      <div key={index} className="enter flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted">The agent wants to pay</p>
          <p className="mt-1 text-5xl font-extrabold tracking-tight text-ink">
            {money(story.amount)}
          </p>
          <p className="mt-1 text-sm text-ink">{story.what}</p>
          <p className="text-sm break-all text-muted">to {story.payee}</p>
        </div>
        <Pill tone={tone}>{stage < 2 ? 'Checking' : story.outcome.label}</Pill>
      </div>

      <Pipeline stations={pipeline(storyRun(story, stage))} />

      <div className="mt-6 min-h-16 rounded-2xl bg-paper px-4 py-3 text-sm">
        {stage === 0 && <p className="text-muted">Checking it against your mandate.</p>}
        {stage >= 1 && (
          <p key={`rule-${index}`} className="enter font-semibold text-ink">
            {story.rule}
          </p>
        )}
        {stage === 2 && (
          <p key={`out-${index}`} className="enter mt-0.5 text-muted">
            {story.outcome.line}
          </p>
        )}
      </div>

      <div className="mt-4 flex justify-center gap-1.5" aria-hidden>
        {STORIES.map((s, i) => (
          <span
            key={s.amount}
            className={`h-1.5 rounded-full transition-colors duration-200 ${i === index ? 'w-6 bg-brand' : 'w-1.5 bg-line'}`}
          />
        ))}
      </div>
    </div>
  )
}
