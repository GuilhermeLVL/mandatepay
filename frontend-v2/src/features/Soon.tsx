import { Hammer } from 'lucide-react'
import { t, type Key } from '@/i18n'
import { Card, EmptyState, Page, PageHeader } from '@/ui'

/** A section whose screen has not been rebuilt yet: it says so instead of showing half of it. */
export function Soon({ title, lead }: { title: Key; lead: Key }) {
  return (
    <Page>
      <PageHeader title={t(title)} lead={t(lead)} />
      <Card>
        <EmptyState icon={<Hammer className="size-5" aria-hidden />} title={t('soon.title')}>
          {t('soon.body')}
        </EmptyState>
      </Card>
    </Page>
  )
}
