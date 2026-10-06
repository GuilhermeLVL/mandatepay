import { FileCheck2 } from 'lucide-react'
import { useState } from 'react'
import { api } from './api'
import { Button } from './ui'

/** Downloads the signed record of a run: who decided what, on which facts, and the log behind it. */
export function ProofButton({ runId, onError }: { runId: string; onError: (message: string) => void }) {
  const [busy, setBusy] = useState(false)

  async function download() {
    setBusy(true)
    try {
      const packet = await api.evidence(runId)
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(packet, null, 2)], { type: 'application/json' }),
      )
      const link = document.createElement('a')
      link.href = url
      link.download = `mandatepay-proof-${runId}.json`
      link.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      onError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button
      className="py-1.5"
      disabled={busy}
      onClick={download}
      title="A signed file with who decided what, on which facts. Keep it for a dispute or an audit."
    >
      <FileCheck2 className="size-4" aria-hidden /> {busy ? 'Preparing' : 'Download proof'}
    </Button>
  )
}
