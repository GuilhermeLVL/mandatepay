import { LoaderCircle } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from './cx'
import { Tooltip } from './Tooltip'

const VARIANT = {
  // One per screen: the thing this screen is for.
  primary: 'border-brand-deep bg-brand-deep text-white hover:bg-ink',
  secondary: 'border-line bg-sheet text-ink hover:border-muted',
  // Something that cannot be taken back.
  danger: 'border-stop/40 bg-sheet text-stop hover:bg-stop-soft',
  ghost: 'border-transparent text-ink hover:bg-line/50',
}

const SIZE = {
  sm: 'gap-1.5 rounded-sm px-3 py-1.5 text-sm',
  md: 'gap-2 rounded-md px-4 py-2 text-sm',
  lg: 'gap-2 rounded-md px-6 py-3 text-base',
}

export type ButtonVariant = keyof typeof VARIANT

type Props = ComponentProps<'button'> & {
  variant?: ButtonVariant
  size?: keyof typeof SIZE
  /** The work this button started is still going: it shows it and takes no second press. */
  loading?: boolean
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: Props) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        'target pressable relative inline-flex items-center justify-center border text-center font-bold text-balance disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT[variant],
        SIZE[size],
        className,
      )}
    >
      {/* The label keeps its place, so the button does not change width while it works. */}
      <span className={cx('inline-flex items-center gap-2', loading && 'opacity-0')}>{children}</span>
      {loading && (
        <span className="absolute inset-0 grid place-items-center" aria-hidden>
          <LoaderCircle className="spinner size-4" />
        </span>
      )}
    </button>
  )
}

/** A button that is only an icon. Its name is said to a screen reader and shown on hover. */
export function IconButton({
  label,
  children,
  className,
  variant = 'ghost',
  ...props
}: Omit<ComponentProps<'button'>, 'aria-label'> & {
  label: string
  variant?: ButtonVariant
  children: ReactNode
}) {
  return (
    <Tooltip text={label}>
      <button
        type="button"
        {...props}
        aria-label={label}
        className={cx(
          'target pressable inline-grid size-9 shrink-0 place-items-center rounded-sm border disabled:cursor-not-allowed disabled:opacity-50',
          VARIANT[variant],
          className,
        )}
      >
        {children}
      </button>
    </Tooltip>
  )
}

/** A link in running text or under a card. One colour, underlined on hover. */
export function TextLink({ className, ...props }: ComponentProps<'a'>) {
  return (
    <a
      {...props}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-sm font-semibold text-brand-deep underline-offset-2 hover:underline',
        className,
      )}
    />
  )
}
