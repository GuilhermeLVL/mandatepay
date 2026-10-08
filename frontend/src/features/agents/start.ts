import { useState } from 'react'
import { api } from '@/core/api'
import type { CustomCase, Run } from '@/core/types'
import { keys, queryClient } from '@/data/queries'
import { t } from '@/i18n'
import { navigate } from '@/shell/route'
import { toast } from '@/ui'

/**
 * Hands a task to one of the two agents that ship with the server and opens the request, so
 * what the rules make of it is watched as it happens.
 */
export async function startTask(
  kind: 'buyer' | 'support',
  task: string,
  scenario: string | null,
  custom?: CustomCase,
): Promise<void> {
  let run: Run
  if (kind === 'buyer') {
    // The buying agent only pays inside a signed budget that is still in force.
    const mandates = await queryClient.fetchQuery({ queryKey: keys.mandates, queryFn: api.mandates })
    const mandate = mandates.find((m) => !m.revoked)
    if (!mandate) throw new Error(t('start.noBudget'))
    run = await api.startRun({ task, mandate_id: mandate.id, scenario, custom })
  } else {
    run = await api.startToolkitRun({ task, scenario, custom })
  }
  queryClient.setQueryData<Run[]>(keys.runs, (prev) =>
    prev?.some((r) => r.id === run.id) ? prev : [run, ...(prev ?? [])],
  )
  navigate('history', run.id)
}

/** `startTask` for a button: whether it is still going, and a message if it fails. */
export function useStartTask(): [busy: boolean, start: typeof startTask] {
  const [busy, setBusy] = useState(false)
  return [
    busy,
    async (...args) => {
      setBusy(true)
      try {
        await startTask(...args)
      } catch (problem) {
        toast.error(problem)
      } finally {
        setBusy(false)
      }
    },
  ]
}
