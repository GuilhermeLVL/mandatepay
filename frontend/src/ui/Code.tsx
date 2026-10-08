import { Check, Copy } from 'lucide-react'
import { t } from '@/i18n'
import { cx } from './cx'
import { useCopy } from './useCopy'

export function CopyButton({ text, label, className }: { text: string; label?: string; className?: string }) {
  const [copied, copy] = useCopy()
  return (
    <button
      type="button"
      onClick={() => copy(text)}
      className={cx(
        'target pressable inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs font-semibold',
        className,
      )}
    >
      {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {/* The words change in place and are said aloud, so the copy is confirmed without looking. */}
      <span aria-live="polite">{copied ? t('common.copied') : (label ?? t('common.copy'))}</span>
    </button>
  )
}

/** Something to type or paste as it is: a command, a request, lines of a file. */
export function CodeBlock({ code, label, className }: { code: string; label?: string; className?: string }) {
  return (
    <div className={cx('overflow-hidden rounded-md bg-ink text-white', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-white/10 py-1 pr-1.5 pl-4">
        <span className="truncate text-xs font-semibold text-white/60">{label}</span>
        <CopyButton text={code} className="text-white/80 hover:bg-white/10 hover:text-white" />
      </div>
      <pre className="scroll-thin overflow-x-auto px-4 py-3 font-mono text-xs leading-relaxed" tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  )
}

/** An id, a key or a hash inside a sentence: shown as written, never translated or wrapped mid-word. */
export function Mono({ children, className }: { children: string; className?: string }) {
  return (
    <code translate="no" className={cx('rounded-sm bg-line/50 px-1 py-0.5 font-mono text-xs break-all', className)}>
      {children}
    </code>
  )
}
