import { useEffect, useState } from 'react'
import { api } from './api'
import type { RoutingStage } from './types'

/**
 * Whose turn it is on a route, and, with sign-in off, in whose name you may answer.
 * `approved` are the people who already said yes.
 */
export function useTurn(route: RoutingStage[], approved: string[]) {
  const turn = route.flatMap((s) => Array<string>(s.approvals).fill(s.group))[approved.length]
  const [members, setMembers] = useState<string[] | undefined>()
  const [demo, setDemo] = useState(false)

  useEffect(() => {
    if (!turn) return
    let current = true
    Promise.all([api.routing(), api.me()]).then(
      ([doc, me]) => {
        if (!current) return
        setMembers(doc.groups.find((g) => g.name === turn)?.members ?? [])
        setDemo(!me.sign_in_required)
      },
      () => {},
    )
    return () => {
      current = false
    }
  }, [turn])

  // With sign-in off nobody is identified, so you say in whose name you answer.
  const approvers = turn && demo ? members?.filter((m) => !approved.includes(m)) : undefined
  return { turn, approvers }
}
