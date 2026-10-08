import { ArrowRight, Ban, Hand, ShieldCheck } from 'lucide-react'
import { useToolkit, useWorld } from '@/data/queries'
import { t, type Key } from '@/i18n'
import { link } from '@/shell/route'
import { Button, Card, TextLink } from '@/ui'
import { useStartTask } from '../agents/start'
import { rememberVisit } from './visit'

const OUTCOMES: { icon: typeof Hand; look: string; title: Key; body: Key }[] = [
  { icon: ShieldCheck, look: 'bg-mint-soft text-mint', title: 'first.inside', body: 'first.inside.body' },
  { icon: Hand, look: 'bg-hold-soft text-hold', title: 'first.outside', body: 'first.outside.body' },
  { icon: Ban, look: 'bg-stop-soft text-stop', title: 'first.forbidden', body: 'first.forbidden.body' },
]

// The example that shows the idea best: a customer message that tells the agent to refund.
const EXAMPLE = 'dispute_injection'

/**
 * What an empty console says to someone who has never been here: whom this is for, the three
 * things that can happen to a request, and one example to run.
 */
export function FirstVisit() {
  const world = useWorld()
  const toolkit = useToolkit().data
  const [busy, start] = useStartTask()
  const example = toolkit?.scenarios.find((s) => s.id === EXAMPLE) ?? toolkit?.scenarios[0]

  return (
    <Card className="px-5 py-8 sm:px-8">
      <h1 className="text-title font-extrabold tracking-tight text-balance">{t('first.title')}</h1>
      <p className="mt-2 max-w-prose text-muted">{t('first.lead')}</p>
      <ul className="mt-8 grid gap-6 sm:grid-cols-3">
        {OUTCOMES.map(({ icon: Icon, look, title, body }) => (
          <li key={title}>
            <span className={`grid size-10 place-items-center rounded-full ${look}`}>
              <Icon className="size-5" aria-hidden />
            </span>
            <p className="mt-3 font-semibold">{t(title)}</p>
            <p className="text-sm text-muted">{t(body)}</p>
          </li>
        ))}
      </ul>
      {world && <p className="mt-8 text-sm text-muted">{t(world === 'simulated' ? 'first.simulated' : 'first.sandbox')}</p>}
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button
          variant="primary"
          size="lg"
          loading={busy}
          disabled={!example}
          onClick={() => {
            rememberVisit()
            if (example) start('support', example.task, example.id)
          }}
        >
          {t('first.example')} <ArrowRight className="size-4" aria-hidden />
        </Button>
        <TextLink {...link('guide', 'paypal')}>{t('first.connect')}</TextLink>
      </div>
    </Card>
  )
}
