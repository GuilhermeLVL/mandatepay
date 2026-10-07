import { ArrowRight, Ban, Hand, ShieldCheck } from 'lucide-react'
import { Button, Glyph, TextLink } from './ui'
import { useWorld } from './world'

/**
 * What an empty inbox says to someone who has never been here: whom this is for, the three
 * things that can happen to a request, and one example to run.
 */
export function FirstVisit({ onExample, onSetup }: { onExample: () => void; onSetup: () => void }) {
  const world = useWorld()
  return (
    <section className="view mx-auto max-w-3xl py-10">
      <p className="text-lg">
        This is where you answer for the money. Your AI agents ask to pay or to act on your PayPal
        account, and fixed rules answer each request in one of three ways.
      </p>
      <ul className="mt-8 grid gap-6 sm:grid-cols-3">
        <li>
          <Glyph>
            <ShieldCheck aria-hidden />
          </Glyph>
          <p className="mt-3 font-semibold">Inside the rules</p>
          <p className="text-sm text-muted">It goes through alone. Nobody is interrupted.</p>
        </li>
        <li>
          <Glyph tone="gold">
            <Hand aria-hidden />
          </Glyph>
          <p className="mt-3 font-semibold">Outside the rules</p>
          <p className="text-sm text-muted">It stops and waits here for your answer.</p>
        </li>
        <li>
          <Glyph tone="stop">
            <Ban aria-hidden />
          </Glyph>
          <p className="mt-3 font-semibold">Forbidden</p>
          <p className="text-sm text-muted">It is blocked. Nobody has to step in.</p>
        </li>
      </ul>
      <p className="mt-8 text-sm text-muted">
        {world === 'simulated'
          ? 'This server is running on simulated payments: nothing real moves, and no account or key is needed.'
          : 'This server is connected to a PayPal Sandbox: payments are real sandbox payments with test money.'}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button variant="primary" size="lg" onClick={onExample}>
          See a request stop here <ArrowRight className="size-4" aria-hidden />
        </Button>
        <TextLink onClick={onSetup}>Connect my own accounts</TextLink>
      </div>
    </section>
  )
}
