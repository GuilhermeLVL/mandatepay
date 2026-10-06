import { ArrowRight, Ban, Hand, Settings2, ShieldCheck } from 'lucide-react'
import { Button, Glyph } from './ui'

const KEY = 'mandatepay.welcomed'

/** True until the visitor has been through the welcome once on this device. */
export function firstVisit(): boolean {
  try {
    return localStorage.getItem(KEY) === null
  } catch {
    return false
  }
}

function remember() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // Not remembered; the welcome shows again next visit.
  }
}

/** The first screen of the guide: the whole idea in one headline and three outcomes. */
export function Intro({
  simulated,
  onStart,
  onSetup,
}: {
  // Whether this server is running on simulated payments.
  simulated: boolean
  onStart: () => void
  onSetup: () => void
}) {
  return (
    <section className="screen mx-auto flex min-h-full max-w-4xl flex-col items-center justify-center px-5 py-12 text-center">
      <p className="eyebrow">Welcome</p>
      <h1 className="display mt-4 max-w-[14ch] text-[clamp(2.75rem,6.4vw,5rem)]">
        Agents propose. <em>Rules decide.</em>
      </h1>
      <p className="mt-5 max-w-[48ch] text-lg text-muted">
        An AI agent wants to move money on your PayPal account. See, in a minute, what happens to
        each request.
      </p>

      <ul className="mt-12 grid gap-8 text-left sm:grid-cols-3">
        <li>
          <Glyph>
            <ShieldCheck aria-hidden />
          </Glyph>
          <p className="mt-3 text-lg font-bold">Inside the rules</p>
          <p className="text-muted">It goes through alone. Nobody is interrupted.</p>
        </li>
        <li>
          <Glyph tone="gold">
            <Hand aria-hidden />
          </Glyph>
          <p className="mt-3 text-lg font-bold">Outside the rules</p>
          <p className="text-muted">The agent freezes and asks you.</p>
        </li>
        <li>
          <Glyph tone="stop">
            <Ban aria-hidden />
          </Glyph>
          <p className="mt-3 text-lg font-bold">Forbidden</p>
          <p className="text-muted">It is blocked. Nobody has to step in.</p>
        </li>
      </ul>

      <p className="mt-10 rounded-full bg-paper px-5 py-2 text-sm text-muted">
        {simulated
          ? 'This server is running on simulated payments: nothing real moves, and no account or key is needed.'
          : 'This server is connected to a PayPal Sandbox: payments are real sandbox payments with test money.'}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button
          onClick={() => {
            remember()
            onSetup()
          }}
          className="px-6 py-3"
        >
          <Settings2 className="size-4" aria-hidden /> Connect my own accounts
        </Button>
        <Button
          variant="primary"
          className="px-8 py-3.5 text-base"
          onClick={() => {
            remember()
            onStart()
          }}
        >
          Start <ArrowRight className="size-4" aria-hidden />
        </Button>
      </div>
    </section>
  )
}
