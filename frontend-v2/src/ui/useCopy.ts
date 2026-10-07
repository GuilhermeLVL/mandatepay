import { useEffect, useRef, useState } from 'react'
import { t } from '@/i18n'
import { toast } from './toast'

/** Copies text and says so for a moment. `copied` goes back to false on its own. */
export function useCopy(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  function copy(text: string) {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(true)
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setCopied(false), 1600)
      },
      // No permission, or not a secure page: the text can still be selected by hand.
      () => toast.error(t('common.copyFailed')),
    )
  }
  return [copied, copy]
}
