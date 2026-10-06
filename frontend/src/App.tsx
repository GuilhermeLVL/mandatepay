import {
  ArrowLeft,
  BookOpen,
  Check,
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
import { LearnView } from './LearnView'
import { useRoute, type View } from './route'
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
  SetupStatus,
  ToolkitInfo,
} from './types'

// The guide is the main path: intro, choose, then one task through watch, decide and result.
// History, rules, setup and the tutorials are side rooms, each with a way back.
const GUIDE: View[] = ['intro', 'home', 'run']
const STEPS = ['Choose', 'Watch', 'Decide', 'Result'] as const

const ROOMS: [View, string, LucideIcon][] = [
  ['history', 'History', History],
  ['rules', 'Rules', SlidersHorizontal],
  ['setup', 'Setup', Settings],
  ['learn', 'Guide', BookOpen],
]
const ROOM_NAME: Partial<Record<View, string>> = {
  approvals: 'Waiting for you',
  history: 'History',
  audit: 'Audit log',
  rules: 'Rules',
  setup: 'Setup',
  learn: 'Guide',
}

export default function App() {
  const [route, navigate] = useRoute()
  const { view } = route
  // The task being followed through the guide, and the one open in a list.
  const focusId = view === 'run' ? route.id : null
  const selectedId = view === 'history' || view === 'approvals' ? route.id : null
  // The task started on this visit: its path is played out; any other opens as it stands.
  const [startedId, setStartedId] = useState<string | null>(null)
  // The step of the guide the followed task is showing.
  const [runShown, setRunShown] = useState<1 | 2 | 3>(1)
  const [runs, setRuns] = useState<Run[]>([])
  const [loaded, setLoaded] = useState(false)
  const [mandates, setMandates] = useState<Mandate[]>([])
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [toolkit, setToolkit] = useState<ToolkitInfo | null>(null)
  const [setup, setSetup] = useState<SetupStatus | null>(null)
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [chain, setChain] = useState<ChainStatus | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  // Read here so the whole console re-renders when the language changes.
  useLang()

  // A first visit that lands straight on the console still gets the welcome. Only on arrival:
  // after that the welcome is one click away, under Guide.
  const [arrival] = useState(() => route.console && view === 'home' && firstVisit())
  useEffect(() => {
    if (arrival) navigate('intro', null, { replace: true })
  }, [arrival, navigate])

  const refresh = useCallback(async () => {
    try {
      const [r, m, c] = await Promise.all([api.runs(), api.mandates(), api.verify()])
      setRuns(r)
      setMandates(m)
      setChain(c)
      setLoaded(true)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    api.catalog().then(setCatalog, (e: Error) => setError(e.message))
    api.setup().then(setSetup, () => {})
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

  // Oldest first: the one that has waited longest is the next to decide.
  const waiting = runs.filter((r) => r.status === 'awaiting_approval').reverse()
  const focus = runs.find((r) => r.id === focusId)
  const sandbox = Boolean(setup?.payments.mode === 'paypal' && setup.payments.credentials)

  // A linked or reloaded task that is not on this server (cleared, mistyped) has no screen.
  const lost = view === 'run' && loaded && (!focusId || (!focus && focusId !== startedId))
  useEffect(() => {
    if (lost) navigate('home', null, { replace: true })
  }, [lost, navigate])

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
      setStartedId(run.id)
      setRunShown(1)
      navigate('run', run.id)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function restartDemo() {
    try {
      await api.resetDemo()
      setEvents([])
      setToolkit(await api.toolkit())
      await refresh()
      navigate('home')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (!route.console) {
    return <Landing onEnter={() => navigate(firstVisit() ? 'intro' : 'home')} />
  }

  const browser = { runs, events, mandates, catalog, toolkit, selectedId } as const
  const guided = GUIDE.includes(view)
  // Which of the four steps the guide is on: choosing, or wherever the followed task is.
  const step = view === 'run' ? runShown : view === 'home' ? 0 : -1
  const list = view === 'approvals' || view === 'history'

  return (
    <div className="flex h-screen flex-col bg-sheet">
      <header className="z-10 shrink-0 border-b border-line bg-sheet/90 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-7">
          <div className="flex shrink-0 items-center gap-3">
            <button
              onClick={() => navigate.out()}
              aria-label="MandatePay, back to the start page"
              title="Back to the start page"
              className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-brand-deep"
            >
              <span className="grid size-7 place-items-center rounded-lg bg-linear-to-br from-brand to-brand-deep text-white">
                <ShieldCheck className="size-4" aria-hidden />
              </span>
              <span translate="no" className="hidden sm:inline">
                Mandate
                <span translate="no" className="text-brand">
                  Pay
                </span>
              </span>
            </button>
            {setup && (
              <button
                onClick={() => navigate('setup')}
                title="What this server is connected to. Click to see or change it."
                className={`pressable hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap md:flex ${
                  sandbox ? 'bg-mint-soft text-mint' : 'bg-paper text-muted'
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${sandbox ? 'bg-mint' : 'bg-muted'}`}
                  aria-hidden
                />
                {sandbox ? 'PayPal Sandbox' : 'Simulated'}
              </button>
            )}
          </div>

          {guided ? (
            <ol
              className="order-last flex w-full items-center justify-center gap-1 lg:order-none lg:w-auto lg:flex-1"
              aria-label="Steps"
            >
              {STEPS.map((name, i) => {
                const mark = (
                  <>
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
                    <span className={`hidden whitespace-nowrap ${i === step ? 'sm:inline' : 'xl:inline'}`}>
                      {name}
                    </span>
                  </>
                )
                const look = `flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors duration-300 ${
                  i === step ? 'bg-brand-soft text-brand-deep' : i < step ? 'text-ink' : 'text-muted'
                }`
                return (
                  <li key={name} className="flex items-center gap-1">
                    {i > 0 && <span className="h-0.5 w-4 rounded-full bg-line" aria-hidden />}
                    {/* Choosing is always one click away, whatever the task on screen is doing. */}
                    {i === 0 && step !== 0 ? (
                      <button
                        onClick={() => navigate('home')}
                        title="Back to the tasks"
                        className={`${look} hover:bg-brand-soft hover:text-brand-deep`}
                      >
                        {mark}
                      </button>
                    ) : (
                      <span aria-current={i === step ? 'step' : undefined} className={look}>
                        {mark}
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>
          ) : (
            <div className="order-last flex w-full items-center justify-center gap-3 lg:order-none lg:w-auto lg:flex-1">
              <button
                onClick={() => navigate(view === 'audit' ? 'history' : 'home')}
                className="pressable flex items-center gap-2 rounded-full bg-brand-soft px-3.5 py-1.5 text-sm font-semibold text-brand-deep hover:bg-brand hover:text-white"
              >
                <ArrowLeft className="size-4" aria-hidden />
                {view === 'audit' ? 'Back to history' : 'Back to the tasks'}
              </button>
              <span className="text-sm font-semibold text-muted">{ROOM_NAME[view]}</span>
            </div>
          )}

          <nav className="ml-auto flex shrink-0 items-center justify-end gap-1" aria-label="Sections">
            {waiting.length > 0 && (
              <button
                onClick={() => navigate('run', waiting[0].id)}
                title="Open the request that has waited longest"
                className="pressable enter mr-1 flex items-center gap-2 rounded-full bg-gold px-3.5 py-1.5 text-sm font-bold whitespace-nowrap text-ink hover:bg-gold-deep"
              >
                <span className="hold-dot" aria-hidden />
                <Hand className="size-4" aria-hidden />
                <span className="hidden 2xl:inline">
                  {waiting.length === 1 ? '1 waiting for you' : `${waiting.length} waiting for you`}
                </span>
                <span className="2xl:hidden" translate="no">
                  {waiting.length}
                </span>
              </button>
            )}
            {ROOMS.map(([room, label, Icon]) => (
              <button
                key={room}
                onClick={() => navigate(room)}
                aria-label={label}
                title={label}
                aria-current={view === room ? 'page' : undefined}
                className="pressable flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold text-muted hover:bg-paper hover:text-ink aria-[current=page]:bg-brand-soft aria-[current=page]:text-brand-deep"
              >
                <Icon className="size-[18px]" aria-hidden />
                <span className="hidden 2xl:inline">{label}</span>
              </button>
            ))}
            <span className="ml-1">
              <LangSwitch />
            </span>
            {me?.sign_in_required && <SignIn me={me} onChange={setMe} onError={setError} />}
          </nav>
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
                onSelect={(id) => navigate(view, id, { replace: true })}
                onNewTask={() => navigate('home')}
                onOpenAudit={() => navigate('audit')}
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
                  simulated={!sandbox}
                  onStart={() => navigate('home')}
                  onSetup={() => navigate('learn', 'paypal')}
                />
              )}
              {view === 'home' && (
                <HomeView
                  runs={runs}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  setup={setup}
                  onStart={start}
                  onReview={() => waiting[0] && navigate('run', waiting[0].id)}
                  onGo={navigate}
                />
              )}
              {view === 'run' && (
                <RunFocus
                  key={focusId}
                  run={focus}
                  fresh={focusId === startedId}
                  events={events.filter((e) => e.run_id === focusId)}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  waiting={waiting.map((r) => r.id).filter((id) => id !== focusId)}
                  onStart={start}
                  onGo={navigate}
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
                  onTasks={() => navigate('home')}
                  onError={setError}
                />
              )}
              {view === 'setup' && (
                <SetupView onTasks={() => navigate('home')} onGo={navigate} onError={setError} />
              )}
              {view === 'learn' && <LearnView topic={route.id} setup={setup} onGo={navigate} />}
              {view === 'audit' && (
                <div className="mx-auto max-w-5xl py-8">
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
