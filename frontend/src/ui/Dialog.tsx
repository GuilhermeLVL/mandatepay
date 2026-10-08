import { AlertDialog } from '@base-ui/react/alert-dialog'
import { Dialog as Base } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { t } from '@/i18n'
import { Button } from './Button'
import { cx } from './cx'
import { Field, Input } from './Field'

const VEIL = 'veil fixed inset-0 z-40 bg-ink/45'
// In the middle of a wide screen; a sheet from the bottom edge of a narrow one.
const POPUP =
  'dialog scroll-thin fixed z-50 flex max-h-[90dvh] flex-col overflow-y-auto overscroll-contain bg-sheet shadow-overlay outline-none max-sm:inset-x-0 max-sm:bottom-0 max-sm:rounded-t-lg max-sm:pb-[env(safe-area-inset-bottom)] sm:top-1/2 sm:left-1/2 sm:w-[calc(100vw-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg'

const WIDTH = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl' }

/**
 * Something one step off the page: a form, the full record of a request. Focus goes in when it
 * opens and back to where it was when it closes; Escape, the veil and the cross all close it.
 */
export function Dialog({
  open,
  onClose,
  title,
  lead,
  size = 'md',
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  lead?: ReactNode
  size?: keyof typeof WIDTH
  children: ReactNode
  /** The actions, kept in view under whatever scrolls. */
  footer?: ReactNode
}) {
  return (
    <Base.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Base.Portal>
        <Base.Backdrop className={VEIL} />
        <Base.Popup className={cx(POPUP, WIDTH[size])}>
          <header className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-sheet px-5 pt-5 pb-3 sm:px-6">
            <div className="min-w-0">
              <Base.Title className="text-lg font-bold">{title}</Base.Title>
              {lead && <Base.Description className="mt-1 text-sm text-muted">{lead}</Base.Description>}
            </div>
            <Base.Close
              aria-label={t('common.close')}
              className="target pressable -mt-1 -mr-2 inline-grid size-9 shrink-0 place-items-center rounded-sm text-muted hover:bg-line/50 hover:text-ink"
            >
              <X className="size-5" aria-hidden />
            </Base.Close>
          </header>
          <div className="px-5 pb-5 sm:px-6">{children}</div>
          {footer && (
            <footer className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t border-line bg-sheet px-5 py-3 sm:px-6">
              {footer}
            </footer>
          )}
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  )
}

/**
 * Asks before something that cannot be taken back. It cannot be dismissed by a stray click
 * outside it, and focus starts on the way out, not on the button that commits.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  children,
  confirmLabel,
  danger = true,
  typed,
  loading,
}: {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: ReactNode
  /** What will happen, in a sentence. */
  children: ReactNode
  confirmLabel: string
  danger?: boolean
  /** A word the person has to type first, for the few things that erase work. */
  typed?: string
  loading?: boolean
}) {
  const [text, setText] = useState('')
  const ready = !typed || text.trim().toLowerCase() === typed.toLowerCase()
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (next) return
        setText('')
        onClose()
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={VEIL} />
        <AlertDialog.Popup className={cx(POPUP, WIDTH.sm, 'gap-4 p-5 sm:p-6')}>
          <AlertDialog.Title className="text-lg font-bold">{title}</AlertDialog.Title>
          <AlertDialog.Description render={<div />} className="text-sm text-muted">
            {children}
          </AlertDialog.Description>
          {typed && (
            <Field label={t('common.typeToConfirm', { word: typed })}>
              <Input value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" spellCheck={false} />
            </Field>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialog.Close render={<Button />}>{t('common.cancel')}</AlertDialog.Close>
            <Button variant={danger ? 'danger' : 'primary'} disabled={!ready} loading={loading} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
