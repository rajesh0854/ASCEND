import { AlertTriangle, ArrowRight, Check, CheckCircle2, Undo2 } from 'lucide-react'
import { memo, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { PAGE_PX, ResumeDocument } from './ResumeDocument'
import type { Bullet, Design, ResumeData } from './types'

/** Live, scaled preview of the whole document with page-break markers. Reports the page count. */
export function ResumePreview({ data, design, onPages, className }: { data: ResumeData; design: Design; onPages?: (n: number) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const doc = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(600)
  const [h, setH] = useState(1123)
  const page = PAGE_PX[design.page] ?? PAGE_PX.a4
  const pages = Math.max(1, Math.ceil((h - 2) / page.h))
  useLayoutEffect(() => {
    const ro = new ResizeObserver(() => {
      if (box.current) setW(box.current.clientWidth)
      if (doc.current) setH(doc.current.scrollHeight)
    })
    if (box.current) ro.observe(box.current)
    if (doc.current) ro.observe(doc.current)
    return () => ro.disconnect()
  }, [])
  useLayoutEffect(() => { onPages?.(pages) }, [pages, onPages])
  const scale = Math.min(1.2, w / page.w)
  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between text-xs text-fg-subtle">
        <span>{design.page === 'a4' ? 'A4' : 'US Letter'} preview</span>
        <span className={cn('flex items-center gap-1', pages > 1 && 'text-warning')}>
          {pages > 1 ? <AlertTriangle className="size-3.5" /> : <CheckCircle2 className="size-3.5 text-success" />}{pages} page{pages === 1 ? '' : 's'}
        </span>
      </div>
      <div ref={box} className="overflow-hidden rounded-lg bg-white shadow-pop ring-1 ring-black/10" style={{ height: Math.max(h, page.h * pages) * scale }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: page.w, position: 'relative' }}>
          <ResumeDocument ref={doc} data={data} design={design} />
          {Array.from({ length: pages - 1 }).map((_, i) => (
            <div key={i} className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-rose-400/80" style={{ top: page.h * (i + 1) }}>
              <span className="absolute right-2 top-1 rounded bg-rose-500 px-1.5 py-0.5 text-[11px] font-medium text-white">Page {i + 2}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** First page of a resume as a small static thumbnail. */
export const ResumeThumb = memo(function ResumeThumb({ data, design, width = 240, className }: { data: ResumeData; design: Design; width?: number; className?: string }) {
  const page = PAGE_PX[design.page] ?? PAGE_PX.a4
  const scale = width / page.w
  return (
    <div className={cn('pointer-events-none select-none overflow-hidden bg-white', className)} style={{ width, height: page.h * scale }} aria-hidden>
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: page.w, height: page.h, overflow: 'hidden' }}>
        <ResumeDocument data={data} design={design} />
      </div>
    </div>
  )
})

/** Thumbnail that fills its container's width. */
export function FitThumb({ data, design, className }: { data: ResumeData; design: Design; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return <div ref={ref} className={cn('w-full', className)}>{w > 0 && <ResumeThumb data={data} design={design} width={w} />}</div>
}

// ---------------------------------------------------------------- AI change review

type Change =
  | { kind: 'summary'; key: string; where: string; before: string; after: string }
  | { kind: 'bullet'; key: string; where: string; before: string; after: string; list: 'experience' | 'projects'; owner: string; id: string }

export function listChanges(d: ResumeData): Change[] {
  const out: Change[] = []
  if (d.summary_ai && d.summary_original != null && d.summary_original !== d.summary) out.push({ kind: 'summary', key: 'summary', where: 'Summary', before: d.summary_original, after: d.summary })
  for (const list of ['experience', 'projects'] as const) {
    for (const o of d[list]) {
      const where = list === 'experience' ? [(o as ResumeData['experience'][number]).role, (o as ResumeData['experience'][number]).company].filter(Boolean).join(', ') : (o as ResumeData['projects'][number]).name
      for (const b of o.bullets) if (b.ai && b.original && b.original !== b.text) out.push({ kind: 'bullet', key: b.id, where, before: b.original, after: b.text, list, owner: o.id, id: b.id })
    }
  }
  return out
}

export function resolveChange(d: ResumeData, c: Change, accept: boolean): ResumeData {
  if (c.kind === 'summary') {
    const n = { ...d, summary: accept ? d.summary : d.summary_original ?? d.summary }
    delete n.summary_ai; delete n.summary_original
    return n
  }
  const fix = (b: Bullet): Bullet => (b.id === c.id ? { id: b.id, text: accept ? b.text : b.original ?? b.text, locked: b.locked } : b)
  return { ...d, [c.list]: (d[c.list] as { id: string; bullets: Bullet[] }[]).map((o) => (o.id === c.owner ? { ...o, bullets: o.bullets.map(fix) } : o)) }
}

/** Before/after cards for every AI edit, each with Accept / Reject. */
export function ReviewChanges({ data, onChange }: { data: ResumeData; onChange: (d: ResumeData) => void }) {
  const changes = listChanges(data)
  if (!changes.length) {
    return <div className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/[0.06] px-4 py-3 text-[13px] text-success"><CheckCircle2 className="size-4" />All changes reviewed.</div>
  }
  return (
    <div className="space-y-2.5">
      {changes.map((c) => (
        <div key={c.key} className="rounded-xl border border-line bg-surface p-3.5 shadow-card">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="truncate text-[11.5px] font-medium uppercase tracking-wide text-fg-subtle">{c.where}</span>
            <span className="flex shrink-0 gap-1">
              <Button size="xs" variant="subtle" onClick={() => onChange(resolveChange(data, c, true))}><Check />Accept</Button>
              <Button size="xs" variant="ghost" onClick={() => onChange(resolveChange(data, c, false))}><Undo2 />Reject</Button>
            </span>
          </div>
          <p className="text-[12.5px] leading-relaxed text-fg-subtle line-through decoration-fg-subtle/40">{c.before}</p>
          <p className="mt-1.5 flex gap-1.5 text-[13px] leading-relaxed"><ArrowRight className="mt-[3px] size-3.5 shrink-0 text-brand" /><span>{c.after}</span></p>
        </div>
      ))}
    </div>
  )
}
