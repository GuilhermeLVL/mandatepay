import { ChevronDown } from 'lucide-react'
import { createContext, useContext, useId, type ComponentProps, type ReactNode } from 'react'
import { cx } from './cx'

// What a field tells the control inside it: its id, and what describes it.
const FieldContext = createContext<{ id?: string; describedBy?: string; invalid?: boolean }>({})

/** A control with its name above it, a line of help under it, and what is wrong with it. */
export function Field({
  label,
  hint,
  error,
  optional,
  className,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  /** Said next to the name, so nobody has to guess which fields may stay empty. */
  optional?: string
  className?: string
  children: ReactNode
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined
  return (
    <div className={cx('flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="ml-1.5 font-normal text-muted">{optional}</span>}
      </label>
      <FieldContext value={{ id, describedBy, invalid: Boolean(error) }}>{children}</FieldContext>
      {hint && (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-semibold text-stop">
          {error}
        </p>
      )}
    </div>
  )
}

const CONTROL =
  'target rounded-sm border border-line bg-sheet px-3 py-2 text-sm text-ink placeholder:text-muted hover:border-muted disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-stop'

function wiring(props: { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: unknown }, field: ReturnType<typeof useField>) {
  return {
    id: props.id ?? field.id,
    'aria-describedby': props['aria-describedby'] ?? field.describedBy,
    'aria-invalid': (props['aria-invalid'] as boolean | undefined) ?? (field.invalid || undefined),
  }
}

const useField = () => useContext(FieldContext)

// `fit` makes a control as wide as what it holds, for one that sits in a line with others.
export function Input({ className, fit, ...props }: ComponentProps<'input'> & { fit?: boolean }) {
  const field = useField()
  return <input {...props} {...wiring(props, field)} className={cx(CONTROL, !fit && 'w-full', className)} />
}

export function Textarea({ className, rows = 3, ...props }: ComponentProps<'textarea'>) {
  const field = useField()
  return <textarea rows={rows} {...props} {...wiring(props, field)} className={cx(CONTROL, 'w-full resize-y', className)} />
}

/** The platform's own list: the right one on a phone, and it needs no help with a keyboard. */
export function Select({ className, children, fit, ...props }: ComponentProps<'select'> & { fit?: boolean }) {
  const field = useField()
  return (
    <span className={cx('relative inline-flex max-w-full', !fit && 'w-full', className)}>
      <select {...props} {...wiring(props, field)} className={cx(CONTROL, 'w-full appearance-none pr-9')}>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </span>
  )
}

/** A tick box with its sentence beside it. */
export function Checkbox({ children, className, ...props }: ComponentProps<'input'>) {
  return (
    <label className={cx('target inline-flex items-start gap-2.5 text-sm', className)}>
      <input type="checkbox" {...props} className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </label>
  )
}
