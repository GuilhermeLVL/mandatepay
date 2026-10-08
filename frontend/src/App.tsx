import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { queryClient, useAgents, useLiveFeed, useSession } from '@/data/queries'
import { DecidePage } from '@/features/decide/DecidePage'
import { HistoryPage } from '@/features/history/HistoryPage'
import { RequestPage } from '@/features/request/RequestPage'
import { useLang } from '@/i18n'
import { AppShell } from '@/shell/AppShell'
import { useRoute, type Route } from '@/shell/route'
import { SignInCard } from '@/shell/SignInCard'
import { ErrorState, Page, SkeletonRows, Toaster, TooltipProvider } from '@/ui'

// What is waiting and the history load with the console: they are what it is opened for. Each
// other section is fetched the first time it is opened.
const AgentsPage = lazy(() => import('@/features/agents/AgentsPage').then((m) => ({ default: m.AgentsPage })))
const GuidePage = lazy(() => import('@/features/guide/GuidePage').then((m) => ({ default: m.GuidePage })))
const RulesPage = lazy(() => import('@/features/rules/RulesPage').then((m) => ({ default: m.RulesPage })))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const Landing = lazy(() => import('@/features/landing/Landing').then((m) => ({ default: m.Landing })))
// Only whoever builds the console opens it, so nobody else downloads it.
const KitPage = lazy(() => import('@/features/kit/KitPage').then((m) => ({ default: m.KitPage })))

function Screen({ route }: { route: Route }) {
  switch (route.section) {
    case 'decide':
      return <DecidePage selectedId={route.parts[0]} />
    case 'history':
      // `insights` and `log` are views of the history; anything else after it is a request.
      if (route.parts[0] === 'insights' || route.parts[0] === 'log') return <HistoryPage view={route.parts[0]} />
      return route.parts[0] ? (
        <RequestPage id={route.parts[0]} toPath={route.parts[1] === 'path'} />
      ) : (
        <HistoryPage view="requests" />
      )
    case 'rules':
      return <RulesPage part={route.parts[0]} />
    case 'agents':
      return <AgentsPage parts={route.parts} />
    case 'settings':
      return <SettingsPage />
    case 'guide':
      return <GuidePage topic={route.parts[0]} />
    case 'kit':
      return <KitPage />
  }
}

const Waiting = () => (
  <Page>
    <SkeletonRows />
  </Page>
)

/** The console: it always opens on what is waiting for you. */
function Console({ route }: { route: Route }) {
  const { me, locked } = useSession()
  useLiveFeed()
  // Loaded before any list of requests is read, so each can say who asked.
  useAgents()

  return (
    <AppShell section={route.section}>
      {me.isPending ? (
        <Waiting />
      ) : me.error ? (
        <Page>
          <ErrorState error={me.error} onRetry={me.refetch} retrying={me.isFetching} />
        </Page>
      ) : locked ? (
        <SignInCard />
      ) : (
        <Suspense fallback={<Waiting />}>
          <Screen route={route} />
        </Suspense>
      )}
    </AppShell>
  )
}

export default function App() {
  const route = useRoute()
  // Everything under here is drawn again when the language changes.
  const lang = useLang()
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div key={lang}>
          {route.landing ? (
            <Suspense fallback={null}>
              <Landing />
            </Suspense>
          ) : (
            <Console route={route} />
          )}
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  )
}
