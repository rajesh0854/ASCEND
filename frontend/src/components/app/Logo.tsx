import { useId } from 'react'
import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  // Unique id per instance: a gradient defined inside a hidden copy (e.g. the collapsed sidebar) would not paint.
  const id = `lg-${useId().replace(/:/g, '')}`
  return (
    <svg viewBox="0 0 64 64" className={cn('size-8', className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" className="fill-surface-3" />
      <path d="M18 46 L32 16 L46 46" fill="none" stroke={`url(#${id})`} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 36 H40" stroke={`url(#${id})`} strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <div className="leading-none">
        <div className="text-[15px] font-semibold tracking-tight">Ascend</div>
        <div className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-fg-subtle">Interview studio</div>
      </div>
    </div>
  )
}
