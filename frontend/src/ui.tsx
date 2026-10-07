import { Info, ShieldCheck } from 'lucide-react'
import {
  useEffect,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ComponentProps,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'
import { money, type Tone } from './lib'
import { control, controlLook } from './styles'

const PILL: Record<Tone, string> = {
  neutral: 'bg-line/60 text-ink',
  ok: 'bg-mint-soft text-mint',
  hold: 'bg-hold-soft text-hold',
  stop: 'bg-stop-soft text-stop',
}

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${PILL[tone]}`}
    >
      {children}
    </span>
  )
}

const BUTTON = {
  primary: 'border border-brand-deep bg-brand-deep text-white hover:bg-ink',
  // The one gold button: the way into the console from the start page.
  gold: 'border border-gold bg-gold text-ink hover:bg-gold-deep',
  danger: 'border border-stop/40 bg-sheet text-stop hover:bg-stop-soft',
  quiet: 'border border-line bg-sheet text-ink hover:border-muted',
  // A second way in that should be seen, without competing with the primary one.
  soft: 'border border-brand/25 bg-brand-soft text-brand-deep hover:border-brand/60',
}

const BUTTON_SIZE = { md: 'px-4 py-2 text-sm', lg: 'px-6 py-3.5 text-base' }

export function Button({
  variant = 'quiet',
  size = 'md',
  className = '',
  ...props
}: ComponentProps<'button'> & {
  variant?: keyof typeof BUTTON
  size?: keyof typeof BUTTON_SIZE
}) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold pressable disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_SIZE[size]} ${BUTTON[variant]} ${className}`}
    />
  )
}

const LINK = 'font-semibold text-brand-deep underline-offset-2 hover:underline'

/** A link in running text or under a card. One colour, underlined on hover. */
export function TextLink({
  className = '',
  ...props
}: (ButtonHTMLAttributes<HTMLButtonElement> | AnchorHTMLAttributes<HTMLAnchorElement>) & {
  href?: string
}) {
  const look = `inline-flex items-center gap-1.5 ${LINK} ${className}`
  return 'href' in props && props.href ? (
    <a {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)} className={look} />
  ) : (
    <button type="button" {...(props as ButtonHTMLAttributes<HTMLButtonElement>)} className={look} />
  )
}

/** The mark, drawn once. */
export function Brand({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-lg bg-linear-to-br from-brand to-brand-deep text-white ${size === 'sm' ? 'size-6' : 'size-8'}`}
    >
      <ShieldCheck className={size === 'sm' ? 'size-3.5' : 'size-4.5'} aria-hidden />
    </span>
  )
}

/** The title of the page, a line about it, and what can be done from here. */
export function PageHeader({
  title,
  lead,
  children,
}: {
  title: ReactNode
  lead?: ReactNode
  // Counters or the page's actions, on the right.
  children?: ReactNode
}) {
  return (
    <header className="flex shrink-0 flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="title text-title">{title}</h1>
        {lead && <p className="mt-1 max-w-prose text-muted">{lead}</p>}
      </div>
      {children}
    </header>
  )
}

/** The views of a page (line) or a filter over a list (pill). */
export function Tabs<T extends string>({
  label,
  value,
  options,
  onChange,
  look = 'line',
}: {
  label: string
  value: T
  options: { id: T; label: string; count?: number; alert?: boolean }[]
  onChange: (next: T) => void
  look?: 'line' | 'pill'
}) {
  const tab =
    look === 'line'
      ? 'tab-line -mb-px border-b-2 border-transparent px-3 py-2.5 text-sm aria-selected:border-brand aria-selected:text-brand-deep'
      : 'rounded-full px-3 py-1 text-xs aria-selected:bg-brand-soft aria-selected:text-brand-deep'
  return (
    <div
      role="tablist"
      aria-label={label}
      className={`flex max-w-full shrink-0 flex-wrap gap-1 ${look === 'line' ? 'border-b border-line' : ''}`}
    >
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={`flex max-w-full items-center gap-2 font-semibold text-muted hover:text-ink ${tab}`}
        >
          {/* A long name (an agent's) is cut here; the page it filters shows it in full. */}
          <span className="max-w-56 truncate">{o.label}</span>
          {o.count != null && (
            <span
              translate="no"
              className={`rounded-full px-1.5 text-xs ${o.alert ? 'bg-gold text-ink' : 'bg-line/70 text-muted'}`}
            >
              {o.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

// `fit` makes a control as wide as what it holds, for one that sits in a line with others.
export function Input({
  className = '',
  fit = false,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { fit?: boolean }) {
  return <input {...props} className={`${fit ? controlLook : control} ${className}`} />
}

export function Select({
  className = '',
  fit = false,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { fit?: boolean }) {
  return <select {...props} className={`${fit ? controlLook : control} ${className}`} />
}

export function Sheet({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-2xl bg-sheet shadow-card ${className}`}>{children}</section>
}

export function short(hash: string | null, size = 10): string {
  return hash ? `${hash.slice(0, size)}…` : 'none'
}

/** Budget bar. The fill is a transform so it animates without touching layout. */
export function Meter({
  label,
  value,
  max,
  currency,
}: {
  label: string
  value: number
  max: number
  currency: string
}) {
  const ratio = max > 0 ? Math.min(value / max, 1) : 0
  const color = ratio >= 1 ? 'bg-stop' : ratio >= 0.8 ? 'bg-gold-deep' : 'bg-brand'
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span className="font-semibold">
          {money(value, currency)}{' '}
          <span className="font-normal text-muted">of {money(max, currency)}</span>
        </span>
      </div>
      <div
        className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        <div className={`meter-fill h-full ${color}`} style={{ transform: `scaleX(${ratio})` }} />
      </div>
    </div>
  )
}

const GLYPH = {
  brand: 'bg-brand-soft text-brand-deep',
  gold: 'bg-hold-soft text-hold',
  stop: 'bg-stop-soft text-stop',
  mint: 'bg-mint-soft text-mint',
}

/** An icon on a soft disc: how a request stands, or the mark of an example. */
export function Glyph({
  tone = 'brand',
  children,
}: {
  tone?: keyof typeof GLYPH
  children: ReactNode
}) {
  return (
    <span className={`grid size-10 shrink-0 place-items-center rounded-full text-lg ${GLYPH[tone]}`}>
      {children}
    </span>
  )
}

/** A sheet from the bottom for what is one step off the main path. Escape or the veil closes it. */
export function Drawer({
  label,
  onClose,
  children,
}: {
  label: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center">
      <div
        className="drawer-veil absolute inset-0 bg-ink/45 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="drawer scroll-thin relative max-h-[90dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-t-2xl bg-paper px-5 pt-3 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] sm:px-7 text-left"
      >
        <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-line" />
        {children}
      </aside>
    </div>
  )
}

/** A short explanation behind an information mark: shown on hover, focus or tap. */
export function Hint({ children, below = false }: { children: ReactNode; below?: boolean }) {
  return (
    <span className="group relative inline-flex align-middle">
      <button
        type="button"
        aria-label="What is this?"
        className="grid size-5 place-items-center rounded-full text-muted hover:text-brand focus-visible:text-brand"
      >
        <Info className="size-4" aria-hidden />
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 z-20 w-60 -translate-x-1/2 rounded-lg bg-ink px-3 py-2 text-left text-xs leading-relaxed font-normal tracking-normal text-white normal-case opacity-0 shadow-overlay transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 ${below ? 'top-full mt-2' : 'bottom-full mb-2'}`}
      >
        {children}
      </span>
    </span>
  )
}

/** Two or three choices side by side, one of them on. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { id: T; label: string; icon?: ReactNode }[]
  onChange: (next: T) => void
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap justify-center gap-1 rounded-full bg-line/45 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className="pressable flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-muted hover:text-ink aria-selected:bg-sheet aria-selected:text-brand-deep aria-selected:shadow-lift"
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}
