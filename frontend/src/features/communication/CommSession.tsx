import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, CalendarCheck, Keyboard, Lightbulb, Loader2, Mic, RefreshCw, RotateCcw, Send, Square, Users, Volume2, VolumeX } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { VoiceViz } from '@/components/app/VoiceViz'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { useRecorder } from '@/lib/audio/useRecorder'
import { useInterviewerVoice } from '@/lib/audio/voice'
import { useStatus } from '@/lib/hooks'
import type { CommAttempt, CommExercise, CommPrompt, CommTurn, Word } from '@/lib/types'
import { clock, cn } from '@/lib/utils'
import { EX_ICON, liveStats } from './shared'

type Phase = 'ready' | 'prep' | 'recording' | 'review' | 'submitting'

function LiveMeters({ text, elapsed, target, highlightFillers }: { text: string; elapsed: number; target: number; highlightFillers?: boolean }) {
  const st = liveStats(text, elapsed)
  const over = elapsed > target * 1.25
  return (
    <div className="grid w-full grid-cols-3 gap-2">
      <div className="rounded-xl border border-line bg-surface-2/60 px-3 py-2">
        <div className="text-[11px] text-fg-subtle">Time</div>
        <div className={cn('font-mono text-sm font-semibold tabular-nums', over && 'text-warning')}>{clock(elapsed)} <span className="font-normal text-fg-subtle">/ {clock(target)}</span></div>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3"><div className={cn('h-full rounded-full transition-all', over ? 'bg-warning' : 'bg-brand-gradient')} style={{ width: `${Math.min(100, (100 * elapsed) / target)}%` }} /></div>
      </div>
      <div className="rounded-xl border border-line bg-surface-2/60 px-3 py-2">
        <div className="text-[11px] text-fg-subtle">Pace</div>
        <div className={cn('text-sm font-semibold tabular-nums', st.wpm && (st.wpm < 110 || st.wpm > 175) ? 'text-warning' : '')}>{st.wpm || '—'} <span className="font-normal text-fg-subtle">wpm</span></div>
        <div className="mt-1 text-[10.5px] text-fg-subtle">aim for 130–160</div>
      </div>
      <div className={cn('rounded-xl border px-3 py-2 transition-colors', highlightFillers ? (st.fillers ? 'border-danger/40 bg-danger/10' : 'border-success/40 bg-success/10') : 'border-line bg-surface-2/60')}>
        <div className="text-[11px] text-fg-subtle">Filler words</div>
        <motion.div key={st.fillers} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className={cn('text-sm font-semibold tabular-nums', st.fillers ? 'text-danger' : 'text-success')}>{st.fillers}</motion.div>
        <div className="mt-1 text-[10.5px] text-fg-subtle">um, uh, basically…</div>
      </div>
    </div>
  )
}

function PromptCard({ ex, prompt, onNew, loadingNew, onSpeak, speaking }: { ex: CommExercise; prompt: CommPrompt; onNew?: () => void; loadingNew?: boolean; onSpeak: () => void; speaking: boolean }) {
  const Icon = EX_ICON[ex.id] ?? Mic
  return (
    <Card className="card-hero relative overflow-hidden p-6 sm:p-7">
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-brand-gradient text-white"><Icon className="size-4" /></span>
        <Badge tone="brand">{ex.title}</Badge>
        {prompt.audience && <Badge tone="neutral"><Users />{prompt.audience}</Badge>}
        <div className="ml-auto flex gap-1">
          <Button size="xs" variant="ghost" onClick={onSpeak} aria-label="Read aloud">{speaking ? <VolumeX /> : <Volume2 />}{speaking ? 'Stop' : 'Read aloud'}</Button>
          {onNew && <Button size="xs" variant="ghost" onClick={onNew} loading={loadingNew}><RefreshCw />New prompt</Button>}
        </div>
      </div>
      <h1 className="mt-4 text-xl font-medium leading-relaxed tracking-tight sm:text-[22px]">{prompt.text}</h1>
      {prompt.script && (
        <div className="mt-4 rounded-xl border border-brand/25 bg-brand/[0.04] p-4">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand dark:text-violet-300">Shadowing: say this polished version in your own rhythm</div>
          <p className="whitespace-pre-wrap text-[14px] leading-relaxed">{prompt.script}</p>
        </div>
      )}
      {prompt.tips?.length > 0 && (
        <ul className="mt-4 grid gap-1.5 sm:grid-cols-3">
          {prompt.tips.slice(0, 3).map((t) => <li key={t} className="flex gap-2 rounded-xl bg-surface-2/70 px-3 py-2 text-[12.5px] leading-snug text-fg-muted"><Lightbulb className="mt-0.5 size-3.5 shrink-0 text-amber-500" />{t}</li>)}
        </ul>
      )}
    </Card>
  )
}

/* ---------------- single-response exercises ---------------- */

function Monologue({ ex, prompt, parentId, sttReady, newPrompt, loadingNew }: { ex: CommExercise; prompt: CommPrompt; parentId: number | null; sttReady: boolean; newPrompt?: () => void; loadingNew?: boolean }) {
  const nav = useNavigate()
  const [phase, setPhase] = useState<Phase>('ready')
  const [typing, setTyping] = useState(!sttReady)
  const [text, setText] = useState('')
  const [voice, setVoice] = useState<{ audio_id: string | null; duration: number; words: Word[] } | null>(null)
  const [prepLeft, setPrepLeft] = useState(ex.prep_s)
  const rec = useRecorder()
  const tts = useInterviewerVoice(true)

  useEffect(() => { setPhase('ready'); setText(''); setVoice(null) }, [prompt.text])
  useEffect(() => { if (!sttReady) setTyping(true) }, [sttReady])
  useEffect(() => {
    if (phase !== 'prep') return
    if (prepLeft <= 0) { begin(); return }
    const t = setTimeout(() => setPrepLeft((p) => p - 1), 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, prepLeft])

  const begin = async () => {
    tts.stop()
    if (typing) { setPhase('review'); return }
    try { await rec.start(); setPhase('recording') } catch { setTyping(true); setPhase('review') }
  }
  const start = () => { tts.stop(); if (ex.prep_s && !typing) { setPrepLeft(ex.prep_s); setPhase('prep') } else begin() }
  const stop = async () => {
    const r = await rec.stop()
    if (r) { setText((t) => (t ? t + ' ' : '') + r.text); setVoice({ audio_id: r.audio_id, duration: r.elapsed, words: r.words }) }
    setPhase('review')
  }
  const submit = async () => {
    setPhase('submitting')
    try {
      const a = await api.post<CommAttempt>('/api/comm/attempts', {
        exercise: ex.id, prompt, transcript: text.trim(), audio_id: voice?.audio_id ?? null,
        duration_s: voice?.duration ?? null, words: voice?.words ?? null, parent_id: parentId,
      })
      nav(`/communication/session/${a.id}`)
    } catch (e) { toast.error((e as Error).message); setPhase('review') }
  }

  return (
    <div className="space-y-5">
      <PromptCard ex={ex} prompt={prompt} onNew={phase === 'ready' ? newPrompt : undefined} loadingNew={loadingNew}
        speaking={tts.speaking} onSpeak={() => (tts.speaking ? tts.stop() : tts.speak(prompt.text))} />

      <Card className="p-5 sm:p-6">
        <AnimatePresence mode="wait">
          {phase === 'ready' && (
            <motion.div key="ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4 py-4 text-center">
              <button onClick={start} className="grid size-20 place-items-center rounded-full bg-brand-gradient text-white shadow-glow transition-transform hover:scale-105 active:scale-95" aria-label="Start">
                {typing ? <Keyboard className="size-8" /> : <Mic className="size-8" />}
              </button>
              <div>
                <div className="font-semibold">{typing ? 'Type your response' : ex.prep_s ? `Take ${ex.prep_s}s to think, then speak` : 'Tap and start speaking'}</div>
                <div className="mt-1 text-[13px] text-fg-muted">Aim for about {ex.target_s} seconds. {typing ? '' : 'Captions, pace and filler words update live.'}</div>
              </div>
              <button onClick={() => setTyping(!typing)} disabled={!sttReady && typing} className="text-xs text-fg-subtle underline-offset-4 hover:text-fg hover:underline disabled:no-underline disabled:opacity-60">
                {typing ? (sttReady ? 'Speak instead' : 'Speech engine is loading, so typing for now') : 'Type instead'}
              </button>
            </motion.div>
          )}
          {phase === 'prep' && (
            <motion.div key="prep" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="text-xs font-medium uppercase tracking-[0.14em] text-fg-subtle">Think it through</div>
              <motion.div key={prepLeft} initial={{ scale: 1.2, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} className="text-6xl font-semibold tabular-nums tracking-tight">{prepLeft}</motion.div>
              <p className="text-[13px] text-fg-muted">Recording starts automatically.</p>
              <Button variant="primary" onClick={() => { setPrepLeft(0) }}>I’m ready, start now</Button>
            </motion.div>
          )}
          {phase === 'recording' && (
            <motion.div key="rec" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-4">
                <span className="relative flex size-3"><span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-60" /><span className="relative inline-flex size-3 rounded-full bg-red-500" /></span>
                <VoiceViz level={rec.level} active className="h-8 w-44 sm:w-64" />
              </div>
              <LiveMeters text={rec.liveText} elapsed={rec.elapsed} target={ex.target_s} highlightFillers={ex.id === 'filler_free'} />
              <p className="min-h-14 w-full text-center text-[15px] leading-relaxed text-fg-muted">{rec.liveText || <span className="text-fg-subtle">Listening… captions appear a few seconds behind your voice.</span>}</p>
              <Button variant="danger" size="lg" onClick={stop} loading={rec.state === 'finishing'}><Square className="fill-current" />Done</Button>
            </motion.div>
          )}
          {(phase === 'review' || phase === 'submitting') && (
            <motion.div key="review" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {voice && <p className="mb-2 text-xs text-fg-subtle">Here’s the transcript. Fix any words the speech engine misheard, then get feedback.</p>}
              <Textarea value={text} onChange={(e) => setText(e.target.value)} autoFocus={!voice} className="min-h-40" placeholder="Write your response as you would say it…" />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-fg-subtle">{text.trim().split(/\s+/).filter(Boolean).length} words{voice ? ` · ${clock(voice.duration)} spoken` : ''}</span>
                <div className="flex gap-2">
                  {!typing && <Button variant="ghost" onClick={() => { setText(''); setVoice(null); setPhase('ready') }}><RotateCcw />Re-record</Button>}
                  <Button variant="primary" onClick={submit} loading={phase === 'submitting'} disabled={!text.trim()}><Send />Get feedback</Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </div>
  )
}

/* ---------------- role-play ---------------- */

function RolePlay({ ex, prompt, parentId, sttReady, newPrompt, loadingNew }: { ex: CommExercise; prompt: CommPrompt; parentId: number | null; sttReady: boolean; newPrompt?: () => void; loadingNew?: boolean }) {
  const nav = useNavigate()
  const maxTurns = ex.turns ?? 4
  const [turns, setTurns] = useState<CommTurn[]>([])
  const [typing, setTyping] = useState(!sttReady)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [started, setStarted] = useState(false)
  const words = useRef<Word[]>([])
  const spoken = useRef(0)
  const rec = useRecorder({ save: false })
  const tts = useInterviewerVoice(true)
  const scroller = useRef<HTMLDivElement>(null)
  const userTurns = turns.filter((t) => t.role === 'user').length

  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }) }, [turns, rec.liveText])
  useEffect(() => { setTurns([]); setStarted(false); words.current = []; spoken.current = 0 }, [prompt.opening])

  const start = async () => {
    setStarted(true)
    setTurns([{ role: 'model', text: prompt.opening }])
    await tts.speak(prompt.opening)
  }
  const send = async (text: string) => {
    if (!text.trim()) return
    const next: CommTurn[] = [...turns, { role: 'user', text: text.trim() }]
    setTurns(next)
    setDraft('')
    if (next.filter((t) => t.role === 'user').length >= maxTurns) return
    setBusy(true)
    try {
      const r = await api.post<{ reply: string }>('/api/comm/roleplay/reply', { persona: prompt.persona, turns: next })
      setTurns((t) => [...t, { role: 'model', text: r.reply }])
      tts.speak(r.reply)
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  const speakTurn = async () => {
    if (rec.state === 'recording') {
      const r = await rec.stop()
      if (r?.text) {
        const off = spoken.current
        words.current.push(...r.words.map((w) => ({ ...w, start: w.start + off, end: w.end + off })))
        spoken.current += r.elapsed + 1
        send(r.text)
      } else toast.message('Didn’t catch that. Try again.')
    } else {
      tts.stop()
      rec.start().catch(() => setTyping(true))
    }
  }
  const finish = async () => {
    setBusy(true)
    try {
      const a = await api.post<CommAttempt>('/api/comm/attempts', {
        exercise: ex.id, prompt, turns, duration_s: spoken.current || null,
        words: words.current.length ? words.current : null, parent_id: parentId,
      })
      nav(`/communication/session/${a.id}`)
    } catch (e) { toast.error((e as Error).message); setBusy(false) }
  }

  return (
    <div className="space-y-5">
      <PromptCard ex={ex} prompt={{ ...prompt, text: `${prompt.text}` }} onNew={!started ? newPrompt : undefined} loadingNew={loadingNew}
        speaking={tts.speaking} onSpeak={() => (tts.speaking ? tts.stop() : tts.speak(turns.at(-1)?.text ?? prompt.opening))} />
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 text-sm">
          <span className="flex items-center gap-2 font-medium"><Users className="size-4 text-fg-subtle" />{prompt.persona}</span>
          <span className="text-xs tabular-nums text-fg-subtle">Your turns: {userTurns} / {maxTurns}</span>
        </div>
        <div ref={scroller} className="max-h-[48vh] min-h-48 space-y-3 overflow-y-auto p-5 scrollbar-thin">
          {!started && (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="max-w-md text-[13.5px] text-fg-muted">The character speaks first. Reply naturally, as you would on a real call. After {maxTurns} replies you get feedback on the whole conversation.</p>
              <Button variant="primary" size="lg" onClick={start}><Volume2 />Start conversation</Button>
            </div>
          )}
          {turns.map((t, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn('flex', t.role === 'user' && 'justify-end')}>
              <div className={cn('max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed', t.role === 'user' ? 'rounded-br-md bg-brand/12 dark:bg-brand/20' : 'rounded-bl-md border border-line bg-surface-2')}>{t.text}</div>
            </motion.div>
          ))}
          {rec.state === 'recording' && <div className="flex justify-end"><div className="max-w-[85%] rounded-2xl rounded-br-md border border-dashed border-brand/40 px-4 py-2.5 text-[14px] italic text-fg-muted">{rec.liveText || 'Listening…'}</div></div>}
          {busy && <div className="flex items-center gap-2 text-xs text-fg-subtle"><Loader2 className="size-3.5 animate-spin" />…</div>}
        </div>
        {started && (
          <div className="border-t border-line p-4">
            {userTurns >= maxTurns ? (
              <div className="flex flex-col items-center gap-2 text-center">
                <p className="text-[13px] text-fg-muted">Nice. That’s the conversation.</p>
                <Button variant="primary" onClick={finish} loading={busy}><Send />Get feedback</Button>
              </div>
            ) : typing ? (
              <div className="flex items-end gap-2">
                <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(draft) } }} placeholder="Your reply…" className="min-h-11 flex-1" rows={1} />
                <Button variant="primary" onClick={() => send(draft)} disabled={!draft.trim() || busy}><Send /></Button>
                {sttReady && <Button variant="ghost" size="icon" onClick={() => setTyping(false)} aria-label="Speak instead"><Mic /></Button>}
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3">
                <Button variant={rec.state === 'recording' ? 'danger' : 'primary'} size="lg" onClick={speakTurn} disabled={busy || tts.speaking || rec.state === 'starting' || rec.state === 'finishing'}
                  loading={rec.state === 'finishing'}>
                  {rec.state === 'recording' ? <><Square className="fill-current" />Done speaking</> : <><Mic />{tts.speaking ? 'They’re talking…' : 'Reply'}</>}
                </Button>
                {rec.state === 'recording' && <VoiceViz level={rec.level} active className="h-7 w-32" />}
                {rec.state === 'idle' && <Button variant="ghost" size="icon" onClick={() => setTyping(true)} aria-label="Type instead"><Keyboard /></Button>}
              </div>
            )}
            {userTurns > 0 && userTurns < maxTurns && <div className="mt-2 text-center"><button className="text-xs text-fg-subtle hover:text-fg" onClick={finish} disabled={busy}>End now and get feedback</button></div>}
          </div>
        )}
      </Card>
    </div>
  )
}

/* ---------------- page ---------------- */

export default function CommSession() {
  const { exercise = '' } = useParams()
  const [sp] = useSearchParams()
  const retryOf = sp.get('retry') ? Number(sp.get('retry')) : null
  const daily = sp.get('daily') === '1'
  const shadow = sp.get('shadow') === '1'
  const { data: status } = useStatus()
  const sttReady = status?.stt.state === 'ready'
  const exs = useQuery({ queryKey: ['comm-exercises'], queryFn: () => api.get<CommExercise[]>('/api/comm/exercises'), staleTime: Infinity })
  const prev = useQuery({ queryKey: ['comm-attempt', retryOf], queryFn: () => api.get<CommAttempt>(`/api/comm/attempts/${retryOf}`), enabled: !!retryOf })
  const [prompt, setPrompt] = useState<CommPrompt | null>(null)
  const [loading, setLoading] = useState(false)
  const ex = exs.data?.find((e) => e.id === exercise)

  const fetchPrompt = async () => {
    setLoading(true)
    try { setPrompt(await api.post<CommPrompt>('/api/comm/prompt', { exercise })) } catch (e) { toast.error((e as Error).message) } finally { setLoading(false) }
  }
  useEffect(() => {
    setPrompt(null)
    if (daily) {
      api.get<{ prompt: CommPrompt }>('/api/comm/daily').then((d) => setPrompt(d.prompt)).catch((e) => toast.error((e as Error).message))
    } else if (!retryOf) fetchPrompt()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryOf, exercise, daily])
  useEffect(() => {
    if (retryOf && prev.data) {
      const script = shadow ? (prev.data.evaluation?.polished_md ?? '').replace(/[*_#>`]/g, '').trim() : ''
      setPrompt({ ...prev.data.prompt, script: script || undefined })
    }
  }, [retryOf, prev.data, shadow])

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/communication" className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"><ArrowLeft className="size-4" />Communication</Link>
      {retryOf && <div className="mb-3"><Badge tone="info"><RotateCcw />{shadow ? 'Shadowing: we’ll compare with your first attempt' : 'Second attempt: same prompt, we’ll compare with last time'}</Badge></div>}
      {daily && <div className="mb-3"><Badge tone="brand"><CalendarCheck />Today’s challenge</Badge></div>}
      {!ex || !prompt ? (
        <div className="space-y-4"><Skeleton className="h-48" /><Skeleton className="h-56" /></div>
      ) : ex.id === 'roleplay' ? (
        <RolePlay ex={ex} prompt={prompt} parentId={retryOf} sttReady={sttReady} newPrompt={retryOf || daily ? undefined : fetchPrompt} loadingNew={loading} />
      ) : (
        <Monologue ex={ex} prompt={prompt} parentId={retryOf} sttReady={sttReady} newPrompt={retryOf || daily ? undefined : fetchPrompt} loadingNew={loading} />
      )}
    </div>
  )
}
