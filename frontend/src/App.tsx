import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { setAgents } from './agents'
import { LabView } from './LabView'
import { api, authHeaders, type Me } from './api'
import { follow } from './stream'
import { AgentsView } from './AgentsView'
import { AuditView } from './AuditView'
import { useLang } from './i18n'
import { InboxView } from './InboxView'
import { Landing } from './Landing'
import { LangSwitch } from './LangSwitch'
import { LearnView } from './LearnView'
import { useRoute } from './route'
import { RulesView } from './RulesView'
import { RunFocus } from './RunFocus'
import { RunsView } from './RunsView'
import { SetupView } from './SetupView'
import { SignIn } from './SignIn'
import { TopBar } from './TopBar'
import type { AgentKind } from './TaskLauncher'
import { Sheet, TextLink } from './ui'
import { WorldContext } from './world'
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

// The console is where requests get answered: it always opens on what is waiting for you.

export default function App() {
  const [route, navigate] = useRoute()
  const { view } = route
  // The task being followed step by step.
  const focusId = view === 'run' ? route.id : null
  // The task started on this visit: its path is played out; any other opens as it stands.
  const [startedId, setStartedId] = useState<string | null>(null)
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

  const refresh = useCallback(async () => {
    try {
      const [r, m, c, a] = await Promise.all([
        api.runs(),
        api.mandates(),
        api.verify(),
        // Before the list of runs is shown, so every request can say who asked.
        api.agents().catch(() => []),
      ])
      setAgents(a)
      setRuns(r)
      setMandates(m)
      setChain(c)
      setLoaded(true)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    api.me().then(setMe, () => {})
  }, [])

  // A server with sign-in on answers nothing without a code: until someone signs in there is
  // nothing to load, and after they do everything is loaded as them.
  const locked = Boolean(me?.sign_in_required && !me.approver)
  const who = me === null ? null : locked ? null : (me.approver ?? 'anyone')
  useEffect(() => {
    if (who === null) return
    api.catalog().then(setCatalog, (e: Error) => setError(e.message))
    api.setup().then(setSetup, () => {})
    api.toolkit().then(setToolkit, () => {})
    refresh()

    // The audit log is the single live feed: every new entry also means run state changed.
    // On connect the whole log arrives at once; one refresh after a burst is enough.
    let pending: number | undefined
    const close = follow('/api/audit/stream', {
      headers: authHeaders,
      onMessage: (data) => {
        const event = JSON.parse(data) as AuditEvent
        setEvents((prev) => (prev.some((e) => e.seq === event.seq) ? prev : [...prev, event]))
        window.clearTimeout(pending)
        pending = window.setTimeout(refresh, 120)
      },
      onError: () => setError('Lost the live connection. Retrying.'),
      onOpen: () => setError(null),
    })
    return () => {
      window.clearTimeout(pending)
      close()
    }
  }, [refresh, who])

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
    return <Landing onEnter={() => navigate('home')} />
  }

  const events_of = (id: string | null) => events.filter((e) => e.run_id === id)

  return (
    <WorldContext value={sandbox ? 'sandbox' : 'simulated'}>
    <div className="flex h-screen flex-col bg-paper">
      <TopBar
        view={view}
        waiting={waiting.length}
        world={setup === null ? null : sandbox ? 'sandbox' : 'simulated'}
        onGo={navigate}
      >
        <LangSwitch />
        {me?.sign_in_required && !locked && <SignIn me={me} onChange={setMe} onError={setError} />}
      </TopBar>

        <main className="flex min-h-0 flex-1 flex-col">
          {error && (
            <p
              role="alert"
              className="enter mx-auto mt-4 w-full max-w-3xl shrink-0 rounded-lg bg-stop-soft px-4 py-2.5 text-sm text-stop"
            >
              {error}
            </p>
          )}
          <div key={view === 'run' ? 'test' : view} className="view min-h-0 flex-1">
            {locked && me ? (
              <div className="mx-auto w-full max-w-xl px-4 pt-10">
                <Sheet className="px-6 py-10 text-center sm:px-10">
                  <h1 className="title text-title">This server asks for a personal code</h1>
                  <p className="mx-auto mt-2 max-w-prose text-muted">
                    Nothing is shown and nothing can be started without one. Whoever runs the
                    server hands the codes out.
                  </p>
                  <div className="mt-6 flex justify-center">
                    <SignIn me={me} onChange={setMe} onError={setError} />
                  </div>
                </Sheet>
              </div>
            ) : view === 'home' ? (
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
              <div data-scroll className="scroll-thin h-full overflow-y-auto px-4 sm:px-6">
                <RunsView
                  runs={runs}
                  events={events}
                  mandates={mandates}
                  catalog={catalog}
                  toolkit={toolkit}
                  selectedId={route.id}
                  onSelect={(id) => navigate('activity', id)}
                  onBack={() => navigate('activity')}
                  onDecide={(id) => navigate('home', id)}
                  onOpenAudit={() => navigate('audit')}
                  onFollow={(id) => navigate('lab', id)}
                  onError={setError}
                />
              </div>
            ) : (
              <div
                data-scroll
                className="scroll-thin h-full overflow-y-auto px-4 sm:px-6"
              >
                {view === 'test' && (
                  <TestView
                    runs={runs}
                    mandates={mandates}
                    catalog={catalog}
                    toolkit={toolkit}
                    setup={setup}
                    focus={route.id}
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
                    onPlayed={played}
                    onError={setError}
                  />
                )}
                {view === 'rules' && (
                  <RulesView
                    events={events}
                    mandates={mandates}
                    catalog={catalog}
                    part={route.id}
                    onPart={(part) => navigate('rules', part)}
                    onTasks={(agent) => navigate('test', agent)}
                    onAgents={(agent) => navigate('agents', agent)}
                    onError={setError}
                  />
                )}
                {view === 'lab' && <LabView runs={runs} events={events} follows={route.id} onGo={navigate} />}
                {view === 'agents' && (
                  <AgentsView
                    agent={route.id}
                    runs={runs}
                    mandates={mandates}
                    catalog={catalog}
                    toolkit={toolkit}
                    onGo={navigate}
                    onChange={refresh}
                    onToolkitChange={setToolkit}
                    onError={setError}
                  />
                )}
                {view === 'setup' && (
                  <SetupView
                    canRestart={me?.can_restart_demo ?? false}
                    onRestart={restartDemo}
                    onGo={navigate}
                    onError={setError}
                  />
                )}
                {view === 'learn' && <LearnView topic={route.id} setup={setup} onGo={navigate} />}
                {view === 'audit' && (
                  <div className="mx-auto w-full max-w-4xl py-7">
                    <TextLink onClick={() => navigate('activity')} className="mb-4 text-sm">
                      <ArrowLeft className="size-4" aria-hidden /> Back to the history
                    </TextLink>
                    <AuditView events={events} chain={chain} />
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
    </div>
    </WorldContext>
  )
}
