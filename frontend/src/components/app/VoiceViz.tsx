import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/** Animated level bars driven by the live microphone RMS. */
export function VoiceViz({ level, active, bars = 28, className }: { level: number; active: boolean; bars?: number; className?: string }) {
  const [hist, setHist] = useState<number[]>(() => Array(bars).fill(0))
  const lvl = useRef(level)
  lvl.current = level
  useEffect(() => {
    if (!active) { setHist(Array(bars).fill(0)); return }
    const t = setInterval(() => setHist((h) => [...h.slice(1), Math.min(1, lvl.current * 9)]), 70)
    return () => clearInterval(t)
  }, [active, bars])
  return (
    <div className={cn('flex h-10 items-center gap-[3px]', className)} aria-hidden>
      {hist.map((v, i) => (
        <span key={i} className="w-[3px] rounded-full bg-brand-gradient transition-[height] duration-75" style={{ height: `${Math.max(8, v * 100)}%`, opacity: active ? 0.35 + v * 0.65 : 0.25 }} />
      ))}
    </div>
  )
}
