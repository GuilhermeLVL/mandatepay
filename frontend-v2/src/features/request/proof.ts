import { useState } from 'react'
import { api } from '@/core/api'
import { toast } from '@/ui'

/**
 * Saves the signed record of a request: who decided what, on which facts, and the log behind
 * it. Something to keep for a dispute or an audit.
 */
export function useProof(runId: string): [busy: boolean, download: () => void] {
  const [busy, setBusy] = useState(false)

  async function download() {
    setBusy(true)
    try {
      const packet = await api.evidence(runId)
      const url = URL.createObjectURL(new Blob([JSON.stringify(packet, null, 2)], { type: 'application/json' }))
      const link = Object.assign(document.createElement('a'), {
        href: url,
        download: `mandatepay-proof-${runId}.json`,
      })
      link.click()
      URL.revokeObjectURL(url)
    } catch (problem) {
      toast.error(problem)
    } finally {
      setBusy(false)
    }
  }

  return [busy, download]
}
