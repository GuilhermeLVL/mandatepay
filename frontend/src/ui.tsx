import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Tone } from './lib'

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
  primary: 'bg-mint text-white hover:bg-ink',
  danger: 'border border-stop text-stop hover:bg-stop-soft',
  quiet: 'border border-line text-ink hover:bg-paper',
}

export function Button({
  variant = 'quiet',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold pressable disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON[variant]} ${className}`}
    />
  )
}

export function Sheet({ className = '', children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-lg border border-line bg-sheet ${className}`}>{children}</section>
}

export function short(hash: string | null, size = 10): string {
  return hash ? `${hash.slice(0, size)}…` : 'none'
}
