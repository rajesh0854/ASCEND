import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Clock, Database, MessageSquareReply, Play, Shuffle, Sparkles, Trash2, Video, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/app/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/misc'
import { ScorePill } from '@/components/ui/score'
import { api } from '@/lib/api'
import { HIRE } from '@/lib/constants'
import type { Interview } from '@/lib/types'
import { cn, relTime } from '@/lib/utils'

type Source = 'bank' | 'mixed' | 'ai'
const SOURCES: { value: Source; label: string; hint: string; icon: typeof Database }[] = [
  { value: 'bank', label: 'Real bank', hint: 'Random picks from your 1,159 questions', icon: Database },
  { value: 'mixed', label: 'Mixed', hint: 'Half real, half AI-generated', icon: Shuffle },
  { value: 'ai', label: 'AI', hint: 'Fresh questions written for you', icon: Sparkles },
]

export default function InterviewHome() {
  const nav = useNavigate()
  const qc = useQueryClient()
  const [source, setSource] = useState<Source>('bank')
  const [count, setCount] = useState(5)
  const history = useQuery({ queryKey: ['interviews'], queryFn: () => api.get<Interview[]>('/api/interviews') })

  const create = useMutation({
    mutationFn: () => api.post<Interview>('/api/interviews', { source, count }),
    onSuccess: (iv) => { qc.invalidateQueries({ queryKey: ['interviews'] }); nav(`/interview/${iv.id}/room`) },
    onError: (e) => toast.error((e as Error).message),
  })

  return (
    <div>
      <PageHeader eyebrow="Mock interview" title="Rehearse the real thing" description="A video-call style interview. The interviewer asks questions aloud, you answer by speaking, and you get a debrief at the end." />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="card-hero overflow-hidden p-6 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <div className="text-sm font-semibold">Question source</div>
              <div className="mt-3 grid gap-2">
                {SOURCES.map((s) => (
                  <button key={s.value} onClick={() => setSource(s.value)}
                    className={cn('flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all',
                      source === s.value ? 'border-brand/50 bg-brand/[0.07] shadow-glow' : 'border-line bg-surface-2/50 hover:border-line-strong')}>
                    <span className={cn('grid size-9 place-items-center rounded-xl [&_svg]:size-4', source === s.value ? 'bg-brand-gradient text-white' : 'bg-surface-3 text-fg-muted')}><s.icon /></span>
                    <span className="min-w-0"><span className="block text-[14px] font-medium">{s.label}</span><span className="block text-xs text-fg-subtle">{s.hint}</span></span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold">Number of questions</span>
                <span className="text-3xl font-semibold tabular-nums tracking-tight">{count}</span>
              </div>
              <input type="range" min={3} max={12} value={count} onChange={(e) => setCount(Number(e.target.value))} className="mt-4 w-full accent-[var(--brand)]" aria-label="Number of questions" />
              <div className="mt-1 flex justify-between text-[11px] text-fg-subtle"><span>3</span><span>about {Math.round((count + 1) * 4)} min</span><span>12</span></div>
              <ul className="mt-6 space-y-2.5 text-[13px] text-fg-muted">
                <li className="flex items-center gap-2.5"><Play className="size-3.5 text-brand dark:text-violet-300" />Starts with “Tell me about yourself”</li>
                <li className="flex items-center gap-2.5"><MessageSquareReply className="size-3.5 text-brand dark:text-violet-300" />Adaptive follow-ups on your weakest points</li>
                <li className="flex items-center gap-2.5"><Volume2 className="size-3.5 text-brand dark:text-violet-300" />The interviewer speaks each question aloud</li>
              </ul>
              <Button size="lg" variant="primary" className="mt-6 w-full lg:mt-auto" onClick={() => create.mutate()} loading={create.isPending}><Play className="fill-current" />Start interview</Button>
            </div>
          </div>
          <p className="mt-6 flex items-center gap-2 border-t border-line pt-4 text-xs text-fg-subtle"><Video className="size-3.5" />Your camera is a private self-view only. Video is never recorded or uploaded.</p>
        </Card>

        <Card className="flex max-h-[640px] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <span className="text-sm font-semibold">History</span>
            <span className="text-xs text-fg-subtle">{history.data?.length ?? 0} interviews</span>
          </div>
          <div className="flex-1 divide-y divide-line overflow-y-auto scrollbar-thin">
            {history.data?.length === 0 && <EmptyState className="py-14" icon={<Clock />} title="No interviews yet" description="Your first one sets your baseline." />}
            {history.data?.map((iv) => {
              const to = iv.status === 'done' || iv.status === 'evaluating' ? `/interview/${iv.id}/report` : iv.status === 'abandoned' ? null : `/interview/${iv.id}/room`
              return (
                <div key={iv.id} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2/50">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium">{iv.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-fg-subtle">
                      <span>{relTime(iv.created_at)}</span><span>· {iv.question_count} q</span>
                      {iv.hire_signal && <Badge tone={HIRE[iv.hire_signal].tone}>{HIRE[iv.hire_signal].label}</Badge>}
                      {iv.status === 'evaluating' && <Badge tone="info">Scoring…</Badge>}
                      {(iv.status === 'ready' || iv.status === 'active') && <Badge tone="warning">In progress</Badge>}
                      {iv.status === 'abandoned' && <Badge tone="muted">Abandoned</Badge>}
                    </div>
                  </div>
                  {iv.overall_score != null && <ScorePill score={iv.overall_score} />}
                  <button className="rounded-md p-1.5 text-fg-subtle opacity-0 hover:text-danger group-hover:opacity-100 focus:opacity-100" aria-label="Delete interview"
                    onClick={async () => { if (!confirm('Delete this interview and its answers?')) return; await api.del(`/api/interviews/${iv.id}`); qc.invalidateQueries({ queryKey: ['interviews'] }) }}><Trash2 className="size-3.5" /></button>
                  {to && <Link to={to} className="rounded-md p-1.5 text-fg-subtle hover:text-fg" aria-label="Open"><ArrowRight className="size-4" /></Link>}
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}
