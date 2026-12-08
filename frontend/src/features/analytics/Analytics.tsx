import { useQuery } from '@tanstack/react-query'
import { Activity, Flame, Gauge, Mic2, Target, Trophy, Video } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageHeader, StatCard } from '@/components/app/PageHeader'
import { tutorLink } from '@/components/app/nav'
import { Card } from '@/components/ui/card'
import { EmptyState, Progress, Segmented, Skeleton } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { HIRE, QTYPE_LABEL } from '@/lib/constants'
import type { Analytics as A } from '@/lib/types'
import { cn, parseUtc } from '@/lib/utils'

const axis = { tick: { fill: 'var(--fg-subtle)', fontSize: 11 }, axisLine: false, tickLine: false }
const fmtDay = (d: string) => new Date(d.length === 10 ? d + 'T00:00:00' : d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

function Tip({ active, payload, label, unit = '', labelFmt = fmtDay }: { active?: boolean; payload?: { value: number; name: string }[]; label?: string; unit?: string; labelFmt?: (l: string) => string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      {label && <div className="mb-1 text-fg-subtle">{labelFmt(String(label))}</div>}
      {payload.map((p) => <div key={p.name} className="font-medium tabular-nums text-fg">{p.value}{unit}</div>)}
    </div>
  )
}

function ChartCard({ title, sub, children, className, empty }: { title: string; sub?: string; children: React.ReactNode; className?: string; empty?: boolean }) {
  return (
    <Card className={cn('flex flex-col p-5', className)}>
      <div className="mb-4"><div className="text-sm font-semibold">{title}</div>{sub && <div className="text-xs text-fg-subtle">{sub}</div>}</div>
      {empty ? <div className="grid h-52 place-items-center text-center text-xs text-fg-subtle">Not enough data yet — complete a few drills or a mock interview.</div> : children}
    </Card>
  )
}

/** GitHub-style activity calendar, single sequential hue. */
function Calendar({ data }: { data: { date: string; count: number }[] }) {
  const map = new Map(data.map((d) => [d.date, d.count]))
  const weeks = 26
  const end = new Date(); end.setHours(0, 0, 0, 0)
  const start = new Date(end); start.setDate(end.getDate() - (weeks * 7 - 1) - end.getDay())
  const days: { date: string; count: number }[] = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    days.push({ date: k, count: map.get(k) ?? 0 })
  }
  const shade = (c: number) => (c === 0 ? 'bg-surface-3' : c < 2 ? 'bg-brand/30' : c < 4 ? 'bg-brand/55' : c < 7 ? 'bg-brand/80' : 'bg-brand')
  const cols: typeof days[] = []
  for (let i = 0; i < days.length; i += 7) cols.push(days.slice(i, i + 7))
  return (
    <div>
      <div className="flex gap-[3px] overflow-x-auto pb-1 scrollbar-thin">
        {cols.map((c, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {c.map((d) => <div key={d.date} title={`${d.count} activities · ${fmtDay(d.date)}`} className={cn('size-3 rounded-[3px]', shade(d.count))} />)}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-fg-subtle">Less{[0, 1, 3, 5, 8].map((c) => <span key={c} className={cn('size-2.5 rounded-[2px]', shade(c))} />)}More</div>
    </div>
  )
}

function MasteryGrid({ topics, tracks }: { topics: A['topics']; tracks: A['tracks'] }) {
  const nav = useNavigate()
  const shade = (m: number, ev: number) => (ev === 0 ? 'bg-surface-3 text-fg-subtle' : m < 0.25 ? 'bg-brand/15' : m < 0.45 ? 'bg-brand/30' : m < 0.65 ? 'bg-brand/50 text-white' : m < 0.8 ? 'bg-brand/75 text-white' : 'bg-brand text-white')
  return (
    <div className="space-y-4">
      {tracks.map((t) => {
        const ts = topics.filter((x) => x.track_id === t.id)
        if (!ts.length) return null
        return (
          <div key={t.id}>
            <div className="mb-1.5 flex items-center justify-between text-xs"><span className="font-medium">{t.title}</span><span className="tabular-nums text-fg-subtle">{t.score}%</span></div>
            <div className="flex flex-wrap gap-1">
              {ts.map((x) => (
                <button key={x.topic_id} onClick={() => nav(tutorLink({ topicId: x.topic_id, title: x.title }))} title={`${x.title} — ${x.evidence ? Math.round(x.mastery * 100) + '% mastery' : 'not practised yet'}`}
                  className={cn('h-7 min-w-7 rounded-md px-1.5 text-[10px] font-medium tabular-nums transition-transform hover:scale-110', shade(x.mastery, x.evidence))}>
                  {x.evidence ? Math.round(x.mastery * 100) : ''}
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function Analytics() {
  const { data, isLoading } = useQuery({ queryKey: ['analytics'], queryFn: () => api.get<A>('/api/analytics') })
  const [deliveryMetric, setDeliveryMetric] = useState<'wpm' | 'fillers_per_100'>('wpm')
  const delivery = useMemo(() => (data?.delivery ?? []).map((d, i) => ({ ...d, i: i + 1 })), [data])
  const nav = useNavigate()
  if (isLoading || !data) return <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
  const t = data.totals
  const ivs = data.interviews.filter((i) => i.score != null)
  const n = data.score_trend.reduce((a, d) => a + d.count, 0)
  const avgScore = n ? Math.round(data.score_trend.reduce((a, d) => a + d.avg * d.count, 0) / n) : null

  return (
    <div>
      <PageHeader eyebrow="Analytics" title="Your progress" description="Every answer, mock interview, and speaking session feeds these numbers. Scores cover the last 90 days." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Readiness" value={`${data.readiness.score}%`} icon={<Trophy />} />
        <StatCard label="Answers graded" value={t.attempts} icon={<Target />} />
        <StatCard label="Mock interviews" value={t.interviews} icon={<Video />} />
        <StatCard label="Speaking sessions" value={t.comm_sessions ?? 0} icon={<Mic2 />} />
        <StatCard label="Average score" value={avgScore ?? '—'} sub="last 90 days" icon={<Gauge />} />
        <StatCard label="Streak" value={`${t.streak.current}d`} sub={`best ${t.streak.best}d`} icon={<Flame />} />
      </div>

      {t.attempts === 0 && !t.comm_sessions ? (
        <EmptyState className="mt-8" icon={<Activity />} title="Your charts will appear here" description="Drill a question or take a mock interview to start building your progress history." />
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <ChartCard title="Answer score trend" sub="Daily average across drills and interviews (0–100)" empty={data.score_trend.length < 2}>
            <div className="h-56">
              <ResponsiveContainer>
                <AreaChart data={data.score_trend} margin={{ left: -18, right: 8, top: 4 }}>
                  <defs><linearGradient id="g-score" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--brand)" stopOpacity={0.3} /><stop offset="100%" stopColor="var(--brand)" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="date" tickFormatter={fmtDay} {...axis} minTickGap={24} />
                  <YAxis domain={[0, 100]} {...axis} />
                  <Tooltip content={<Tip />} cursor={{ stroke: 'var(--line-strong)' }} />
                  <Area dataKey="avg" name="avg" type="monotone" stroke="var(--brand)" strokeWidth={2} fill="url(#g-score)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface)' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Speaking score" sub="Communication lab sessions (0–100)" empty={(data.comm_trend ?? []).length < 2}>
            <div className="h-56">
              <ResponsiveContainer>
                <AreaChart data={data.comm_trend ?? []} margin={{ left: -18, right: 8, top: 4 }}>
                  <defs><linearGradient id="g-comm" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--brand)" stopOpacity={0.3} /><stop offset="100%" stopColor="var(--brand)" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="date" tickFormatter={fmtDay} {...axis} minTickGap={24} />
                  <YAxis domain={[0, 100]} {...axis} />
                  <Tooltip content={<Tip />} cursor={{ stroke: 'var(--line-strong)' }} />
                  <Area dataKey="score" name="score" type="monotone" stroke="var(--brand)" strokeWidth={2} fill="url(#g-comm)" dot={{ r: 2.5, fill: 'var(--brand)', strokeWidth: 0 }} activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface)' }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Mock interviews" sub="Overall score per interview — click a bar for its report" empty={ivs.length === 0}>
            <div className="h-56">
              <ResponsiveContainer>
                <BarChart data={ivs} margin={{ left: -18, right: 8, top: 4 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="date" tickFormatter={fmtDay} {...axis} />
                  <YAxis domain={[0, 100]} {...axis} />
                  <Tooltip cursor={{ fill: 'var(--surface-2)' }} content={({ active, payload }) => active && payload?.[0] ? (
                    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-pop">
                      <div className="font-medium">{(payload[0].payload as A['interviews'][0]).title}</div>
                      <div className="text-fg-subtle">{fmtDay((payload[0].payload as A['interviews'][0]).date)} · {payload[0].value} · {HIRE[(payload[0].payload as A['interviews'][0]).hire_signal ?? 'no_hire'].label}</div>
                    </div>) : null} />
                  <Bar dataKey="score" fill="var(--brand)" radius={[4, 4, 0, 0]} maxBarSize={36} className="cursor-pointer" onClick={(d) => nav(`/interview/${(d as unknown as { id: number }).id}/report`)} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Rubric dimensions" sub="Average 1–5 over your last 60 graded answers" empty={data.dimensions.length === 0}>
            <div className="space-y-3">
              {[...data.dimensions].sort((a, b) => a.avg - b.avg).map((d) => (
                <div key={d.name}>
                  <div className="flex justify-between text-[13px]"><span className="capitalize">{d.name.replace(/_/g, ' ')}</span><span className="tabular-nums text-fg-muted">{d.avg.toFixed(1)} <span className="text-fg-subtle">· n={d.n}</span></span></div>
                  <Progress value={d.avg * 20} className="mt-1" />
                </div>
              ))}
            </div>
          </ChartCard>

          <ChartCard title="By question type" sub="Average score (0–100)" empty={data.qtypes.length === 0}>
            <div className="space-y-3">
              {[...data.qtypes].sort((a, b) => a.avg - b.avg).map((q) => (
                <div key={q.qtype}>
                  <div className="flex justify-between text-[13px]"><span>{QTYPE_LABEL[q.qtype] ?? q.qtype}</span><span className="tabular-nums text-fg-muted">{Math.round(q.avg)} <span className="text-fg-subtle">· n={q.n}</span></span></div>
                  <Progress value={q.avg} className="mt-1" />
                </div>
              ))}
            </div>
          </ChartCard>

          <ChartCard title="Speaking delivery" sub={deliveryMetric === 'wpm' ? 'Words per minute per spoken answer (130–170 is comfortable)' : 'Filler words per 100 words (under 4 is clean)'} empty={delivery.length < 2}>
            <Segmented size="sm" className="mb-3" value={deliveryMetric} onChange={setDeliveryMetric} options={[{ value: 'wpm', label: 'Pace' }, { value: 'fillers_per_100', label: 'Fillers' }]} />
            <div className="h-48">
              <ResponsiveContainer>
                <LineChart data={delivery} margin={{ left: -18, right: 8, top: 4 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="date" tickFormatter={fmtDay} {...axis} minTickGap={24} />
                  <YAxis {...axis} />
                  <Tooltip content={<Tip unit={deliveryMetric === 'wpm' ? ' wpm' : ' /100'} labelFmt={(l) => parseUtc(l).toLocaleString()} />} cursor={{ stroke: 'var(--line-strong)' }} />
                  <Line dataKey={deliveryMetric} name={deliveryMetric} type="monotone" stroke="var(--brand)" strokeWidth={2} dot={{ r: 3, strokeWidth: 0, fill: 'var(--brand)' }} activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Question bank coverage" sub="Real questions you've attempted, by source list">
            <div className="space-y-3">
              {data.coverage.map((c) => (
                <div key={c.category}>
                  <div className="flex justify-between text-[13px]"><span>{c.label}</span><span className="tabular-nums text-fg-muted">{c.attempted}/{c.total}</span></div>
                  <Progress value={c.total ? (100 * c.attempted) / c.total : 0} className="mt-1" />
                </div>
              ))}
            </div>
          </ChartCard>

          <ChartCard title="Topic mastery" sub="Each square is a topic; darker = stronger. Click to study.">
            <MasteryGrid topics={data.topics} tracks={data.tracks} />
          </ChartCard>

          <ChartCard title="Activity" sub="Last 6 months" className="lg:col-span-2">
            <Calendar data={data.calendar} />
          </ChartCard>
        </div>
      )}
    </div>
  )
}
