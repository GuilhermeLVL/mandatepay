import type { Run } from '@/core/types'
import { useMe, useRouting } from '@/data/queries'
import { approvedBy, turnOf } from './model'

/**
 * Whose turn it is on a waiting request and, with sign-in off, in whose name you may answer:
 * nobody is identified then, so you say who you are answering as.
 */
export function useTurn(run: Run) {
  const routing = useRouting().data
  const me = useMe().data
  const turn = turnOf(run)
  const members = routing?.groups.find((g) => g.name === turn)?.members
  const demo = Boolean(me && !me.sign_in_required)
  const said = approvedBy(run)
  return {
    turn,
    approvers: turn && demo ? members?.filter((m) => !said.includes(m)) : undefined,
    // The groups the step can be handed to: every one but the one it is with.
    others: (routing?.groups ?? []).map((g) => g.name).filter((name) => name !== turn),
  }
}

/**
 * Whether a waiting request is yours to answer. With sign-in off, anyone here may answer
 * anything. With it on, a step that belongs to a group you are not in is somebody else's.
 */
export function useMine(): (run: Run) => boolean {
  const routing = useRouting().data
  const me = useMe().data
  return (run) => {
    if (!me?.sign_in_required) return true
    // Each person answers a request once: after your yes it waits for somebody else.
    if (me.approver && approvedBy(run).includes(me.approver)) return false
    const group = turnOf(run)
    if (!group) return true
    return Boolean(me.approver && routing?.groups.find((g) => g.name === group)?.members.includes(me.approver))
  }
}
