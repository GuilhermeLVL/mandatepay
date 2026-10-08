import { toast as sonner } from 'sonner'
import { t, tr } from '@/i18n'

const said = (error: unknown) => tr(error instanceof Error ? error.message : String(error))

export const toast = {
  /** Something was done. */
  done: (message: string, description?: string) => sonner.success(message, { description }),
  /** Something went wrong: a sentence from this console, or whatever the server said. */
  error: (error: unknown) => sonner.error(typeof error === 'string' ? error : said(error)),
  /** Something was removed and can still be put back for a few seconds. */
  undo: (message: string, onUndo: () => void) =>
    sonner(message, { duration: 6000, action: { label: t('common.undo'), onClick: onUndo } }),
  dismiss: () => sonner.dismiss(),
}
