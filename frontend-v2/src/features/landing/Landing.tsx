import { ArrowRight } from 'lucide-react'
import { t } from '@/i18n'
import { link } from '@/shell/route'
import { Brand } from '@/ui'

/** The start page: what this is, who it is for, and the way in. */
export function Landing() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-14 w-full max-w-5xl items-center gap-2 px-4 font-extrabold tracking-tight sm:px-6">
        <Brand />
        <span translate="no">MandatePay</span>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-6 px-4 py-16 sm:px-6">
        <h1 className="max-w-3xl text-display font-extrabold tracking-tight text-balance">{t('landing.title')}</h1>
        <p className="max-w-prose text-lg text-muted">{t('landing.lead')}</p>
        <div>
          <a
            {...link('decide')}
            className="target pressable inline-flex items-center gap-2 rounded-md border border-gold bg-gold px-6 py-3 font-bold text-ink hover:bg-gold-deep"
          >
            {t('landing.enter')}
            <ArrowRight className="size-4" aria-hidden />
          </a>
        </div>
      </main>
    </div>
  )
}
