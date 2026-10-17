import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '@/core/api'
import type { FieldInfo } from '@/core/conditions'
import type { RoutingRule } from '@/core/types'
import { t, tr } from '@/i18n'
import { Button, Checkbox, Dialog, ErrorState, SkeletonRows, toast } from '@/ui'
import { ReviewBody } from './Review'

/**
 * Turning a rule on. The person is shown the rule as the server reads it now, and the yes is
 * for that rule alone: if it changed in the meantime the server refuses. A rule that would
 * leave some request held less than today is turned on only by saying so.
 */
export function Activate({
  rule,
  catalog,
  onClose,
  onDone,
}: {
  rule: RoutingRule
  catalog: FieldInfo[]
  onClose: () => void
  onDone: () => void
}) {
  // Asked every time the dialog opens and never kept: what is shown is what the server has now.
  const seen = useQuery({
    queryKey: ['rule-check', rule.id],
    queryFn: () => api.checkRule(rule),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  })
  const review = seen.data
  const [knowing, setKnowing] = useState(false)
  const [working, setWorking] = useState(false)

  async function turnOn() {
    if (!review || !rule.id) return
    setWorking(true)
    try {
      await api.activateRule(rule.id, review.hash, knowing)
      toast.done(t('activate.done'))
      onDone()
    } catch (problem) {
      toast.error(problem)
    } finally {
      setWorking(false)
    }
  }

  const loosens = (review?.count ?? 0) > 0
  return (
    <Dialog
      open
      onClose={onClose}
      size="lg"
      title={t('activate.title')}
      lead={<span translate="no">{tr(rule.name)}</span>}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" loading={working} disabled={!review || (loosens && !knowing)} onClick={turnOn}>
            {t('activate.confirm')}
          </Button>
        </>
      }
    >
      {seen.error ? (
        <ErrorState error={seen.error} onRetry={() => void seen.refetch()} retrying={seen.isFetching} />
      ) : !review ? (
        <SkeletonRows rows={5} />
      ) : (
        <div className="flex flex-col gap-4">
          <ReviewBody review={review} catalog={catalog} />
          {loosens && (
            <Checkbox checked={knowing} onChange={(e) => setKnowing(e.target.checked)}>
              {t('activate.knowing', { count: review.count })}
            </Checkbox>
          )}
          <p className="max-w-prose text-xs text-muted">{t('activate.note')}</p>
        </div>
      )}
    </Dialog>
  )
}
