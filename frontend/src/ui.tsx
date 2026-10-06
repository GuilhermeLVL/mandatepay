import type { ButtonHTMLAttributes, ReactNode } from 'react'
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
