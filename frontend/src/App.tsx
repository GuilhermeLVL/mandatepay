import { useCallback, useEffect, useState } from 'react'
import { api, type Me } from './api'
import { AuditView } from './AuditView'
import { HomeView } from './HomeView'
import { useLang } from './i18n'
import { LangSwitch } from './LangSwitch'
import { Landing } from './Landing'
import { RulesView } from './RulesView'
import { RunsView } from './RunsView'
import { SignIn } from './SignIn'
import type { AgentKind } from './TaskLauncher'
import type { AuditEvent, Catalog, ChainStatus, Mandate, Run, ToolkitInfo } from './types'

const TABS = ['Home', 'Approvals', 'Activity', 'Rules', 'Audit log'] as const
type Tab = (typeof TABS)[number]

export default function App() {
  // The console lives at #console so a reload stays where you were.
  const [inConsole, setInConsole] = useState(() => window.location.hash === '#console')
  const [tab, setTab] = useState<Tab>('Home')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [runs, setRuns] = useState<Run[]>([])
  const [mandates, setMandates] = useState<Mandate[]>([])
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [toolkit, setToolkit] = useState<ToolkitInfo | null>(null)
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [chain, setChain] = useState<ChainStatus | null>(null)
  const [gateway, setGateway] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  // Read here so the whole console re-renders when the language changes.
  useLang()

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
    // On connect the whole log arrives at once; one refresh after a burst is enough.
    let pending: number | undefined
    source.onmessage = (msg) => {
      const event = JSON.parse(msg.data) as AuditEvent
      setEvents((prev) => (prev.some((e) => e.seq === event.seq) ? prev : [...prev, event]))
      window.clearTimeout(pending)
      pending = window.setTimeout(refresh, 120)
    }
    source.onerror = () => setError('Lost the live connection. Retrying.')
    source.onopen = () => setError(null)
    return () => {
      window.clearTimeout(pending)
      source.close()
    }
  }, [refresh])

  const pending = runs.filter((r) => r.status === 'awaiting_approval').length

  function go(console: boolean) {
    window.history.replaceState(null, '', console ? '#console' : window.location.pathname)
    window.scrollTo(0, 0)
    setInConsole(console)
  }

  function openRun(run: Run) {
    setSelectedId(run.id)
    setTab(run.status === 'awaiting_approval' ? 'Approvals' : 'Activity')
  }

  async function start(kind: AgentKind, task: string, scenario: string | null) {
    const mandate = mandates.find((m) => !m.revoked)
    try {
      const run =
        kind === 'buyer'
          ? await api.startRun({ task, mandate_id: mandate!.id, scenario })
          : await api.startToolkitRun({ task, scenario })
      // Follow the task you just started; if it stops for approval it stays one click away.
      setSelectedId(run.id)
      setTab('Activity')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (!inConsole) return <Landing onEnter={() => go(true)} />

  const browser = { runs, events, mandates, catalog, toolkit, selectedId } as const

  return (
    <div className="flex min-h-screen flex-col lg:h-screen">
      <header className="shrink-0 border-b border-line bg-sheet">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-10 gap-y-2 px-4 sm:px-6">
          <button
            onClick={() => go(false)}
            aria-label="MandatePay, back to the start page"
            translate="no"
            className="py-4 text-xl font-extrabold tracking-tight text-brand-deep"
          >
            Mandate<span translate="no" className="text-brand">Pay</span>
          </button>
          <nav className="flex gap-6 self-stretch" aria-label="Sections">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                aria-current={tab === t ? 'page' : undefined}
                className="flex items-center gap-2 border-b-[3px] border-transparent pt-[3px] text-sm font-semibold text-muted hover:text-brand-deep aria-[current=page]:border-brand aria-[current=page]:text-brand-deep"
              >
                {t}
                {t === 'Approvals' && pending > 0 && (
                  <span className="rounded-full bg-gold px-1.5 text-xs text-ink">{pending}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4 py-3">
            <LangSwitch />
            {gateway && (
              <span className="rounded-full bg-paper px-3 py-1 text-xs font-semibold text-muted">
                {gateway === 'paypal' ? 'PayPal Sandbox' : 'Simulated payments'}
              </span>
            )}
            {me?.sign_in_required && <SignIn me={me} onChange={setMe} onError={setError} />}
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
          {tab === 'Approvals' || tab === 'Activity' ? (
            <RunsView
              {...browser}
              mode={tab === 'Approvals' ? 'approvals' : 'activity'}
              onSelect={setSelectedId}
              onNewTask={() => setTab('Home')}
              onToolkitChange={setToolkit}
              onError={setError}
            />
          ) : (
            <div className="scroll-thin lg:h-full lg:overflow-y-auto lg:pr-1">
              {tab === 'Home' && (
                <HomeView
                  runs={runs}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  onStart={start}
                  onReview={() => setTab('Approvals')}
                  onOpenRun={openRun}
                  onSeeActivity={() => setTab('Activity')}
                />
              )}
              {tab === 'Rules' && (
                <RulesView
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  onChange={refresh}
                  onToolkitChange={setToolkit}
                  onError={setError}
                />
              )}
              {tab === 'Audit log' && (
                <div className="py-8">
                  <AuditView events={events} chain={chain} />
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
