import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const tones = {
  neutral: 'bg-surface-3 text-fg-muted border-line',
  brand: 'bg-brand/10 text-brand border-brand/20 dark:text-violet-300',
  success: 'bg-success/10 text-success border-success/25',
  warning: 'bg-warning/10 text-warning border-warning/25',
  danger: 'bg-danger/10 text-danger border-danger/25',
  info: 'bg-cyan-500/10 text-cyan-600 border-cyan-500/25 dark:text-cyan-300',
  muted: 'bg-transparent text-fg-subtle border-line',
}
export type Tone = keyof typeof tones

export function Badge({ tone = 'neutral', className, ...p }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap [&_svg]:size-3', tones[tone], className)}
      {...p}
    />
  )
}
