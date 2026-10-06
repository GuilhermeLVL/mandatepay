import { Info } from 'lucide-react'
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { money, type Tone } from './lib'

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
  primary: 'bg-brand text-white hover:bg-brand-deep',
  approve: 'bg-gold text-ink hover:bg-gold-deep',
  danger: 'border border-stop/40 text-stop hover:bg-stop-soft',
  quiet: 'border border-line text-brand-deep hover:bg-brand-soft',
}

export function Button({
  variant = 'quiet',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold pressable disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON[variant]} ${className}`}
    />
  )
}

export function Sheet({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-2xl border border-line bg-sheet ${className}`}>{children}</section>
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

/** An icon on a soft tile: the mark of a task, a rule or a setting. */
export function Glyph({
  tone = 'brand',
  children,
}: {
  tone?: keyof typeof GLYPH
  children: ReactNode
}) {
  return (
    <span className={`grid size-11 shrink-0 place-items-center rounded-2xl text-xl ${GLYPH[tone]}`}>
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
        className="drawer-veil absolute inset-0 bg-ink/45 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="drawer scroll-thin relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] bg-paper px-5 pt-3 pb-8 sm:px-7 text-left"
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
        className={`pointer-events-none absolute left-1/2 z-20 w-60 -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-left text-xs leading-relaxed font-normal tracking-normal text-white normal-case opacity-0 shadow-lg transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 ${below ? 'top-full mt-2' : 'bottom-full mb-2'}`}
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
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap justify-center gap-1 rounded-3xl bg-line/45 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className="pressable flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-muted hover:text-ink aria-selected:bg-sheet aria-selected:text-brand-deep aria-selected:shadow-[0_2px_10px_-4px_rgb(0_48_135/0.35)]"
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}
