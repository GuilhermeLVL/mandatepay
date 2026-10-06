import { ArrowLeft, CircleHelp, Hand } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api, type Me } from './api'
import { AuditView } from './AuditView'
import { HomeView } from './HomeView'
import { useLang } from './i18n'
import { Landing } from './Landing'
import { LangSwitch } from './LangSwitch'
import { RulesView } from './RulesView'
import { RunFocus } from './RunFocus'
import { RunsView } from './RunsView'
import { SetupView } from './SetupView'
import { SignIn } from './SignIn'
import type { AgentKind } from './TaskLauncher'
import { firstVisit, Welcome } from './Welcome'
import type {
  AuditEvent,
  Catalog,
  ChainStatus,
  CustomCase,
  Mandate,
  Run,
  ToolkitInfo,
} from './types'

// The three places in the top bar. A running task, the approval queue and the audit log are
// reached from inside them.
const TABS = [
  ['home', 'Start'],
  ['history', 'History'],
  ['rules', 'Rules'],
  ['setup', 'Setup'],
] as const
type View = (typeof TABS)[number][0] | 'run' | 'approvals' | 'audit'

const TAB_OF: Record<View, (typeof TABS)[number][0] | null> = {
  home: 'home',
  run: 'home',
  approvals: null,
  history: 'history',
  audit: 'history',
  rules: 'rules',
  setup: 'setup',
}

export default function App() {
  // The console lives at #console so a reload stays where you were.
  const [inConsole, setInConsole] = useState(() => window.location.hash === '#console')
  const [view, setView] = useState<View>('home')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // The task being followed on its own page.
  const [focusId, setFocusId] = useState<string | null>(null)
  const [runs, setRuns] = useState<Run[]>([])
  const [mandates, setMandates] = useState<Mandate[]>([])
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [toolkit, setToolkit] = useState<ToolkitInfo | null>(null)
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [chain, setChain] = useState<ChainStatus | null>(null)
  const [gateway, setGateway] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  // The four-step guide: once on a first visit, and again from the help button.
  const [welcome, setWelcome] = useState(firstVisit)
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

  // The live feed normally says when something changed. While an agent is working, also ask
  // directly, so a feed that went quiet (a proxy, a dropped connection) cannot freeze the page.
  const working = runs.some((r) => r.status === 'running' || r.status === 'resuming')
  useEffect(() => {
    if (!working) return
    const timer = window.setInterval(refresh, 1500)
    return () => window.clearInterval(timer)
  }, [working, refresh])

  const waiting = runs.filter((r) => r.status === 'awaiting_approval').length

  function go(console: boolean) {
    window.history.replaceState(null, '', console ? '#console' : window.location.pathname)
    window.scrollTo(0, 0)
    setInConsole(console)
  }

  function show(next: View) {
    setView(next)
    document.querySelector('[data-scroll]')?.scrollTo(0, 0)
  }

  async function start(
    kind: AgentKind,
    task: string,
    scenario: string | null,
    custom?: CustomCase,
  ) {
    const mandate = mandates.find((m) => !m.revoked)
    try {
      const run =
        kind === 'buyer'
          ? await api.startRun({ task, mandate_id: mandate!.id, scenario, custom })
          : await api.startToolkitRun({ task, scenario, custom })
      // The task gets a page of its own; if it stops for approval, the decision is made there.
      setRuns((prev) => (prev.some((r) => r.id === run.id) ? prev : [run, ...prev]))
      setFocusId(run.id)
      show('run')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function restartDemo() {
    try {
      await api.resetDemo()
      setEvents([])
      setFocusId(null)
      setSelectedId(null)
      setToolkit(await api.toolkit())
      await refresh()
      show('home')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (!inConsole) return <Landing onEnter={() => go(true)} />

  const browser = { runs, events, mandates, catalog, toolkit, selectedId } as const
  const list = view === 'approvals' || view === 'history'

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
            {TABS.map(([id, label]) => (
              <button
                key={id}
                onClick={() => show(id)}
                aria-current={TAB_OF[view] === id ? 'page' : undefined}
                className="flex items-center gap-2 border-b-[3px] border-transparent pt-[3px] text-sm font-semibold text-muted hover:text-brand-deep aria-[current=page]:border-brand aria-[current=page]:text-brand-deep"
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4 py-3">
            {waiting > 0 && (
              <button
                onClick={() => show('approvals')}
                aria-current={view === 'approvals' ? 'page' : undefined}
                className="pressable enter flex items-center gap-2 rounded-full bg-gold px-4 py-1.5 text-sm font-bold text-ink hover:bg-gold-deep"
              >
                <span className="hold-dot" aria-hidden />
                <Hand className="size-4" aria-hidden />
                {waiting === 1 ? '1 waiting for you' : `${waiting} waiting for you`}
              </button>
            )}
            <button
              onClick={() => setWelcome(true)}
              aria-label="How this works"
              title="How this works"
              className="pressable grid size-8 place-items-center rounded-full border border-line text-brand-deep hover:bg-brand-soft"
            >
              <CircleHelp className="size-4" aria-hidden />
            </button>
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
          {list ? (
            <RunsView
              {...browser}
              mode={view === 'approvals' ? 'approvals' : 'activity'}
              onSelect={setSelectedId}
              onNewTask={() => show('home')}
              onOpenAudit={() => show('audit')}
              onToolkitChange={setToolkit}
              onError={setError}
            />
          ) : (
            <div data-scroll className="scroll-thin lg:h-full lg:overflow-y-auto lg:pr-1">
              {view === 'home' && (
                <HomeView
                  runs={runs}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  onStart={start}
                  onReview={() => show('approvals')}
                  onRules={() => show('rules')}
                />
              )}
              {view === 'run' && (
                <RunFocus
                  run={runs.find((r) => r.id === focusId)}
                  events={events.filter((e) => e.run_id === focusId)}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  onStart={start}
                  onHome={() => show('home')}
                  onRules={() => show('rules')}
                  onError={setError}
                />
              )}
              {view === 'rules' && (
                <RulesView
                  runs={runs}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  canRestart={me?.can_restart_demo ?? false}
                  onChange={refresh}
                  onToolkitChange={setToolkit}
                  onRestart={restartDemo}
                  onTasks={() => show('home')}
                  onError={setError}
                />
              )}
              {view === 'setup' && <SetupView onTasks={() => show('home')} onError={setError} />}
              {view === 'audit' && (
                <div className="space-y-4 py-8">
                  <button
                    onClick={() => show('history')}
                    className="flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-deep"
                  >
                    <ArrowLeft className="size-4" aria-hidden /> Back to history
                  </button>
                  <AuditView events={events} chain={chain} />
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {welcome && gateway && (
        <Welcome
          simulated={gateway !== 'paypal'}
          onExplore={() => {
            setWelcome(false)
            show('home')
          }}
          onSetup={() => {
            setWelcome(false)
            show('setup')
          }}
        />
      )}
    </div>
  )
}
