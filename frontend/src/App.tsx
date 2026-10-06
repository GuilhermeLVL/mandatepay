import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api, setApproverCode, type Me } from './api'
import { AuditView } from './AuditView'
import { Landing } from './Landing'
import { MandatesView } from './MandatesView'
import { RunsView } from './RunsView'
import type { AuditEvent, Catalog, ChainStatus, Mandate, Run, ToolkitInfo } from './types'

const TABS = ['Runs', 'Mandates', 'Audit log'] as const
type Tab = (typeof TABS)[number]

export default function App() {
  // The console lives at #console so a reload stays where you were.
  const [inConsole, setInConsole] = useState(() => window.location.hash === '#console')
  const [tab, setTab] = useState<Tab>('Runs')
  const [runs, setRuns] = useState<Run[]>([])
  const [mandates, setMandates] = useState<Mandate[]>([])
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [toolkit, setToolkit] = useState<ToolkitInfo | null>(null)
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [chain, setChain] = useState<ChainStatus | null>(null)
  const [gateway, setGateway] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [me, setMe] = useState<Me | null>(null)

  useEffect(() => {
    const sync = () => setInConsole(window.location.hash === '#console')
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const refresh = useCallback(async () => {
    try {
      const [r, m, c] = await Promise.all([api.runs(), api.mandates(), api.verify()])
      setRuns(r)
      setMandates(m)
      setChain(c)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    api.catalog().then(setCatalog, (e: Error) => setError(e.message))
    api.health().then((h) => setGateway(h.gateway), () => {})
    api.me().then(setMe, () => {})
    api.toolkit().then(setToolkit, () => {})
    refresh()

    // The audit log is the single live feed: every new entry also means run state changed.
    const source = new EventSource('/api/audit/stream')
    source.onmessage = (msg) => {
      const event = JSON.parse(msg.data) as AuditEvent
      setEvents((prev) => (prev.some((e) => e.seq === event.seq) ? prev : [...prev, event]))
      refresh()
    }
    source.onerror = () => setError('Lost the live connection to the firewall. Retrying.')
    source.onopen = () => setError(null)
    return () => source.close()
  }, [refresh])

  const pending = runs.filter((r) => r.status === 'awaiting_approval').length

  function go(console: boolean) {
    window.history.replaceState(null, '', console ? '#console' : window.location.pathname)
    window.scrollTo(0, 0)
    setInConsole(console)
  }

  if (!inConsole) return <Landing onEnter={() => go(true)} />

  return (
    <div className="flex min-h-screen flex-col lg:h-screen">
      <header className="shrink-0 border-b border-line bg-sheet">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-brand-deep">
              <button onClick={() => go(false)} aria-label="MandatePay, back to the start page">
                Mandate<span className="text-brand">Pay</span>
              </button>
            </h1>
          </div>
          <nav className="flex gap-1" aria-label="Sections">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                aria-current={tab === t ? 'page' : undefined}
                className="rounded-full px-4 py-1.5 text-sm font-semibold text-muted hover:text-brand-deep aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-deep"
              >
                {t}
                {t === 'Runs' && pending > 0 && (
                  <span className="ml-2 rounded-full bg-gold px-1.5 text-xs text-ink">
                    {pending}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-4 text-sm">
            {gateway && <span className="text-muted">Payments via {gateway}</span>}
            {me?.sign_in_required && <SignIn me={me} onChange={setMe} onError={setError} />}
            {chain &&
              (chain.valid ? (
                <span className="flex items-center gap-1.5 font-semibold text-mint">
                  <ShieldCheck className="size-4" aria-hidden /> Audit log intact
                </span>
              ) : (
                <span className="flex items-center gap-1.5 font-semibold text-stop">
                  <ShieldAlert className="size-4" aria-hidden /> Audit log altered at entry{' '}
                  {chain.broken_at_seq}
                </span>
              ))}
          </div>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-4 sm:px-6">
        {error && (
          <p
            role="alert"
            className="enter mt-4 shrink-0 rounded-xl bg-stop-soft px-4 py-2.5 text-sm text-stop"
          >
            {error}
          </p>
        )}
        <div className="min-h-0 flex-1">
          {tab === 'Runs' ? (
            <RunsView
              runs={runs}
              events={events}
              mandates={mandates}
              catalog={catalog}
              toolkit={toolkit}
              onError={setError}
            />
          ) : (
            <div className="scroll-thin py-6 lg:h-full lg:overflow-y-auto lg:pr-1">
              {tab === 'Mandates' && (
                <MandatesView
                  mandates={mandates}
                  catalog={catalog}
                  onChange={refresh}
                  onError={setError}
                />
              )}
              {tab === 'Audit log' && <AuditView events={events} chain={chain} />}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

/** Approver sign-in, shown only when the backend requires a code to approve. */
function SignIn({
  me,
  onChange,
  onError,
}: {
  me: Me
  onChange: (me: Me) => void
  onError: (message: string | null) => void
}) {
  const [code, setCode] = useState('')

  async function apply(next: string) {
    setApproverCode(next)
    const fresh = await api.me()
    if (next && !fresh.approver) {
      setApproverCode('')
      onError('That approver code was not recognised.')
    } else {
      onError(null)
      setCode('')
    }
    onChange(fresh)
  }

  if (me.approver) {
    return (
      <span className="flex items-center gap-2">
        <span className="font-semibold text-brand-deep">Approving as {me.approver}</span>
        <button className="text-muted underline hover:text-ink" onClick={() => apply('')}>
          Sign out
        </button>
      </span>
    )
  }
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (code) apply(code)
      }}
    >
      <label className="sr-only" htmlFor="approver-code">
        Approver code
      </label>
      <input
        id="approver-code"
        type="password"
        autoComplete="off"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Approver code"
        className="w-36 rounded-full border border-line bg-white px-3 py-1.5 text-sm"
      />
      <button
        type="submit"
        className="pressable rounded-full bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-deep"
      >
        Sign in
      </button>
    </form>
  )
}
