import { useState, type FormEvent } from 'react'
import { signIn } from '@/data/queries'
import { t, tr } from '@/i18n'
import { Button, Card, Field, Input, Page } from '@/ui'

/** All a server with sign-in on shows until someone says who they are. */
export function SignInCard() {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!code.trim()) return
    setBusy(true)
    setError(null)
    try {
      await signIn(code.trim())
    } catch (problem) {
      setError(tr((problem as Error).message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page width="narrow">
      <Card className="mx-auto w-full max-w-md px-6 py-8">
        <h1 className="text-title font-extrabold tracking-tight text-balance">{t('signIn.title')}</h1>
        <p className="mt-2 text-sm text-muted">{t('signIn.lead')}</p>
        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          <Field label={t('signIn.code')} error={error}>
            <Input
              type="password"
              autoComplete="current-password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoFocus
            />
          </Field>
          <Button type="submit" variant="primary" loading={busy} disabled={!code.trim()}>
            {t('signIn.submit')}
          </Button>
        </form>
      </Card>
    </Page>
  )
}
