import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CheckCircle2, ChevronDown, Lightbulb, MessageSquareQuote, Mic, RefreshCw, RotateCcw, Sparkles, SpellCheck, Target, Volume2, VolumeX, XCircle } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Markdown } from '@/components/app/Markdown'
import { Evaluating } from '@/features/questions/AnswerQuestion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/misc'
import { DimBar, ScoreRing } from '@/components/ui/score'
import { api } from '@/lib/api'
import type { CommAttempt } from '@/lib/types'
import { clock, cn } from '@/lib/utils'
import { useInterviewerVoice } from '@/lib/audio/voice'
import { DIM_LABEL, EX_ICON, HighlightedTranscript, TranscriptLegend } from './shared'

function Delta({ now, before, better = 'up', unit = '' }: { now: number | null | undefined; before: number | null | undefined; better?: 'up' | 'down'; unit?: string }) {
  if (now == null || before == null) return null
  const d = Math.round((now - before) * 10) / 10
  if (!d) return <span className="text-[11px] text-fg-subtle">same as last time</span>
  const good = better === 'up' ? d > 0 : d < 0
  return <span className={cn('inline-flex items-center gap-0.5 text-[11px] font-medium', good ? 'text-success' : 'text-danger')}>{d > 0 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />}{Math.abs(d)}{unit} vs last</span>
}

function Metric({ label, value, hint, tone, delta }: { label: string; value: string; hint?: string; tone?: 'good' | 'warn'; delta?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2/50 px-3.5 py-3">
      <div className="text-[11px] text-fg-subtle">{label}</div>
      <div className={cn('mt-0.5 text-[15px] font-semibold tabular-nums', tone === 'good' && 'text-success', tone === 'warn' && 'text-warning')}>{value}</div>
      {hint && <div className="mt-0.5 truncate text-[11px] text-fg-subtle" title={hint}>{hint}</div>}
      {delta}
    </div>
  )
}

export default function CommResult() {
  const { id } = useParams()
  const nav = useNavigate()
  const qc = useQueryClient()
  const [showT, setShowT] = useState(false)
  const tts = useInterviewerVoice(true)
  const q = useQuery({
    queryKey: ['comm-attempt', Number(id)],
    queryFn: () => api.get<CommAttempt>(`/api/comm/attempts/${id}`),
    refetchInterval: (x) => (x.state.data?.status === 'pending' ? 1500 : false),
  })
  const a = q.data
  useEffect(() => { if (a?.status === 'done') { qc.invalidateQueries({ queryKey: ['comm-stats'] }); qc.invalidateQueries({ queryKey: ['comm-history'] }) } }, [a?.status, qc])

  if (!a) return <div className="mx-auto max-w-4xl space-y-4"><Skeleton className="h-40" /><Skeleton className="h-72" /></div>
  const Icon = EX_ICON[a.exercise] ?? Sparkles
  const ev = a.evaluation
  const d = a.delivery
  const p = a.previous
  const header = (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <Link to="/communication" className="inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"><ArrowLeft className="size-4" />Communication</Link>
    </div>
  )
  if (a.status === 'pending') return <div className="mx-auto max-w-4xl">{header}<Evaluating /></div>
  if (a.status === 'error' || !ev) {
    return (
      <div className="mx-auto max-w-4xl">{header}
        <Card className="p-8 text-center">
          <p className="text-sm text-danger">{a.error ?? 'Something went wrong.'}</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button onClick={async () => { await api.post(`/api/comm/attempts/${a.id}/retry`); q.refetch() }}><RefreshCw />Retry scoring</Button>
            <Button variant="primary" onClick={() => nav(`/communication/${a.exercise}?retry=${a.id}`)}><RotateCcw />Try again</Button>
          </div>
        </Card>
      </div>
    )
  }
  const prevDim = Object.fromEntries((p?.dimensions ?? []).map((x) => [x.name, x.score]))

  return (
    <div className="mx-auto max-w-4xl">
      {header}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="card-hero p-6 sm:p-7">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <ScoreRing value={a.score} size={116} stroke={10} gradient label="score" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand"><Icon />{a.prompt.title || a.exercise}</Badge>
                {p && <Delta now={a.score} before={p.score} />}
              </div>
              <p className="mt-2 text-[13px] text-fg-subtle">{a.prompt.text}</p>
              <p className="mt-3 text-[15px] leading-relaxed">{ev.summary}</p>
              {a.audio_id && <audio controls preload="none" src={`/api/audio/${a.audio_id}`} className="mt-3 h-9 w-full max-w-md" />}
            </div>
          </div>
        </Card>
      </motion.div>

      {d && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {d.spoken && <Metric label="Pace" value={`${d.wpm} wpm`} hint={d.pace === 'good' ? 'Comfortable' : d.pace === 'fast' ? 'Slow down a little' : 'Pick up the pace'} tone={d.pace === 'good' ? 'good' : 'warn'} delta={p && <Delta now={d.wpm} before={p.wpm} better={(d.wpm ?? 140) > 160 ? 'down' : 'up'} />} />}
          {d.spoken && <Metric label="Fillers / min" value={String(d.fillers_per_min ?? 0)} hint={d.top_fillers.map((f) => `${f.word} ×${f.count}`).join(', ') || 'None'} tone={(d.fillers_per_min ?? 0) <= 2 ? 'good' : 'warn'} delta={p && <Delta now={d.fillers_per_min} before={p.fillers_per_min} better="down" />} />}
          {!d.spoken && <Metric label="Filler words" value={String(d.filler_count)} hint={d.top_fillers.map((f) => f.word).join(', ') || 'None'} tone={d.filler_count ? 'warn' : 'good'} />}
          <Metric label="Hedges" value={String(d.hedge_count)} hint={d.top_hedges.map((h) => `“${h.word}”`).join(', ') || 'Confident wording'} tone={d.hedge_count <= 1 ? 'good' : 'warn'} delta={p && <Delta now={d.hedge_count} before={p.hedge_count} better="down" />} />
          {d.spoken && <Metric label="Long pauses" value={String(d.long_pauses ?? 0)} hint="Silences over 2 seconds" tone={(d.long_pauses ?? 0) <= 1 ? 'good' : 'warn'} />}
          <Metric label="Avg. sentence" value={`${d.avg_sentence_words} words`} hint={d.avg_sentence_words > 25 ? 'Try shorter sentences' : 'Easy to follow'} tone={d.avg_sentence_words > 25 ? 'warn' : 'good'} />
          {d.spoken ? <Metric label="Talk time" value={clock(d.duration_s ?? 0)} hint={`${d.word_count} words`} /> : <Metric label="Length" value={`${d.word_count} words`} />}
        </div>
      )}
      {d?.repeated_words?.length ? <p className="mt-2 text-xs text-fg-subtle">Words you repeated a lot: {d.repeated_words.map((r) => `“${r.word}” ×${r.count}`).join(', ')}</p> : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><CheckCircle2 className="size-4 text-success" />What went well</div>
          <ul className="space-y-2.5 text-[13.5px] leading-relaxed">{ev.strengths.map((s) => <li key={s} className="flex gap-2.5"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-success" />{s}</li>)}</ul>
        </Card>
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Target className="size-4 text-brand dark:text-violet-300" />Skills</div>
          <div className="space-y-3">
            {ev.dimensions.map((x) => (
              <div key={x.name} title={x.comment}>
                <div className="flex items-center justify-between gap-2"><div className="min-w-0 flex-1"><DimBar name={DIM_LABEL[x.name] ?? x.name} score={x.score} /></div>
                  {prevDim[x.name] != null && x.score !== prevDim[x.name] && <span className={cn('text-[11px] font-medium', x.score > prevDim[x.name] ? 'text-success' : 'text-danger')}>{x.score > prevDim[x.name] ? '+' : ''}{x.score - prevDim[x.name]}</span>}
                </div>
                <p className="mt-1 text-[11.5px] text-fg-muted">{x.comment}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Lightbulb className="size-4 text-amber-500" />What to improve<Link to="/communication/phrasebook" className="ml-auto text-xs font-normal text-fg-subtle hover:text-fg">Saved to your phrasebook →</Link></div>
        <div className="space-y-3">
          {ev.improvements.map((im) => (
            <div key={im.issue} className="rounded-xl border border-line bg-surface-2/50 p-3.5">
              <div className="text-[13.5px] font-medium">{im.issue}</div>
              <div className="mt-2 flex gap-2 text-[13px] text-fg-muted"><MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-brand dark:text-violet-300" /><span><span className="text-fg-subtle">Say this instead: </span>“{im.instead}”</span></div>
            </div>
          ))}
        </div>
      </Card>

      <div className={cn('mt-4 grid gap-4', ev.structure.length > 0 && ev.grammar.length > 0 && 'lg:grid-cols-2')}>
        {ev.grammar.length > 0 && (
          <Card className="p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><SpellCheck className="size-4 text-fg-muted" />Grammar & word choice</div>
            <ul className="space-y-2.5 text-[13px]">
              {ev.grammar.map((g) => (
                <li key={g.said} className="rounded-lg bg-surface-2/60 px-3 py-2">
                  <div className="text-fg-subtle line-through decoration-danger/60">{g.said}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-fg"><ArrowRight className="size-3 text-success" />{g.better}</div>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {ev.structure.length > 0 && (
          <Card className="p-5">
            <div className="mb-3 text-sm font-semibold">Structure check</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {ev.structure.map((s) => (
                <div key={s.part} className={cn('rounded-xl border px-3 py-2.5', s.present ? 'border-success/30 bg-success/[0.06]' : 'border-danger/30 bg-danger/[0.06]')}>
                  <div className="flex items-center gap-1.5 text-[13px] font-medium">{s.present ? <CheckCircle2 className="size-3.5 text-success" /> : <XCircle className="size-3.5 text-danger" />}{s.part}</div>
                  {s.note && <div className="mt-0.5 text-[11.5px] text-fg-muted">{s.note}</div>}
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {ev.polished_md && (
        <Card className="mt-4 border-brand/25 bg-brand/[0.03] p-5">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-brand dark:text-violet-300" />A polished version, in your words
            <span className="ml-auto flex gap-1.5">
              <Button size="xs" variant="secondary" onClick={() => (tts.speaking ? tts.stop() : tts.speak(ev.polished_md.replace(/[*_#>`]/g, '')))}>{tts.speaking ? <VolumeX /> : <Volume2 />}{tts.speaking ? 'Stop' : 'Listen'}</Button>
              {a.exercise !== 'roleplay' && <Button size="xs" variant="subtle" onClick={() => nav(`/communication/${a.exercise}?retry=${a.id}&shadow=1`)}><Mic />Shadow it</Button>}
            </span>
          </div>
          <Markdown>{ev.polished_md}</Markdown>
        </Card>
      )}

      {ev.next_tip && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-4 text-[13.5px]">
          <Target className="mt-0.5 size-4 shrink-0 text-amber-500" /><span><b>Next time, focus on:</b> {ev.next_tip}</span>
        </div>
      )}

      <Card className="mt-4 p-5">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <div className="text-sm font-semibold">{a.turns ? 'Conversation' : 'Your transcript'}</div>
          {!a.turns && <TranscriptLegend />}
          <Button size="xs" variant="ghost" className="ml-auto" onClick={() => setShowT((x) => !x)}><ChevronDown className={cn('transition-transform', showT && 'rotate-180')} />{showT ? 'Collapse' : 'Expand'}</Button>
        </div>
        <div className={cn('relative space-y-2 text-[14px] leading-relaxed text-fg-muted', !showT && 'max-h-40 overflow-hidden')}>
          {a.turns ? a.turns.map((t, i) => <p key={i}><b className="text-fg">{t.role === 'user' ? 'You' : a.prompt.persona || 'Them'}:</b> {t.role === 'user' ? <HighlightedTranscript text={t.text} /> : t.text}</p>)
            : <p className="whitespace-pre-wrap"><HighlightedTranscript text={a.transcript ?? ''} repeated={(d?.repeated_words ?? []).map((r) => r.word)} /></p>}
          {!showT && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-surface to-transparent" />}
        </div>
      </Card>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button variant="primary" onClick={() => nav(`/communication/${a.exercise}?retry=${a.id}`)}><RotateCcw />Try the same prompt again</Button>
        <Button onClick={() => nav(`/communication/${a.exercise}`)}><RefreshCw />New prompt</Button>
      </div>
    </div>
  )
}
