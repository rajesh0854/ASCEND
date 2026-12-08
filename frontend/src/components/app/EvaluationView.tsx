import { useMutation } from '@tanstack/react-query'
import { AlertTriangle, BarChart3, CheckCircle2, ChevronDown, FileText, Lightbulb, Mic, Sparkles, Star, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { DimBar, ScoreRing } from '@/components/ui/score'
import { api } from '@/lib/api'
import type { Attempt, Rubric } from '@/lib/types'
import { cn, formatDuration } from '@/lib/utils'
import { Markdown } from './Markdown'

export function DeliveryStats({ attempt }: { attempt: Attempt }) {
  const d = attempt.delivery
  if (!d) return null
  const items: { label: string; value: string; tone?: string; hint?: string }[] = [{ label: 'Words', value: String(d.word_count) }]
  if (d.spoken) {
    items.push({ label: 'Pace', value: `${d.wpm} wpm`, tone: d.pace === 'good' ? 'text-success' : 'text-warning', hint: d.pace === 'good' ? 'Comfortable pace' : d.pace === 'fast' ? 'A bit fast — slow down' : 'A bit slow — tighten up' })
    items.push({ label: 'Duration', value: formatDuration(d.duration_s) })
    items.push({ label: 'Longest pause', value: `${d.longest_pause_s ?? 0}s` })
  }
  items.push({ label: 'Fillers', value: `${d.filler_count}`, tone: d.fillers_per_100 > 4 ? 'text-warning' : 'text-success', hint: d.top_fillers.map((f) => `“${f.word}” ×${f.count}`).join(', ') || 'Clean delivery' })
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {items.map((i) => (
        <div key={i.label} className="rounded-xl border border-line bg-surface-2/60 px-3 py-2.5" title={i.hint}>
          <div className="text-[11px] text-fg-subtle">{i.label}</div>
          <div className={cn('text-sm font-semibold tabular-nums', i.tone)}>{i.value}</div>
        </div>
      ))}
    </div>
  )
}

export function ModelAnswer({ questionId, initial, rubric: initialRubric }: { questionId: number | null; initial?: string | null; rubric?: Rubric | null }) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<{ md: string; rubric: Rubric | null } | null>(initial ? { md: initial, rubric: initialRubric ?? null } : null)
  const load = useMutation({
    mutationFn: () => api.post<{ model_answer_md: string; rubric: Rubric }>(`/api/questions/${questionId}/answer-key`),
    onSuccess: (r) => setData({ md: r.model_answer_md, rubric: r.rubric }),
  })
  if (!questionId && !initial) return null
  return (
    <Card className="overflow-hidden">
      <button
        className="flex w-full items-center justify-between gap-3 p-4 text-left"
        onClick={() => { setOpen((o) => !o); if (!data && questionId && !load.isPending) load.mutate() }}
      >
        <span className="flex items-center gap-2.5 text-sm font-semibold"><Star className="size-4 text-amber-500" />Model answer & key points</span>
        <ChevronDown className={cn('size-4 text-fg-subtle transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-line p-5">
          {load.isPending && <div className="text-sm text-fg-muted">Writing a model answer…</div>}
          {load.error && <div className="text-sm text-danger">{(load.error as Error).message}</div>}
          {data && (
            <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
              <Markdown>{data.md}</Markdown>
              {data.rubric && (
                <div className="space-y-4">
                  <div>
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Key points</div>
                    <ul className="space-y-1.5 text-[13px]">
                      {data.rubric.key_points.map((k) => (
                        <li key={k.point} className="flex gap-2"><span className={cn('mt-1.5 size-1.5 shrink-0 rounded-full', k.importance === 'core' ? 'bg-brand' : 'bg-fg-subtle')} />{k.point}</li>
                      ))}
                    </ul>
                  </div>
                  {data.rubric.common_mistakes?.length > 0 && (
                    <div>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Common mistakes</div>
                      <ul className="space-y-1.5 text-[13px] text-fg-muted">
                        {data.rubric.common_mistakes.map((m) => <li key={m} className="flex gap-2"><AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />{m}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

function Collapsible({ icon, title, children, defaultOpen = false, className }: { icon: React.ReactNode; title: string; children: React.ReactNode; defaultOpen?: boolean; className?: string }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Card className={cn('overflow-hidden', className)}>
      <button className="flex w-full items-center justify-between gap-3 p-4 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="flex items-center gap-2.5 text-sm font-semibold [&_svg]:size-4">{icon}{title}</span>
        <ChevronDown className={cn('size-4 text-fg-subtle transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="border-t border-line p-5">{children}</div>}
    </Card>
  )
}

function FeedbackList({ icon, title, items, empty, tone }: { icon: React.ReactNode; title: string; items: string[]; empty: string; tone: string }) {
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold [&_svg]:size-4">{icon}{title}</div>
      {items.length ? (
        <ul className="space-y-2.5 text-[13.5px] leading-relaxed">
          {items.map((p) => <li key={p} className="flex gap-2.5"><span className={cn('mt-[7px] size-1.5 shrink-0 rounded-full', tone)} />{p}</li>)}
        </ul>
      ) : <p className="text-[13px] text-fg-subtle">{empty}</p>}
    </Card>
  )
}

export function EvaluationView({ attempt, showQuestion = false, showModelAnswer = true }: { attempt: Attempt; showQuestion?: boolean; showModelAnswer?: boolean }) {
  const ev = attempt.evaluation
  if (!ev) return null
  const spoken = !!attempt.delivery?.spoken
  const good = [...ev.strengths, ...ev.covered_points.filter((c) => !ev.strengths.some((s) => s.toLowerCase().includes(c.toLowerCase().slice(0, 24))))].slice(0, 6)
  return (
    <div className="space-y-4">
      {showQuestion && <p className="text-[15px] font-medium leading-relaxed">{attempt.question_text}</p>}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <ScoreRing value={attempt.score} size={104} stroke={9} label="score" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {attempt.kind === 'followup' && <Badge tone="info">Follow-up</Badge>}
              {attempt.skipped && <Badge tone="muted">Skipped</Badge>}
              {attempt.audio_id && <Badge tone="neutral"><Mic />Spoken</Badge>}
            </div>
            <p className="mt-2 text-[15px] leading-relaxed">{ev.summary}</p>
            {attempt.audio_id && <audio controls preload="none" src={`/api/audio/${attempt.audio_id}`} className="mt-3 h-9 w-full max-w-md" />}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <FeedbackList icon={<CheckCircle2 className="text-success" />} title="What was good" items={good} empty="Nothing stood out yet. Use the stronger version below as a guide." tone="bg-success" />
        <FeedbackList icon={<Lightbulb className="text-amber-500" />} title="What to improve" items={ev.improvements} empty="No major issues." tone="bg-warning" />
        <FeedbackList icon={<XCircle className="text-danger" />} title="What you missed" items={ev.missed_points} empty="Nothing important missed." tone="bg-danger" />
      </div>

      {spoken && <DeliveryStats attempt={attempt} />}

      {ev.improved_answer_md && (
        <Collapsible icon={<Sparkles className="text-brand dark:text-violet-300" />} title="A stronger version of your answer" className="border-brand/25">
          <Markdown>{ev.improved_answer_md}</Markdown>
        </Collapsible>
      )}
      {showModelAnswer && <ModelAnswer questionId={attempt.question_id} />}
      {ev.dimensions.length > 0 && (
        <Collapsible icon={<BarChart3 className="text-fg-muted" />} title="Score breakdown">
          <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {ev.dimensions.map((d) => (
              <div key={d.name}>
                <DimBar name={d.name} score={d.score} />
                <p className="mt-1.5 text-xs text-fg-muted">{d.comment}</p>
                {d.evidence && <p className="mt-1 border-l-2 border-line-strong pl-2 text-xs italic text-fg-subtle">“{d.evidence}”</p>}
              </div>
            ))}
          </div>
        </Collapsible>
      )}
      {attempt.answer_text && (
        <Collapsible icon={<FileText className="text-fg-muted" />} title="Your answer">
          <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-fg-muted">{attempt.answer_text}</p>
        </Collapsible>
      )}
    </div>
  )
}
