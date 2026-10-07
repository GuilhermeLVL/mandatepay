import { ArrowLeft, Check, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api, type Me } from './api'
import { AuditView } from './AuditView'
import { useLang } from './i18n'
import { InboxView } from './InboxView'
import { firstVisit, Intro } from './Intro'
import { Landing } from './Landing'
import { LangSwitch } from './LangSwitch'
import { LearnView } from './LearnView'
import { useRoute } from './route'
import { RulesView } from './RulesView'
import { RunFocus } from './RunFocus'
import { RunsView } from './RunsView'
import { SetupView } from './SetupView'
import { Sidebar } from './Sidebar'
import { SignIn } from './SignIn'
import type { AgentKind } from './TaskLauncher'
import { TestView } from './TestView'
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

// The console is where requests get answered: it opens on the inbox. Testing is one of its
// sections, and a test is followed through four steps.
const STEPS = ['Choose', 'Watch', 'Decide', 'Result'] as const

export default function App() {
  const [route, navigate] = useRoute()
  const { view } = route
  // The task being followed step by step.
  const focusId = view === 'run' ? route.id : null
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

  const played = useCallback(() => setStartedId(null), [])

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

  // The four steps belong to testing: choosing a test, then wherever the followed task is.
  const stepped = view === 'test' || view === 'run'
  const step = view === 'run' ? runShown : 0
  const events_of = (id: string | null) => events.filter((e) => e.run_id === id)

  return (
    <div className="flex h-screen flex-col bg-paper lg:flex-row">
      <Sidebar view={view} waiting={waiting.length} onGo={navigate} />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Which world this is, always in sight: test money, or nothing leaving this server. */}
        <div
          className={`flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-1.5 text-xs font-semibold sm:px-6 ${
            sandbox ? 'bg-mint-soft text-mint' : 'bg-line/60 text-muted'
          }`}
        >
          <button
            onClick={() => navigate.out()}
            aria-label="MandatePay, back to the start page"
            className="grid size-6 place-items-center rounded-md bg-linear-to-br from-brand to-brand-deep text-white lg:hidden"
          >
            <ShieldCheck className="size-3.5" aria-hidden />
          </button>
          <span className="flex items-center gap-1.5">
            <span className={`size-1.5 rounded-full ${sandbox ? 'bg-mint' : 'bg-muted'}`} aria-hidden />
            {setup === null
              ? 'Checking what this server is connected to.'
              : sandbox
                ? 'PayPal Sandbox: real API calls, test money.'
                : 'Simulated: nothing leaves this server.'}
          </span>
          <button onClick={() => navigate('setup')} className="underline-offset-2 hover:underline">
            {sandbox ? 'See the connection' : 'How to connect it'}
          </button>
          <span className="ml-auto flex items-center gap-3">
            <LangSwitch />
            {me?.sign_in_required && <SignIn me={me} onChange={setMe} onError={setError} />}
          </span>
        </div>

        {stepped && (
          <ol
            className="flex shrink-0 items-center justify-center gap-1 border-b border-line bg-sheet px-4 py-2"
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
                  <span className={`whitespace-nowrap ${i === step ? '' : 'hidden sm:inline'}`}>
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
                      onClick={() => navigate('test')}
                      title="Back to the tests"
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
        )}

        <main className="flex min-h-0 flex-1 flex-col">
          {error && (
            <p
              role="alert"
              className="enter mx-auto mt-4 w-full max-w-3xl shrink-0 rounded-xl bg-stop-soft px-4 py-2.5 text-sm text-stop"
            >
              {error}
            </p>
          )}
          <div key={view === 'run' ? 'test' : view} className="view min-h-0 flex-1">
            {view === 'home' ? (
              <InboxView
                runs={runs}
                events={events}
                mandates={mandates}
                catalog={catalog}
                toolkit={toolkit}
                setup={setup}
                me={me}
                selectedId={route.id}
                onSelect={(id) => navigate('home', id, { replace: true })}
                onGo={navigate}
                onToolkitChange={setToolkit}
                onError={setError}
              />
            ) : view === 'activity' ? (
              <div className="mx-auto h-full w-full max-w-7xl px-4 sm:px-6">
                <RunsView
                  runs={runs}
                  events={events}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  selectedId={route.id}
                  onSelect={(id) => navigate('activity', id, { replace: true })}
                  onNewTask={() => navigate('test')}
                  onOpenAudit={() => navigate('audit')}
                  mode="activity"
                  onToolkitChange={setToolkit}
                  onError={setError}
                />
              </div>
            ) : (
              <div
                data-scroll
                className={`scroll-thin h-full overflow-y-auto ${
                  view === 'run' || view === 'intro' || view === 'test' ? 'bg-sheet' : 'px-4 sm:px-6'
                }`}
              >
                {view === 'intro' && (
                  <Intro
                    simulated={!sandbox}
                    onStart={() => navigate('test')}
                    onSetup={() => navigate('learn', 'paypal')}
                  />
                )}
                {view === 'test' && (
                  <TestView
                    runs={runs}
                    mandates={mandates}
                    catalog={catalog}
                    toolkit={toolkit}
                    setup={setup}
                    onStart={start}
                    onGo={navigate}
                  />
                )}
                {view === 'run' && (
                  <RunFocus
                    key={focusId}
                    run={focus}
                    fresh={focusId === startedId}
                    events={events_of(focusId)}
                    mandates={mandates}
                    catalog={catalog}
                    toolkit={toolkit}
                    waiting={waiting.map((r) => r.id).filter((id) => id !== focusId)}
                    onStart={start}
                    onGo={navigate}
                    onStep={setRunShown}
                    onPlayed={played}
                    onError={setError}
                  />
                )}
                {view === 'rules' && (
                  <RulesView
                    runs={runs}
                    events={events}
                    mandates={mandates}
                    catalog={catalog}
                    toolkit={toolkit}
                    canRestart={me?.can_restart_demo ?? false}
                    onChange={refresh}
                    onToolkitChange={setToolkit}
                    onRestart={restartDemo}
                    onTasks={() => navigate('test')}
                    onError={setError}
                  />
                )}
                {view === 'setup' && <SetupView onGo={navigate} onError={setError} />}
                {view === 'learn' && <LearnView topic={route.id} setup={setup} onGo={navigate} />}
                {view === 'audit' && (
                  <div className="mx-auto max-w-5xl py-8">
                    <button
                      onClick={() => navigate('activity')}
                      className="mb-4 flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-deep"
                    >
                      <ArrowLeft className="size-4" aria-hidden /> Back to activity
                    </button>
                    <AuditView events={events} chain={chain} />
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
