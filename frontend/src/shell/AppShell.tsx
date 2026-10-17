import { BookOpen, Bot, Ellipsis, History, Inbox, LogOut, Plug, Scale } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { signIn, useRuns, useSession, useWorld, waitingOf, type World } from '@/data/queries'
import { useLiveStatus } from '@/data/live'
import { AssistantDock } from '@/features/assistant/AssistantDock'
import { useAssistant } from '@/features/assistant/store'
import { useMine } from '@/features/request/turn'
import { LANGUAGES, getLang, setLang, t, tn, type Key, type Lang } from '@/i18n'
import { Brand, Menu, MenuChoice, MenuItem, MenuSeparator, Note, cx, toast } from '@/ui'
import { link, type Section } from './route'

// The four things the console is for. Everything else is one step away, under "More".
const SECTIONS: { id: Section; label: Key; icon: typeof Inbox }[] = [
  { id: 'decide', label: 'nav.decide', icon: Inbox },
  { id: 'history', label: 'nav.history', icon: History },
  { id: 'rules', label: 'nav.rules', icon: Scale },
  { id: 'agents', label: 'nav.agents', icon: Bot },
]

const TITLE: Partial<Record<Section, Key>> = {
  decide: 'nav.decide',
  history: 'nav.history',
  rules: 'nav.rules',
  agents: 'nav.agents',
  settings: 'nav.settings',
  guide: 'nav.guide',
}

/** How many requests wait, on the section where they are answered. */
function Waiting({ count, className }: { count: number; className?: string }) {
  if (count === 0) return null
  return (
    <span className={cx('tabular rounded-full bg-gold px-1.5 text-xs font-bold text-ink', className)}>
      <span aria-hidden>{count}</span>
      <span className="sr-only">{tn('nav.waiting', count)}</span>
    </span>
  )
}

/** Simulated or Sandbox: always in sight, because it is what an approval will touch. */
function WorldBadge({ world }: { world: World | null }) {
  if (!world) return null
  return (
    <a
      {...link('settings')}
      title={t(world === 'sandbox' ? 'world.sandbox.hint' : 'world.simulated.hint')}
      className={cx(
        'target pressable inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap',
        world === 'sandbox'
          ? 'border-brand/30 bg-brand-soft text-brand-deep'
          : 'border-line bg-wash text-muted hover:text-ink',
      )}
    >
      <span className={cx('size-1.5 rounded-full', world === 'sandbox' ? 'bg-brand' : 'bg-muted')} aria-hidden />
      {t(world === 'sandbox' ? 'world.sandbox' : 'world.simulated')}
    </a>
  )
}

function More({ section }: { section: Section }) {
  const { me } = useSession()
  const approver = me.data?.sign_in_required ? me.data.approver : null
  const elsewhere = section === 'settings' || section === 'guide'
  const settings = link('settings')
  const guide = link('guide')
  return (
    <Menu
      trigger={
        <button
          type="button"
          aria-label={t('shell.more')}
          className={cx(
            'target pressable inline-grid size-9 place-items-center rounded-sm hover:bg-line/50',
            elsewhere ? 'bg-brand-soft text-brand-deep' : 'text-muted hover:text-ink',
          )}
        >
          <Ellipsis className="size-5" aria-hidden />
        </button>
      }
    >
      <MenuItem icon={<Plug className="size-4" />} href={settings.href} onSelect={settings.onClick}>
        {t('nav.settings')}
      </MenuItem>
      <MenuItem icon={<BookOpen className="size-4" />} href={guide.href} onSelect={guide.onClick}>
        {t('nav.guide')}
      </MenuItem>
      <MenuSeparator />
      <MenuChoice
        label={t('shell.language')}
        value={getLang()}
        options={(Object.keys(LANGUAGES) as Lang[]).map((id) => ({ id, label: LANGUAGES[id] }))}
        onChange={setLang}
      />
      {approver && (
        <>
          <MenuSeparator />
          <p className="px-2.5 pt-2 pb-1 text-xs text-muted">{t('shell.signedInAs', { name: approver })}</p>
          <MenuItem icon={<LogOut className="size-4" />} onSelect={() => signIn('').catch(toast.error)}>
            {t('shell.signOut')}
          </MenuItem>
        </>
      )}
    </Menu>
  )
}

/** The frame around every screen of the console: where you are, and what an approval touches. */
export function AppShell({ section, children }: { section: Section; children: ReactNode }) {
  const runs = useRuns()
  const world = useWorld()
  const live = useLiveStatus()
  // What is counted is what is yours to answer, not what waits for another group.
  const mine = useMine()
  const waiting = runs.data ? waitingOf(runs.data).filter(mine).length : 0
  const { ready } = useSession()
  const assistantOpen = useAssistant().open

  // The tab says where you are, and how much is waiting, without being opened.
  useEffect(() => {
    const here = TITLE[section] ? t(TITLE[section]) : null
    document.title = [waiting > 0 ? `(${waiting})` : null, here, 'Tollsign'].filter(Boolean).join(' · ').replace(') · ', ') ')
  }, [section, waiting])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        // The address is where the console lives: the link only moves the focus.
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-ink focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        {t('shell.skip')}
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <a
            href="#"
            aria-label={t('shell.home')}
            className="target pressable -ml-1 flex shrink-0 items-center gap-2 rounded-sm px-1 font-extrabold tracking-tight"
          >
            <Brand />
            <span translate="no" className="max-sm:sr-only">
              Tollsign
            </span>
          </a>

          <nav aria-label={t('shell.sections')} className="ml-3 hidden items-center gap-1 md:flex">
            {SECTIONS.map(({ id, label }) => (
              <a
                key={id}
                {...link(id)}
                aria-current={section === id ? 'page' : undefined}
                className="pressable inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold text-muted hover:text-ink aria-[current=page]:bg-sheet aria-[current=page]:text-brand-deep aria-[current=page]:shadow-card"
              >
                {t(label)}
                {id === 'decide' && <Waiting count={waiting} />}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <WorldBadge world={world} />
            <More section={section} />
          </div>
        </div>
      </header>

      {live === 'lost' && (
        <div className="mx-auto w-full max-w-5xl px-4 pt-4 sm:px-6">
          <Note tone="hold" live>
            {t('shell.live.lost')}
          </Note>
        </div>
      )}

      {/* Room at the bottom for the bar a phone shows instead of the links at the top. */}
      {/* With the assistant open at the side, a wide screen keeps the page clear of it. */}
      <main
        id="content"
        tabIndex={-1}
        className={cx('flex-1 pb-20 outline-none md:pb-0', assistantOpen && 'xl:pr-112')}
      >
        {children}
      </main>

      {ready && <AssistantDock />}

      <nav
        aria-label={t('shell.sections')}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            {...link(id)}
            aria-current={section === id ? 'page' : undefined}
            className="pressable relative flex flex-col items-center gap-0.5 px-1 pt-2 pb-1.5 text-xs font-semibold text-muted aria-[current=page]:text-brand-deep"
          >
            <span className="relative">
              <Icon className="size-5" aria-hidden />
              {id === 'decide' && <Waiting count={waiting} className="absolute -top-1.5 left-3.5" />}
            </span>
            {t(label)}
          </a>
        ))}
      </nav>
    </div>
  )
}
