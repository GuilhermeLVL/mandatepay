import {
  ArrowLeft,
  Check,
  CircleHelp,
  Hand,
  History,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api, type Me } from './api'
import { AuditView } from './AuditView'
import { HomeView } from './HomeView'
import { useLang } from './i18n'
import { firstVisit, Intro } from './Intro'
import { Landing } from './Landing'
import { LangSwitch } from './LangSwitch'
import { RulesView } from './RulesView'
import { RunFocus } from './RunFocus'
import { RunsView } from './RunsView'
import { SetupView } from './SetupView'
import { SignIn } from './SignIn'
import type { AgentKind } from './TaskLauncher'
import type {
  AuditEvent,
  Catalog,
  ChainStatus,
  CustomCase,
  Mandate,
  Run,
  ToolkitInfo,
} from './types'

// The guide is the main path: intro, choose, then one task through watch, decide and result.
// History, rules and setup are side rooms reached from the corner, with a way back.
type View = 'intro' | 'home' | 'run' | 'approvals' | 'history' | 'audit' | 'rules' | 'setup'
const GUIDE: View[] = ['intro', 'home', 'run']
const STEPS = ['Choose', 'Watch', 'Decide', 'Result'] as const

const ROOMS: [View, string, LucideIcon][] = [
  ['history', 'History', History],
  ['rules', 'Rules', SlidersHorizontal],
  ['setup', 'Setup', Settings],
]

export default function App() {
  // The console lives at #console so a reload stays where you were.
  const [inConsole, setInConsole] = useState(() => window.location.hash === '#console')
  const [view, setView] = useState<View>(() => (firstVisit() ? 'intro' : 'home'))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // The task being followed through the guide.
  const [focusId, setFocusId] = useState<string | null>(null)
  // The step of the guide the followed task is showing.
  const [runShown, setRunShown] = useState<1 | 2 | 3>(1)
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

  // The live feed normally says when something changed. While an agent is working, also ask
  // directly, so a feed that went quiet (a proxy, a dropped connection) cannot freeze the page.
  const working = runs.some((r) => r.status === 'running' || r.status === 'resuming')
  useEffect(() => {
    if (!working) return
    const timer = window.setInterval(refresh, 1500)
    return () => window.clearInterval(timer)
  }, [working, refresh])

  const waiting = runs.filter((r) => r.status === 'awaiting_approval').length
  const focus = runs.find((r) => r.id === focusId)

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
      // The task gets the screen to itself; if it stops for approval, the decision is made there.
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
  const guided = GUIDE.includes(view)
  // Which of the four steps the guide is on: choosing, or wherever the followed task is.
  const step = view === 'run' ? runShown : view === 'home' ? 0 : -1
  const list = view === 'approvals' || view === 'history'

  return (
    <div className="flex h-screen flex-col bg-sheet">
      <header className="z-10 shrink-0 border-b border-line bg-sheet/90 backdrop-blur">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-3 sm:px-7">
          <button
            onClick={() => go(false)}
            aria-label="MandatePay, back to the start page"
            translate="no"
            className="flex items-center gap-2.5 justify-self-start text-xl font-extrabold tracking-tight text-brand-deep"
          >
            <span className="grid size-7 place-items-center rounded-lg bg-linear-to-br from-brand to-brand-deep text-white">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <span translate="no">
              Mandate<span translate="no" className="text-brand">Pay</span>
            </span>
          </button>

          {guided ? (
            <ol className="flex items-center gap-1" aria-label="Steps">
              {STEPS.map((name, i) => (
                <li key={name} className="flex items-center gap-1">
                  {i > 0 && <span className="h-0.5 w-4 rounded-full bg-line" aria-hidden />}
                  <span
                    aria-current={i === step ? 'step' : undefined}
                    className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors duration-300 ${
                      i === step
                        ? 'bg-brand-soft text-brand-deep'
                        : i < step
                          ? 'text-ink'
                          : 'text-muted'
                    }`}
                  >
                    <span
                      className={`grid size-5.5 place-items-center rounded-full text-xs font-bold transition-colors duration-300 ${
                        i === step
                          ? 'bg-brand text-white'
                          : i < step
                            ? 'bg-brand-deep text-white'
                            : 'bg-line text-muted'
                      }`}
                    >
                      {i < step ? <Check className="size-3" aria-hidden /> : i + 1}
                    </span>
                    <span className="hidden md:inline">{name}</span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <button
              onClick={() => show(focus ? 'run' : 'home')}
              className="flex items-center gap-2 text-sm font-semibold text-brand-deep hover:text-brand"
            >
              <ArrowLeft className="size-4" aria-hidden /> Back to the guide
            </button>
          )}

          <div className="flex items-center justify-end gap-1">
            {waiting > 0 && (
              <button
                onClick={() => show('approvals')}
                aria-current={view === 'approvals' ? 'page' : undefined}
                className="pressable enter mr-2 flex items-center gap-2 rounded-full bg-gold px-4 py-1.5 text-sm font-bold text-ink hover:bg-gold-deep"
              >
                <span className="hold-dot" aria-hidden />
                <Hand className="size-4" aria-hidden />
                {waiting === 1 ? '1 waiting for you' : `${waiting} waiting for you`}
              </button>
            )}
            {ROOMS.map(([room, label, Icon]) => (
              <button
                key={room}
                onClick={() => show(room)}
                aria-label={label}
                title={label}
                aria-current={view === room ? 'page' : undefined}
                className="pressable grid size-9 place-items-center rounded-full text-muted hover:bg-paper hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-deep"
              >
                <Icon className="size-[18px]" aria-hidden />
              </button>
            ))}
            <button
              onClick={() => show('intro')}
              aria-label="How this works"
              title="How this works"
              className="pressable grid size-9 place-items-center rounded-full text-muted hover:bg-paper hover:text-ink"
            >
              <CircleHelp className="size-[18px]" aria-hidden />
            </button>
            <span className="ml-2">
              <LangSwitch />
            </span>
            {me?.sign_in_required && <SignIn me={me} onChange={setMe} onError={setError} />}
          </div>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col">
        {error && (
          <p
            role="alert"
            className="enter mx-auto mt-4 w-full max-w-3xl shrink-0 rounded-xl bg-stop-soft px-4 py-2.5 text-sm text-stop"
          >
            {error}
          </p>
        )}
        <div className="min-h-0 flex-1">
          {list ? (
            <div className="mx-auto h-full w-full max-w-7xl bg-paper px-4 sm:px-6">
              <RunsView
                {...browser}
                mode={view === 'approvals' ? 'approvals' : 'activity'}
                onSelect={setSelectedId}
                onNewTask={() => show('home')}
                onOpenAudit={() => show('audit')}
                onToolkitChange={setToolkit}
                onError={setError}
              />
            </div>
          ) : (
            <div
              data-scroll
              className={`scroll-thin h-full overflow-y-auto ${guided ? '' : 'bg-paper px-4 sm:px-6'}`}
            >
              {view === 'intro' && (
                <Intro
                  simulated={gateway !== 'paypal'}
                  onStart={() => show('home')}
                  onSetup={() => show('setup')}
                />
              )}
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
                  key={focusId}
                  run={focus}
                  events={events.filter((e) => e.run_id === focusId)}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  onStart={start}
                  onHome={() => show('home')}
                  onStep={setRunShown}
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
                <div className="mx-auto max-w-5xl space-y-4 py-8">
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
    </div>
  )
}
