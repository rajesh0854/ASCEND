import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CalendarClock, FileText, Flame, Library, Mic2, Shuffle, Sparkles, Video } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, useNavigate } from 'react-router'
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, Skeleton } from '@/components/ui/misc'
import { ScorePill, ScoreRing } from '@/components/ui/score'
import { SuggestionList } from '@/features/tutor/Suggestions'
import { api } from '@/lib/api'
import { HIRE } from '@/lib/constants'
import { useMe } from '@/lib/hooks'
import type { Dashboard as D } from '@/lib/types'
import { greeting, relTime } from '@/lib/utils'

const fade = (i: number) => ({ initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.05, duration: 0.35 } })

function ActionTile({ icon, title, sub, onClick, i }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void; i: number }) {
  return (
    <motion.button {...fade(i)} onClick={onClick}
      className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop sm:flex-col sm:items-start sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-white shadow-glow [&_svg]:size-5">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-[14.5px] font-semibold">{title}<ArrowRight className="size-3.5 text-fg-subtle transition-transform group-hover:translate-x-0.5" /></span>
        <span className="mt-0.5 block text-[12.5px] text-fg-muted">{sub}</span>
      </span>
    </motion.button>
  )
}

export default function Dashboard() {
  const { data: me } = useMe()
  const nav = useNavigate()
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<D>('/api/dashboard') })

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div>
        <div className="grid gap-5 lg:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
      </div>
    )
  }
  const firstName = (me?.name || '').split(' ')[0]
  const days = data.days_to_interview
  const week = [...data.week_activity].sort((a, b) => a.date.localeCompare(b.date)).map((d) => ({ ...d, day: new Date(d.date + 'T00:00').toLocaleDateString(undefined, { weekday: 'short' }) }))
  const weekTotal = week.reduce((n, d) => n + d.count, 0)
  const randomQ = async () => {
    try { const r = await api.get<{ id: number }>('/api/questions/random'); nav(`/questions/${r.id}/answer`) } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="space-y-6">
      <motion.div {...fade(0)} className="card-hero relative overflow-hidden rounded-3xl p-6 shadow-card sm:p-8">
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {days != null && days >= 0 && (
                <Badge tone={days <= 7 ? 'warning' : 'brand'}><CalendarClock />{days === 0 ? 'Interview today' : `${days} day${days === 1 ? '' : 's'} to your interview`}</Badge>
              )}
              <Badge tone="neutral"><Flame className={data.streak.current ? 'text-orange-500' : 'text-fg-subtle'} />{data.streak.current}-day streak</Badge>
            </div>
            <h1 className="mt-3 text-[26px] font-semibold tracking-tight sm:text-[32px]">{greeting()}{firstName ? `, ${firstName}` : ''}</h1>
            <p className="mt-1.5 max-w-xl text-[14.5px] text-fg-muted">
              {data.recent_interviews.length ? 'Pick up where you left off: practise a question, run a mock, or learn what you missed.' : 'Start with a mock interview to set your baseline. Everything else adapts to your results.'}
            </p>
          </div>
          <div className="flex items-center gap-5">
            <ScoreRing value={data.readiness.score} size={112} stroke={10} gradient label="readiness" />
            <div className="space-y-2 text-[13px]">
              <div><div className="text-fg-subtle">Avg. answer score</div><div className="text-lg font-semibold tabular-nums">{data.avg_recent_score ?? '—'}</div></div>
              <div><div className="text-fg-subtle">Questions practised</div><div className="text-lg font-semibold tabular-nums">{data.questions_attempted}</div></div>
              <div><div className="text-fg-subtle">Speaking score</div><div className="text-lg font-semibold tabular-nums">{data.comm?.avg ?? '—'}</div></div>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <ActionTile i={1} icon={<Video />} title="Mock interview" sub="Spoken, with follow-ups" onClick={() => nav('/interview')} />
        <ActionTile i={2} icon={<Shuffle />} title="Random question" sub="Answer one, get feedback" onClick={randomQ} />
        <ActionTile i={3} icon={<Mic2 />} title="Speaking practice" sub="Sharpen how you communicate" onClick={() => nav('/communication')} />
        <ActionTile i={4} icon={<FileText />} title="Tailor a resume" sub="Fit it to a job description" onClick={() => nav('/resume')} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <motion.div {...fade(5)}>
          <Card className="h-full">
            <CardHeader>
              <div><CardTitle className="flex items-center gap-2"><Sparkles className="size-4 text-brand dark:text-violet-300" />What to study next</CardTitle><CardDescription>Picked from your mock interviews and practice answers</CardDescription></div>
            </CardHeader>
            <div className="px-5 pb-5"><SuggestionList limit={4} emptyHint="Answer a few questions or finish a mock interview, and suggestions appear here." /></div>
          </Card>
        </motion.div>

        <motion.div {...fade(6)}>
          <Card className="h-full">
            <CardHeader>
              <div><CardTitle>Answer scores</CardTitle><CardDescription>Your last {data.score_series.length || 0} graded answers</CardDescription></div>
              <Link to="/analytics" className="text-xs font-medium text-fg-muted hover:text-fg">Analytics →</Link>
            </CardHeader>
            <div className="h-44 px-2 pb-3">
              {data.score_series.length > 1 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.score_series.map((p, i) => ({ ...p, i: i + 1 }))} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <defs><linearGradient id="dash-score" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--brand)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--brand)" stopOpacity={0} /></linearGradient></defs>
                    <XAxis dataKey="i" tick={{ fontSize: 10, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fontSize: 10, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} />
                    <RTooltip cursor={{ stroke: 'var(--line-strong)' }} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, fontSize: 12 }} labelFormatter={(i) => `Answer ${i}`} formatter={(v) => [`${v}`, 'Score']} />
                    <Area type="monotone" dataKey="score" stroke="var(--brand)" strokeWidth={2} fill="url(#dash-score)" dot={{ r: 3, fill: 'var(--brand)', strokeWidth: 0 }} activeDot={{ r: 5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <EmptyState className="py-8" icon={<Library />} title="No scores yet" description="Your answer scores will chart here." />}
            </div>
          </Card>
        </motion.div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <motion.div {...fade(7)}>
          <Card className="h-full">
            <CardHeader>
              <div><CardTitle>Recent interviews</CardTitle><CardDescription>Open a report to see the full debrief</CardDescription></div>
              <Link to="/interview" className="text-xs font-medium text-fg-muted hover:text-fg">All →</Link>
            </CardHeader>
            <div className="divide-y divide-line border-t border-line">
              {data.recent_interviews.length === 0 && <EmptyState className="py-10" icon={<Video />} title="No interviews yet" description="Your first mock sets the baseline." />}
              {data.recent_interviews.map((iv) => (
                <Link key={iv.id} to={iv.status === 'done' || iv.status === 'evaluating' ? `/interview/${iv.id}/report` : `/interview/${iv.id}/room`} className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2/60">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium">{iv.title}</div>
                    <div className="mt-0.5 text-[11.5px] text-fg-subtle">{relTime(iv.created_at)} · {iv.question_count} questions</div>
                  </div>
                  {iv.hire_signal && <Badge tone={HIRE[iv.hire_signal].tone} className="hidden sm:inline-flex">{HIRE[iv.hire_signal].label}</Badge>}
                  {iv.overall_score != null && <ScorePill score={iv.overall_score} />}
                </Link>
              ))}
            </div>
          </Card>
        </motion.div>

        <motion.div {...fade(8)}>
          <Card className="flex h-full flex-col">
            <CardHeader>
              <div><CardTitle>This week</CardTitle><CardDescription>{weekTotal ? `${weekTotal} activit${weekTotal === 1 ? 'y' : 'ies'} in the last 7 days` : 'Answer, interview or speak to fill this in'}</CardDescription></div>
              <Badge tone="neutral"><Flame className={data.streak.current ? 'text-orange-500' : 'text-fg-subtle'} />{data.streak.current}d streak</Badge>
            </CardHeader>
            <div className="min-h-48 flex-1 px-2 pb-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={week} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
                  <defs><linearGradient id="week-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--brand)" /><stop offset="100%" stopColor="var(--brand-2, var(--brand))" stopOpacity={0.7} /></linearGradient></defs>
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--fg-subtle)' }} axisLine={false} tickLine={false} />
                  <RTooltip cursor={{ fill: 'var(--surface-2)' }} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, fontSize: 12 }} formatter={(v) => [v, 'Activities']} />
                  <Bar dataKey="count" fill="url(#week-bar)" radius={[6, 6, 0, 0]} maxBarSize={34} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
