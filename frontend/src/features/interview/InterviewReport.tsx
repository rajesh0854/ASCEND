import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ChevronDown, Clock, Gauge, GraduationCap, Loader2, MessageCircle, RotateCcw, Sparkles, Target, Timer } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from 'recharts'
import { EvaluationView } from '@/components/app/EvaluationView'
import { Markdown } from '@/components/app/Markdown'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState, Progress } from '@/components/ui/misc'
import { ScorePill, ScoreRing } from '@/components/ui/score'
import { api } from '@/lib/api'
import { tutorLink } from '@/components/app/nav'
import { HIRE, QTYPE_LABEL } from '@/lib/constants'
import type { Attempt, Interview } from '@/lib/types'
import { cn, formatDuration } from '@/lib/utils'

function AnswerRow({ a, index }: { a: Attempt; index: number }) {
  const [open, setOpen] = useState(false)
  return (
    <Card className={cn('overflow-hidden', a.kind === 'followup' && 'ml-4 sm:ml-10')}>
      <button className="flex w-full items-start gap-4 p-4 text-left sm:p-5" onClick={() => setOpen((o) => !o)}>
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-xs font-semibold text-fg-muted">{a.kind === 'followup' ? '↳' : index}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium leading-relaxed">{a.question_text}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-fg-subtle">
            {a.kind === 'followup' && <Badge tone="info">Follow-up</Badge>}
            <span>{QTYPE_LABEL[a.qtype as keyof typeof QTYPE_LABEL] ?? a.qtype}</span>
            {a.duration_s ? <span>· {formatDuration(a.duration_s)}</span> : null}
            {a.skipped && <Badge tone="muted">Skipped</Badge>}
          </div>
        </div>
        {a.status === 'pending' ? <Loader2 className="size-4 animate-spin text-fg-subtle" /> : a.status === 'error' ? <Badge tone="danger">Error</Badge> : <ScorePill score={a.score} />}
        <ChevronDown className={cn('mt-1 size-4 shrink-0 text-fg-subtle transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="border-t border-line bg-bg-subtle/40 p-4 sm:p-5">
          {a.status === 'done' ? <EvaluationView attempt={a} /> : a.status === 'error' ? <p className="text-sm text-danger">{a.error}</p> : <p className="text-sm text-fg-muted">Scoring this answer…</p>}
        </div>
      )}
    </Card>
  )
}

export default function InterviewReport() {
  const { id } = useParams()
  const nav = useNavigate()
  const { data: iv, isLoading } = useQuery({
    queryKey: ['interview', id, 'report'],
    queryFn: () => api.get<Interview>(`/api/interviews/${id}`),
    refetchInterval: (q) => (q.state.data && q.state.data.status !== 'done' ? 1500 : false),
  })
  if (isLoading || !iv) return <div className="grid h-96 place-items-center"><Loader2 className="size-6 animate-spin text-fg-subtle" /></div>
  const attempts = iv.attempts ?? []
  const r = iv.report

  if (iv.status !== 'done' || !r) {
    const done = attempts.filter((a) => a.status !== 'pending').length
    return (
      <div className="mx-auto max-w-xl py-20 text-center">
        <div className="relative mx-auto grid size-24 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-brand/20" />
          <span className="grid size-20 place-items-center rounded-full bg-brand-gradient text-white shadow-glow"><Sparkles className="size-8" /></span>
        </div>
        <h1 className="mt-8 text-2xl font-semibold tracking-tight">Putting your debrief together</h1>
        <p className="mt-2 text-fg-muted">Scoring each answer against its rubric, then writing a hiring-committee summary.</p>
        <Progress value={attempts.length ? (100 * done) / attempts.length : 30} className="mx-auto mt-8 max-w-sm" />
        <p className="mt-2 text-xs text-fg-subtle">{done} of {attempts.length} answers scored</p>
        {(iv.status === 'ready' || iv.status === 'active') && <Button className="mt-8" onClick={() => nav(`/interview/${iv.id}/room`)}>Return to interview</Button>}
      </div>
    )
  }

  const hire = HIRE[r.hire_signal]
  const mains = attempts.filter((a) => a.kind === 'main')
  const radar = r.dimensions.map((d) => ({ name: d.name.replace(/_/g, ' '), score: d.score }))
  let mainIdx = 0

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/interview" className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"><ArrowLeft className="size-4" />Interviews</Link>
      {attempts.length === 0 ? (
        <EmptyState icon={<Clock />} title="No answers recorded" description="This interview ended before any question was answered." action={<Button variant="primary" onClick={() => nav('/interview')}>New interview</Button>} />
      ) : (
        <>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="relative overflow-hidden p-6 sm:p-8">
              <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-brand/15 blur-3xl" />
              <div className="relative flex flex-col gap-8 md:flex-row md:items-center">
                <ScoreRing value={r.overall} size={150} stroke={12} label="overall" gradient />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={hire.tone} className="px-3 py-1 text-sm">{hire.label}</Badge>
                    <span className="text-sm text-fg-subtle">{hire.blurb}</span>
                  </div>
                  <h1 className="mt-3 text-2xl font-semibold tracking-tight">{iv.title}</h1>
                  <div className="mt-4"><Markdown className="text-[14.5px] text-fg-muted">{r.summary}</Markdown></div>
                  <div className="mt-5 flex flex-wrap gap-4 text-sm text-fg-muted">
                    <span className="flex items-center gap-1.5"><Target className="size-4" />{r.question_count} questions</span>
                    {r.duration_s ? <span className="flex items-center gap-1.5"><Timer className="size-4" />{formatDuration(r.duration_s)}</span> : null}
                    {r.delivery?.avg_wpm ? <span className="flex items-center gap-1.5"><Gauge className="size-4" />{r.delivery.avg_wpm} wpm</span> : null}
                    {r.delivery?.fillers_per_100 != null ? <span className="flex items-center gap-1.5"><MessageCircle className="size-4" />{r.delivery.fillers_per_100} fillers/100 words</span> : null}
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <Card className="p-5">
              <div className="mb-2 text-sm font-semibold">Competency profile</div>
              {radar.length >= 3 ? (
                <div className="h-64">
                  <ResponsiveContainer>
                    <RadarChart data={radar} outerRadius="62%">
                      <PolarGrid stroke="var(--line)" />
                      <PolarAngleAxis dataKey="name" tick={{ fill: "var(--fg-muted)", fontSize: 10 }} />
                      <PolarRadiusAxis domain={[0, 5]} tick={false} axisLine={false} />
                      <Radar dataKey="score" stroke="var(--brand)" fill="var(--brand)" fillOpacity={0.28} strokeWidth={2} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="space-y-3 pt-2">{radar.map((d) => <div key={d.name}><div className="flex justify-between text-xs capitalize"><span>{d.name}</span><span>{d.score}/5</span></div><Progress value={d.score * 20} className="mt-1" /></div>)}</div>
              )}
            </Card>
            <Card className="p-5">
              <div className="mb-3 text-sm font-semibold">By topic</div>
              <div className="space-y-3">
                {r.topics.slice(0, 8).map((t) => (
                  <div key={t.topic_id}>
                    <div className="flex items-center justify-between gap-2 text-[13px]"><Link to={tutorLink({ topicId: t.topic_id, title: t.title })} className="truncate hover:text-brand">{t.title}</Link><span className={cn('tabular-nums font-medium', t.score >= 70 ? 'text-success' : t.score >= 45 ? 'text-warning' : 'text-danger')}>{Math.round(t.score)}</span></div>
                    <Progress value={t.score} tone={t.score >= 70 ? 'success' : t.score >= 50 ? 'warning' : 'danger'} className="mt-1" />
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5">
              <div className="mb-3 text-sm font-semibold">What went well</div>
              <ul className="space-y-2 text-[13px] text-fg-muted">{r.strengths.map((s) => <li key={s} className="flex gap-2"><Sparkles className="mt-0.5 size-3.5 shrink-0 text-brand" />{s}</li>)}</ul>
            </Card>
          </div>

          {r.focus_areas.length > 0 && (
            <Card className="mt-6 border-brand/25 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><div className="text-sm font-semibold">Where to concentrate next</div><div className="text-xs text-fg-subtle">Learn each one with the AI tutor, then practise a question on it.</div></div>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {r.focus_areas.map((f) => (
                  <div key={f.topic_id} className="rounded-2xl border border-line bg-surface-2/50 p-4">
                    <div className="font-medium">{f.title}</div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-fg-muted">{f.why}</p>
                    <div className="mt-3 flex gap-2">
                      <Button size="xs" variant="primary" onClick={() => nav(tutorLink({ topicId: f.topic_id, title: f.title, missed: attempts.filter((a) => a.topics.includes(f.topic_id)).flatMap((a) => a.evaluation?.missed_points ?? []) }))}><GraduationCap />Learn with tutor</Button>
                      <Button size="xs" variant="ghost" onClick={async () => { const q = await api.get<{ id: number }>(`/api/questions/random?topic=${f.topic_id}`).catch(() => null); if (q) nav(`/questions/${q.id}/answer`) }}>Practise</Button>
                    </div>
                  </div>
                ))}
              </div>
              {r.next_steps.length > 0 && <ul className="mt-4 space-y-1.5 text-[13px] text-fg-muted">{r.next_steps.map((s) => <li key={s}>→ {s}</li>)}</ul>}
            </Card>
          )}

          <div className="mb-3 mt-8 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight">Answer by answer</h2>
            <span className="text-xs text-fg-subtle">{mains.length} questions · {attempts.length - mains.length} follow-ups</span>
          </div>
          <div className="space-y-3">
            {attempts.map((a) => <AnswerRow key={a.id} a={a} index={a.kind === 'main' ? ++mainIdx : mainIdx} />)}
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={() => nav('/interview')}><RotateCcw />Another interview</Button>
            <Button onClick={() => nav('/analytics')}>See progress</Button>
          </div>
        </>
      )}
    </div>
  )
}
