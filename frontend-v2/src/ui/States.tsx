import { CloudOff } from 'lucide-react'
import type { ReactNode } from 'react'
import { t, tr } from '@/i18n'
import { Button } from './Button'
import { cx } from './cx'

/** A place where something is on its way, in the shape of what will arrive. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('skeleton', className)} aria-hidden />
}

/** Rows of a list that is loading. */
export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label={t('common.loading')} className="flex flex-col divide-y divide-line">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 py-4">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  )
}

/** There is nothing here, said plainly, with the next thing to do when there is one. */
export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon?: ReactNode
  title: ReactNode
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cx('flex flex-col items-center gap-3 px-4 py-12 text-center', className)}>
      {icon && (
        <span className="grid size-11 place-items-center rounded-full bg-brand-soft text-brand-deep">{icon}</span>
      )}
      <div>
        <p className="text-lg font-bold text-balance">{title}</p>
        {children && <div className="mx-auto mt-1 max-w-prose text-sm text-muted">{children}</div>}
      </div>
      {action}
    </div>
  )
}

/** Something could not be loaded: what the server said, and a way to ask again. */
export function ErrorState({
  error,
  onRetry,
  retrying,
  className,
}: {
  error: unknown
  onRetry?: () => void
  retrying?: boolean
  className?: string
}) {
  const message = error instanceof Error ? error.message : String(error)
  return (
    <div role="alert" className={cx('flex flex-col items-center gap-3 px-4 py-12 text-center', className)}>
      <span className="grid size-11 place-items-center rounded-full bg-stop-soft text-stop">
        <CloudOff className="size-5" aria-hidden />
      </span>
      <div>
        <p className="text-lg font-bold">{t('common.loadFailed')}</p>
        <p className="mx-auto mt-1 max-w-prose text-sm text-muted">{tr(message)}</p>
      </div>
      {onRetry && (
        <Button onClick={onRetry} loading={retrying}>
          {t('common.retry')}
        </Button>
      )}
    </div>
  )
}

interface Loadable<T> {
  data: T | undefined
  error: unknown
  isPending: boolean
  isFetching: boolean
  refetch: () => unknown
}

/**
 * The four states of anything that is loaded, in one place: on its way, failed, empty, there.
 * What was loaded before stays on screen while it is asked for again.
 */
export function Async<T>({
  query,
  loading,
  empty,
  isEmpty,
  children,
}: {
  query: Loadable<T>
  /** The shape of what is coming. */
  loading?: ReactNode
  /** What to show when it came back with nothing in it. */
  empty?: ReactNode
  isEmpty?: (data: T) => boolean
  children: (data: T) => ReactNode
}) {
  if (query.data !== undefined) {
    if (empty && (isEmpty ? isEmpty(query.data) : Array.isArray(query.data) && query.data.length === 0)) {
      return <>{empty}</>
    }
    return <>{children(query.data)}</>
  }
  if (query.isPending) return <>{loading ?? <SkeletonRows />}</>
  return <ErrorState error={query.error} onRetry={query.refetch} retrying={query.isFetching} />
}
