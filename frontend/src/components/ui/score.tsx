import { cn, scoreTone } from '@/lib/utils'

const toneColor = { success: 'var(--success)', warning: 'var(--warning)', danger: 'var(--danger)', muted: 'var(--fg-subtle)' }

export function ScoreRing({ value, size = 88, stroke = 8, label, className, gradient, children }: {
  value: number | null | undefined; size?: number; stroke?: number; label?: string; className?: string; gradient?: boolean; children?: React.ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = value == null ? 0 : Math.max(0, Math.min(100, value))
  const color = toneColor[scoreTone(value)]
  const gid = `g${size}${stroke}`
  return (
    <div className={cn('relative inline-grid place-items-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        {gradient && (
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--brand)" />
              <stop offset="100%" stopColor="var(--brand-2)" />
            </linearGradient>
          </defs>
        )}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={gradient ? `url(#${gid})` : color} strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        {children ?? (
          <div>
            <div className="font-semibold tabular-nums tracking-tight" style={{ fontSize: size * 0.26 }}>{value == null ? '—' : Math.round(v)}</div>
            {label && <div className="text-[10px] uppercase tracking-wider text-fg-subtle">{label}</div>}
          </div>
        )}
      </div>
    </div>
  )
}

export function ScorePill({ score, className }: { score: number | null | undefined; className?: string }) {
  const t = scoreTone(score)
  const cls = { success: 'text-success bg-success/10 border-success/25', warning: 'text-warning bg-warning/10 border-warning/25', danger: 'text-danger bg-danger/10 border-danger/25', muted: 'text-fg-subtle bg-surface-3 border-line' }[t]
  return <span className={cn('inline-flex min-w-10 justify-center rounded-lg border px-1.5 py-0.5 text-xs font-semibold tabular-nums', cls, className)}>{score == null ? '—' : Math.round(score)}</span>
}

export function DimBar({ name, score, max = 5 }: { name: string; score: number; max?: number }) {
  const pctv = (score / max) * 100
  const tone = score >= 4 ? 'bg-success' : score >= 3 ? 'bg-warning' : 'bg-danger'
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[13px]">
        <span className="text-fg-muted">{name}</span>
        <span className="font-medium tabular-nums">{score.toFixed(score % 1 ? 1 : 0)}<span className="text-fg-subtle">/{max}</span></span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
        <div className={cn('h-full rounded-full transition-[width] duration-700', tone)} style={{ width: `${pctv}%` }} />
      </div>
    </div>
  )
}
