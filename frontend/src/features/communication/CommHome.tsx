import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BookOpenCheck, CalendarCheck, CheckCircle2, ChevronDown, Clock, Flame, Mic2, Target } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageHeader } from '@/components/app/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, Progress, Skeleton } from '@/components/ui/misc'
import { ScorePill } from '@/components/ui/score'
import { api } from '@/lib/api'
import type { CommAttempt, CommDaily, CommExercise, CommPhrase, CommStats } from '@/lib/types'
import { cn, relTime } from '@/lib/utils'
import { EX_ICON, TECHNIQUES } from './shared'

const tip = { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, fontSize: 12 }
const axis = { tick: { fontSize: 10, fill: 'var(--fg-subtle)' }, axisLine: false, tickLine: false } as const

export default function CommHome() {
  const nav = useNavigate()
  const [tipsOpen, setTipsOpen] = useState(false)
  const ex = useQuery({ queryKey: ['comm-exercises'], queryFn: () => api.get<CommExercise[]>('/api/comm/exercises'), staleTime: Infinity })
  const stats = useQuery({ queryKey: ['comm-stats'], queryFn: () => api.get<CommStats>('/api/comm/stats') })
  const hist = useQuery({ queryKey: ['comm-history'], queryFn: () => api.get<CommAttempt[]>('/api/comm/history?limit=8') })
  const daily = useQuery({ queryKey: ['comm-daily'], queryFn: () => api.get<CommDaily>('/api/comm/daily') })
  const phrases = useQuery({ queryKey: ['comm-phrases', 'open'], queryFn: () => api.get<CommPhrase[]>('/api/comm/phrases?learned=false&limit=4') })
  const s = stats.data
  const dy = daily.data
  const focusEx = ex.data?.find((e) => e.id === s?.focus?.exercise)
  const trend = (s?.trend ?? []).map((t, i) => ({ ...t, i: i + 1 }))
  const fillers = trend.filter((t) => t.fillers_per_min != null)
  const DailyIcon = EX_ICON[dy?.exercise ?? ''] ?? Mic2

  return (
    <div>
      <PageHeader eyebrow="Communication" title="Speak clearly and confidently"
        description="Short speaking exercises with an AI coach. Answer out loud, get specific feedback, and build a phrasebook of better ways to say things." />

      {/* hero: daily challenge + focus */}
      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="card-hero flex h-full flex-col p-6">
            {!dy ? <Skeleton className="h-32" /> : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="brand"><CalendarCheck />Today’s challenge</Badge>
                  <Badge tone="neutral"><DailyIcon />{dy.exercise_title}</Badge>
                  <Badge tone="neutral" className="ml-auto"><Flame className={dy.streak ? 'text-orange-500' : 'text-fg-subtle'} />{dy.streak}-day speaking streak</Badge>
                </div>
                <p className="mt-4 flex-1 text-[19px] font-medium leading-relaxed tracking-tight">{dy.prompt.text}</p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {dy.done
                    ? <span className="flex items-center gap-1.5 text-[13.5px] font-medium text-success"><CheckCircle2 className="size-4" />Done for today. Come back tomorrow.</span>
                    : <Button variant="primary" onClick={() => nav(`/communication/${dy.exercise}?daily=1`)}><Mic2 />Take today’s challenge</Button>}
                  <span className="text-xs text-fg-subtle">About {ex.data?.find((e) => e.id === dy.exercise)?.target_s ?? 60} seconds</span>
                </div>
              </>
            )}
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="flex h-full flex-col p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-brand/10 text-brand dark:text-violet-300"><Target className="size-5" /></span>
              <div><div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">Your focus</div>
                <div className="text-[17px] font-semibold tracking-tight">{s?.focus?.label ?? 'Not set yet'}</div></div>
            </div>
            <p className="mt-3 flex-1 text-[13.5px] text-fg-muted">
              {s?.focus && focusEx ? <>{s.focus.dimension === 'fillers' ? `${s.focus.avg} filler words per minute.` : `${s.focus.avg}/5 average.`} Best exercise: <b className="text-fg">{focusEx.title}</b>.</>
                : 'After your first session we’ll point you at the skill that will improve your speaking most.'}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-surface-2/70 py-2.5"><div className="text-xl font-semibold tabular-nums">{s?.avg ?? '—'}</div><div className="text-[11px] text-fg-subtle">recent score</div></div>
              <div className="rounded-xl bg-surface-2/70 py-2.5"><div className="text-xl font-semibold tabular-nums">{s?.sessions ?? 0}</div><div className="text-[11px] text-fg-subtle">sessions</div></div>
            </div>
            {focusEx && <Button className="mt-3" onClick={() => nav(`/communication/${focusEx.id}`)}>Practise {focusEx.title.toLowerCase()}<ArrowRight /></Button>}
          </Card>
        </motion.div>
      </div>

      {/* 8 exercises */}
      <h2 className="mb-3 text-lg font-semibold tracking-tight">Exercises</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {ex.isLoading && Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
        {ex.data?.map((e, i) => {
          const Icon = EX_ICON[e.id] ?? Mic2
          return (
            <motion.button key={e.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              onClick={() => nav(`/communication/${e.id}`)}
              className="group flex flex-col rounded-2xl border border-line bg-surface p-5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-pop">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand transition-colors group-hover:bg-brand-gradient group-hover:text-white dark:text-violet-300"><Icon className="size-[18px]" /></span>
                <span className="flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-fg-subtle"><Clock className="size-3" />{e.id === 'roleplay' ? `${e.turns} turns` : `${e.target_s}s`}</span>
              </div>
              <div className="mt-4 font-semibold">{e.title}</div>
              <div className="mt-1 flex-1 text-[13px] leading-relaxed text-fg-muted">{e.blurb}</div>
              <div className="mt-3 text-[11px] font-medium uppercase tracking-wider text-brand dark:text-violet-300">{e.skill}</div>
            </motion.button>
          )
        })}
      </div>

      {/* progress: two equal charts */}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader><div><CardTitle>Speaking score</CardTitle><CardDescription>Every session, out of 100</CardDescription></div></CardHeader>
          <div className="h-52 px-2 pb-3">
            {trend.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <defs><linearGradient id="comm-score" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--brand)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--brand)" stopOpacity={0} /></linearGradient></defs>
                  <XAxis dataKey="i" {...axis} />
                  <YAxis domain={[0, 100]} ticks={[0, 50, 100]} {...axis} />
                  <Tooltip contentStyle={tip} labelFormatter={(i) => `Session ${i}`} formatter={(v) => [v, 'Score']} />
                  <Area type="monotone" dataKey="score" stroke="var(--brand)" strokeWidth={2} fill="url(#comm-score)" dot={{ r: 3, fill: 'var(--brand)', strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : <EmptyState className="h-full py-6" icon={<Mic2 />} title="No sessions yet" description="Your scores chart here after two sessions." />}
          </div>
        </Card>
        <Card className="flex flex-col">
          <CardHeader><div><CardTitle>Filler words per minute</CardTitle><CardDescription>Lower is better. Under 2 sounds polished.</CardDescription></div></CardHeader>
          <div className="h-52 px-2 pb-3">
            {fillers.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fillers} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <XAxis dataKey="i" {...axis} />
                  <YAxis allowDecimals={false} {...axis} />
                  <Tooltip contentStyle={tip} cursor={{ fill: 'var(--surface-2)' }} labelFormatter={(i) => `Session ${i}`} formatter={(v) => [v, 'Fillers / min']} />
                  <Bar dataKey="fillers_per_min" fill="var(--brand)" radius={[5, 5, 0, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState className="h-full py-6" icon={<Mic2 />} title="Speak a few sessions" description="Spoken sessions chart your filler words here." />}
          </div>
        </Card>
      </div>

      {/* skills + phrasebook */}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col">
          <CardHeader><div><CardTitle>Skill breakdown</CardTitle><CardDescription>Average of your last 15 sessions, out of 5</CardDescription></div></CardHeader>
          <div className="flex-1 space-y-3 px-5 pb-5">
            {(s?.dimensions ?? []).length === 0 && <p className="text-[13px] text-fg-subtle">Appears after your first session.</p>}
            {s?.dimensions.map((d) => (
              <div key={d.name}>
                <div className="flex justify-between text-[13px]"><span>{d.label}</span><span className="tabular-nums text-fg-muted">{d.avg.toFixed(1)}</span></div>
                <Progress value={(d.avg / 5) * 100} className="mt-1" tone={d.avg >= 3.5 ? 'success' : d.avg >= 2.5 ? 'warning' : 'danger'} />
              </div>
            ))}
          </div>
        </Card>
        <Card className="flex flex-col">
          <CardHeader>
            <div><CardTitle className="flex items-center gap-2"><BookOpenCheck className="size-4 text-brand dark:text-violet-300" />Your phrasebook</CardTitle><CardDescription>Better ways to say things, collected from your feedback</CardDescription></div>
            <Link to="/communication/phrasebook" className="text-xs font-medium text-fg-muted hover:text-fg">All →</Link>
          </CardHeader>
          <div className="flex-1 space-y-2 px-5 pb-5">
            {phrases.data?.length === 0 && <p className="rounded-xl border border-dashed border-line-strong px-4 py-8 text-center text-[13px] text-fg-subtle">After each session, the coach’s “say this instead” lines land here so you can review them.</p>}
            {phrases.data?.map((p) => (
              <div key={p.id} className="rounded-xl bg-surface-2/60 px-3.5 py-2.5 text-[13px]">
                {p.kind === 'grammar' && <div className="text-fg-subtle line-through decoration-danger/50">{p.said}</div>}
                <div className="text-fg">“{p.better}”</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* recent sessions */}
      <Card className="mt-6">
        <CardHeader><div><CardTitle>Recent sessions</CardTitle><CardDescription>Open one to see the full feedback</CardDescription></div></CardHeader>
        <div className="divide-y divide-line border-t border-line">
          {hist.data?.length === 0 && <EmptyState className="m-5 py-10" icon={<Clock />} title="Nothing yet" description="Start with today’s challenge above." />}
          {hist.data?.map((a) => {
            const Icon = EX_ICON[a.exercise] ?? Mic2
            return (
              <Link key={a.id} to={`/communication/session/${a.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-surface-2/60">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-fg-muted"><Icon className="size-4" /></span>
                <div className="min-w-0 flex-1"><div className="truncate text-[13.5px] font-medium">{a.title || a.exercise}</div><div className="text-[11.5px] text-fg-subtle">{ex.data?.find((e) => e.id === a.exercise)?.title} · {relTime(a.created_at)}</div></div>
                {a.status === 'pending' ? <span className="text-xs text-fg-subtle">Scoring…</span> : a.status === 'error' ? <span className="text-xs text-danger">Failed</span> : <ScorePill score={a.score} />}
              </Link>
            )
          })}
        </div>
      </Card>

      {/* techniques drawer */}
      <div className="mt-6">
        <button onClick={() => setTipsOpen((o) => !o)} className="flex w-full items-center justify-between rounded-2xl border border-line bg-surface px-5 py-4 text-left shadow-card hover:border-line-strong">
          <span><span className="block font-semibold">Techniques worth knowing</span><span className="block text-[13px] text-fg-muted">Six habits that make any answer sound clearer</span></span>
          <ChevronDown className={cn('size-4 text-fg-subtle transition-transform', tipsOpen && 'rotate-180')} />
        </button>
        {tipsOpen && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TECHNIQUES.map((t) => (
              <div key={t.title} className="rounded-2xl border border-line bg-surface-2/40 p-4">
                <div className="text-sm font-semibold">{t.title}</div>
                <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">{t.text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
