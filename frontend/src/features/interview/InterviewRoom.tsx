import { useQuery } from '@tanstack/react-query'
import {
  Captions, CaptionsOff, CheckCircle2, Keyboard, ChevronRight, Loader2, Mic, MicOff, PhoneOff, Play, RotateCcw, SkipForward, Square, Video, VideoOff, Volume2, VolumeX,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Logo } from '@/components/app/Logo'
import { VoiceViz } from '@/components/app/VoiceViz'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/input'
import { Tooltip } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { useRecorder } from '@/lib/audio/useRecorder'
import { useInterviewerVoice, useMicLevel } from '@/lib/audio/voice'
import { QTYPE_LABEL } from '@/lib/constants'
import { useMe, useStatus } from '@/lib/hooks'
import type { CurrentQuestion, Interview, Word } from '@/lib/types'
import { clock, cn } from '@/lib/utils'

const CodeEditor = lazy(() => import('@/components/app/CodeEditor'))

/* ---------------- tiles ---------------- */

function InterviewerTile({ speaking, thinking, className }: { speaking: boolean; thinking?: boolean; className?: string }) {
  return (
    <div className={cn('relative grid place-items-center overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(ellipse_at_top,#2a2350,#0d0d14_70%)]', className)}>
      <div className="relative grid place-items-center">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="absolute rounded-full border border-violet-400/30"
            style={{ width: 120 + i * 46, height: 120 + i * 46 }}
            animate={speaking ? { scale: [1, 1.12, 1], opacity: [0.55, 0.1, 0.55] } : { scale: 1, opacity: 0.18 }}
            transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.25 }} />
        ))}
        <motion.div className="relative size-28 rounded-full bg-[conic-gradient(from_180deg,#7c5cff,#22d3ee,#a78bfa,#7c5cff)] shadow-[0_0_60px_-6px_#7c5cff]"
          animate={{ rotate: 360, scale: speaking ? [1, 1.06, 0.98, 1.04, 1] : thinking ? [1, 0.96, 1] : 1 }}
          transition={{ rotate: { duration: 14, repeat: Infinity, ease: 'linear' }, scale: { duration: speaking ? 0.9 : 1.6, repeat: Infinity } }}>
          <div className="absolute inset-[5px] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff40,#14112a_65%)]" />
        </motion.div>
      </div>
      <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-black/50 px-2.5 py-1 text-xs text-white/90 backdrop-blur">
        {speaking ? <Volume2 className="size-3.5 text-violet-300" /> : <span className="size-1.5 rounded-full bg-emerald-400" />}Alex · AI interviewer
      </div>
      {thinking && <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg bg-black/50 px-2.5 py-1 text-xs text-white/80 backdrop-blur"><Loader2 className="size-3 animate-spin" />thinking</div>}
    </div>
  )
}

function SelfTile({ video, camOn, level, name, className }: { video: MediaStream | null; camOn: boolean; level: number; name: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (ref.current) ref.current.srcObject = video }, [video, camOn])
  const talking = level > 0.02
  return (
    <div className={cn('relative grid place-items-center overflow-hidden rounded-3xl border bg-[#101016] transition-shadow', talking ? 'border-emerald-400/60 shadow-[0_0_0_2px_rgba(52,211,153,0.35)]' : 'border-white/10', className)}>
      {camOn && video ? (
        <video ref={ref} autoPlay playsInline muted className="absolute inset-0 size-full -scale-x-100 object-cover" />
      ) : (
        <div className="grid size-24 place-items-center rounded-full bg-gradient-to-br from-violet-500/40 to-cyan-500/30 text-3xl font-semibold text-white">{name.slice(0, 1).toUpperCase()}</div>
      )}
      <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-black/50 px-2.5 py-1 text-xs text-white/90 backdrop-blur">
        <Mic className={cn('size-3.5', talking ? 'text-emerald-400' : 'text-white/60')} />{name} (you)
      </div>
    </div>
  )
}

/* ---------------- lobby ---------------- */

function Lobby({ iv, mic, cam, camOn, setCamOn, micError, onJoin, joining }: {
  iv: Interview; mic: MediaStream | null; cam: MediaStream | null; camOn: boolean; setCamOn: (v: boolean) => void; micError: string | null; onJoin: () => void; joining: boolean
}) {
  const { data: me } = useMe()
  const { data: status } = useStatus()
  const level = useMicLevel(mic)
  const test = useRecorder({ save: false })
  const [testText, setTestText] = useState('')
  const voice = true
  const sttState = status?.stt.state
  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div>
        <SelfTile video={cam} camOn={camOn} level={level} name={me?.name ?? 'You'} className="aspect-video w-full" />
        <div className="mt-4 flex items-center justify-center gap-3">
          <Tooltip content={camOn ? 'Turn camera off' : 'Turn camera on'}>
            <button onClick={() => setCamOn(!camOn)} className={cn('grid size-12 place-items-center rounded-full transition-colors', camOn ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-red-500/90 text-white')}>
              {camOn ? <Video className="size-5" /> : <VideoOff className="size-5" />}
            </button>
          </Tooltip>
          <div className={cn('flex h-12 items-center gap-3 rounded-full bg-white/10 px-4 text-white', !mic && 'bg-red-500/90')}>
            {mic ? <Mic className="size-5" /> : <MicOff className="size-5" />}
            <VoiceViz level={level} active={!!mic} bars={18} className="h-6 w-28" />
          </div>
        </div>
        <p className="mt-3 text-center text-xs text-white/50">Camera is a private self-view: nothing from it is recorded or leaves your browser.</p>
      </div>
      <div className="text-white">
        <Badge tone="brand" className="mb-3">Ready when you are</Badge>
        <h1 className="text-3xl font-semibold tracking-tight">{iv.title}</h1>
        <p className="mt-2 text-white/60">“Tell me about yourself”, then {iv.question_count - 1} questions with adaptive follow-ups · about {Math.round(iv.question_count * 4)} minutes</p>
        <ul className="mt-6 space-y-3 text-[14px] text-white/80">
          <li className="flex gap-3"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />Answer out loud as you would on a real call — think aloud, structure, give examples.</li>
          <li className="flex gap-3"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />Click <b>Start answer</b> when you begin and <b>Done</b> when finished. You can review the transcript before it's submitted.</li>
          <li className="flex gap-3"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />Scoring happens quietly in the background — the full debrief is ready when you finish.</li>
        </ul>
        <div className="mt-6 space-y-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm">
          <div className="flex items-center justify-between"><span className="text-white/60">Microphone</span>{mic ? <span className="text-emerald-400">Connected</span> : <span className="text-red-400">{micError ?? 'Not available'}</span>}</div>
          {voice && (
            <div className="flex items-center justify-between"><span className="text-white/60">Speech recognition</span>
              <span className={sttState === 'ready' ? 'text-emerald-400' : 'text-amber-400'}>{sttState === 'ready' ? 'Ready (on-device)' : sttState === 'loading' ? 'Loading model…' : sttState ?? '…'}</span>
            </div>
          )}
          {voice && sttState === 'ready' && mic && (
            <div className="border-t border-white/10 pt-3">
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" className="text-white/80 hover:bg-white/10 hover:text-white" disabled={test.state === 'starting' || test.state === 'finishing'}
                  onClick={async () => { if (test.state === 'recording') { const r = await test.stop(); setTestText(r?.text || '(nothing heard)') } else { setTestText(''); test.start(mic).catch(() => undefined) } }}>
                  {test.state === 'recording' ? <><Square className="fill-current" />Stop test</> : test.state === 'finishing' ? <><Loader2 className="animate-spin" />Transcribing</> : <><Mic />Test: say a sentence</>}
                </Button>
              </div>
              {(test.liveText || testText) && <p className="mt-2 text-[13px] italic text-white/70">“{testText || test.liveText}”</p>}
            </div>
          )}
        </div>
        <div className="mt-6 flex gap-3">
          <Button size="lg" variant="primary" onClick={onJoin} loading={joining} disabled={test.state !== 'idle'}><Play className="fill-current" />{iv.status === 'active' ? 'Rejoin interview' : 'Join interview'}</Button>
          <Link to="/interview"><Button size="lg" variant="ghost" className="text-white/70 hover:bg-white/10 hover:text-white">Back</Button></Link>
        </div>
      </div>
    </div>
  )
}

/* ---------------- room ---------------- */

type Phase = 'question' | 'answering' | 'review' | 'submitting'

export default function InterviewRoom() {
  const { id } = useParams()
  const nav = useNavigate()
  const { data: me } = useMe()
  const { data: status } = useStatus()
  const ivq = useQuery({ queryKey: ['interview', id], queryFn: () => api.get<Interview>(`/api/interviews/${id}`), refetchOnWindowFocus: false, staleTime: Infinity })
  const iv = ivq.data
  const [joined, setJoined] = useState(false)
  const [joining, setJoining] = useState(false)
  const [mic, setMic] = useState<MediaStream | null>(null)
  const [micError, setMicError] = useState<string | null>(null)
  const [cam, setCam] = useState<MediaStream | null>(null)
  const [camOn, setCamOn] = useState(true)
  const [captions, setCaptions] = useState(true)
  const [cur, setCur] = useState<CurrentQuestion | null>(null)
  const [phase, setPhase] = useState<Phase>('question')
  const [qStart, setQStart] = useState(Date.now())
  const [now, setNow] = useState(Date.now())
  const [text, setText] = useState('')
  const [code, setCode] = useState('')
  const [voiceMeta, setVoiceMeta] = useState<{ audio_id: string | null; duration: number; words: Word[] } | null>(null)
  const [endOpen, setEndOpen] = useState(false)
  const [voiceOn, setVoiceOn] = useState(true)
  const [answered, setAnswered] = useState(0)
  const [thinking, setThinking] = useState(false)
  const [typing, setTyping] = useState(false)
  const rec = useRecorder()
  const tts = useInterviewerVoice(voiceOn && (iv?.config.interviewer_voice ?? true))
  const idleLevel = useMicLevel(joined ? mic : null)
  const level = rec.state === 'recording' ? rec.level : idleLevel
  const sttReady = status?.stt.state === 'ready'
  const voiceMode = !typing && sttReady && !!mic

  // devices
  useEffect(() => {
    let alive = true
    navigator.mediaDevices?.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
      .then((s) => { if (alive) setMic(s); else s.getTracks().forEach((t) => t.stop()) })
      .catch((e) => setMicError(e.name === 'NotAllowedError' ? 'Permission denied' : 'Not found'))
    return () => { alive = false }
  }, [])
  useEffect(() => () => mic?.getTracks().forEach((t) => t.stop()), [mic])
  useEffect(() => {
    if (!camOn) { setCam(null); return }
    let s: MediaStream | null = null
    let alive = true
    navigator.mediaDevices?.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } })
      .then((st) => { if (alive) { s = st; setCam(st) } else st.getTracks().forEach((t) => t.stop()) })
      .catch(() => { setCamOn(false); toast.message('Camera unavailable — continuing without video') })
    return () => { alive = false; s?.getTracks().forEach((t) => t.stop()) }
  }, [camOn])

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])

  const ask = useCallback(async (q: CurrentQuestion, lead?: string) => {
    setCur(q)
    setPhase('question')
    setText('')
    setVoiceMeta(null)
    setCode(q.qtype === 'coding' ? '# Talk through your approach, then implement it here.\n\ndef solve():\n    pass\n' : '')
    setQStart(Date.now())
    await tts.speak(`${lead ? lead + ' ' : ''}${q.text}`)
  }, [tts])

  const join = async () => {
    setJoining(true)
    try {
      const r = await api.post<{ status: string; current: CurrentQuestion | null }>(`/api/interviews/${id}/start`)
      setJoined(true)
      if (!r.current) { await finish(); return }
      const first = (iv?.attempts?.length ?? 0) === 0
      setAnswered(iv?.attempts?.length ?? 0)
      ask(r.current, first ? `Hi${me?.name ? ' ' + me.name.split(' ')[0] : ''}, thanks for joining. Let's get started.` : 'Welcome back. Picking up where we left off.')
    } catch (e) { toast.error((e as Error).message) } finally { setJoining(false) }
  }

  const finish = async () => {
    tts.stop()
    rec.cancel()
    await api.post(`/api/interviews/${id}/end`).catch(() => undefined)
    nav(`/interview/${id}/report`, { replace: true })
  }

  const startAnswer = async () => {
    tts.stop()
    if (voiceMode) {
      try { await rec.start(mic!); setPhase('answering') } catch { /* toast shown */ }
    } else setPhase('answering')
  }

  const stopAnswer = async () => {
    const r = await rec.stop()
    if (r) { setText((t) => (t ? t + ' ' : '') + r.text); setVoiceMeta({ audio_id: r.audio_id, duration: r.elapsed, words: r.words }) }
    setPhase('review')
  }

  const submit = async (skipped = false) => {
    if (!cur) return
    setPhase('submitting')
    setThinking(true)
    try {
      const r = await api.post<{ next: CurrentQuestion | null; done: boolean }>(`/api/interviews/${id}/answer`, {
        answer_text: skipped ? '' : text.trim(), code: cur.qtype === 'coding' && !skipped ? code : null,
        audio_id: skipped ? null : voiceMeta?.audio_id ?? null, duration_s: skipped ? null : voiceMeta?.duration ?? (Date.now() - qStart) / 1000,
        words: skipped ? null : voiceMeta?.words ?? null, skipped,
      })
      setAnswered((a) => a + 1)
      setThinking(false)
      if (r.done || !r.next) {
        await tts.speak("That's all the questions I have. Thanks — I'll put your feedback together now.")
        nav(`/interview/${id}/report`, { replace: true })
        return
      }
      const lead = r.next.kind === 'followup' ? 'Let me follow up on that.' : skipped ? 'No problem, moving on.' : ['Thanks.', 'Got it, thank you.', 'Okay, next one.', 'Great, thanks.'][Math.floor(Math.random() * 4)]
      ask(r.next, lead)
    } catch (e) {
      setThinking(false)
      setPhase('review')
      toast.error((e as Error).message)
    }
  }

  if (ivq.isLoading || !iv) return <div className="grid min-h-dvh place-items-center bg-[#0a0a0f]"><Loader2 className="size-6 animate-spin text-white/60" /></div>
  if (iv.status === 'done' || iv.status === 'evaluating') return <Navigate to={`/interview/${id}/report`} replace />
  if (iv.status === 'abandoned') return <Navigate to="/interview" replace />

  const limit = iv.config.time_per_question_s ?? 240
  const elapsed = Math.max(0, Math.floor((now - qStart) / 1000))
  const over = elapsed > limit
  const coding = cur?.qtype === 'coding'
  const busy = rec.state === 'starting' || rec.state === 'finishing'

  return (
    <div className="dark flex min-h-dvh flex-col bg-[#0a0a0f] text-white">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/10 px-4">
        <Logo className="text-white" />
        <span className="hidden truncate text-sm text-white/60 sm:block">· {iv.title}</span>
        {joined && cur && (
          <div className="ml-auto flex items-center gap-2 text-sm">
            <Badge tone={cur.kind === 'followup' ? 'info' : 'neutral'} className="border-white/10 bg-white/10 text-white/80">{cur.kind === 'followup' ? 'Follow-up' : `Question ${cur.index} / ${cur.total}`}</Badge>
            <span className={cn('rounded-lg px-2 py-0.5 font-mono tabular-nums', over ? 'bg-amber-500/15 text-amber-300' : 'text-white/70')}>{clock(elapsed)} / {clock(limit)}</span>
          </div>
        )}
      </header>

      {!joined ? (
        <Lobby iv={iv} mic={mic} cam={cam} camOn={camOn} setCamOn={setCamOn} micError={micError} onJoin={join} joining={joining} />
      ) : (
        <>
          <div className="h-0.5 bg-white/5"><div className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all" style={{ width: `${(100 * answered) / Math.max(1, iv.question_count)}%` }} /></div>
          <main className={cn('mx-auto grid w-full max-w-[1500px] flex-1 gap-4 p-4', coding ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]' : '')}>
            <div className="flex min-h-0 flex-col gap-4">
              <div className={cn('grid gap-4', coding ? 'grid-cols-2' : 'sm:grid-cols-2')}>
                <InterviewerTile speaking={tts.speaking} thinking={thinking} className={coding ? 'aspect-[4/3]' : 'aspect-video'} />
                <SelfTile video={cam} camOn={camOn} level={level} name={me?.name ?? 'You'} className={coding ? 'aspect-[4/3]' : 'aspect-video'} />
              </div>

              <AnimatePresence mode="wait">
                {cur && (
                  <motion.div key={cur.text} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    className="rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wider text-white/45">
                      <span>{QTYPE_LABEL[cur.qtype as keyof typeof QTYPE_LABEL] ?? cur.qtype}</span>
                      {cur.difficulty && <span>· {cur.difficulty}</span>}
                    </div>
                    {captions ? <p className="text-lg font-medium leading-relaxed sm:text-xl">{cur.text}</p> : <p className="text-sm italic text-white/50">Question captions hidden — listen to the interviewer. Use repeat if needed.</p>}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* answer zone */}
              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                {phase === 'question' && (
                  <div className="flex flex-col items-center gap-3 py-2 text-center">
                    <Button size="lg" variant="primary" onClick={startAnswer} disabled={busy}>
                      {voiceMode ? <><Mic />Start answer</> : <><ChevronRight />Answer</>}
                    </Button>
                    <p className="text-xs text-white/45">{tts.speaking ? 'Interviewer is speaking — you can start anytime.' : voiceMode ? 'Take a breath, then click and speak. Thinking aloud counts.' : typing ? 'Typing mode — switch back to voice with the keyboard button below.' : 'Speech engine or mic unavailable — you will type your answer.'}</p>
                  </div>
                )}
                {phase === 'answering' && voiceMode && (
                  <div className="flex flex-col items-center gap-3">
                    <div className="flex items-center gap-4">
                      <span className="relative flex size-3"><span className="absolute inline-flex size-full animate-ping rounded-full bg-red-500 opacity-60" /><span className="relative inline-flex size-3 rounded-full bg-red-500" /></span>
                      <VoiceViz level={rec.level} active className="h-8 w-48" />
                      <span className="font-mono text-sm tabular-nums text-white/70">{clock(rec.elapsed)}</span>
                    </div>
                    <p className="min-h-12 w-full max-w-3xl text-center text-[15px] leading-relaxed text-white/80">{rec.liveText || <span className="text-white/40">Listening… captions appear a few seconds behind your speech.</span>}</p>
                    <Button variant="danger" onClick={stopAnswer} loading={rec.state === 'finishing'}><Square className="fill-current" />Done answering</Button>
                  </div>
                )}
                {(phase === 'review' || phase === 'submitting' || (phase === 'answering' && !voiceMode)) && (
                  <div>
                    {phase === 'review' && voiceMeta && <p className="mb-2 text-xs text-white/50">Here's what was transcribed. Fix any misheard technical terms, then submit.</p>}
                    <Textarea value={text} onChange={(e) => setText(e.target.value)} autoFocus={!voiceMeta} placeholder="Your answer…"
                      className="min-h-32 border-white/10 bg-black/30 text-white placeholder:text-white/30" />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-white/40">{text.trim().split(/\s+/).filter(Boolean).length} words</span>
                      <div className="flex gap-2">
                        {voiceMode && phase === 'review' && <Button variant="ghost" className="text-white/70 hover:bg-white/10 hover:text-white" onClick={() => { setText(''); setVoiceMeta(null); startAnswer() }}><RotateCcw />Re-record</Button>}
                        <Button variant="primary" onClick={() => submit(false)} loading={phase === 'submitting'} disabled={!text.trim() && !(coding && code.trim())}>Submit answer<ChevronRight /></Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {coding && (
              <div className="min-h-[420px]">
                <Suspense fallback={<div className="grid h-full place-items-center rounded-3xl border border-white/10"><Loader2 className="size-5 animate-spin" /></div>}>
                  <CodeEditor value={code} onChange={setCode} height="calc(100dvh - 11rem)" />
                </Suspense>
              </div>
            )}
          </main>

          <footer className="sticky bottom-0 flex shrink-0 items-center justify-center gap-2 border-t border-white/10 bg-[#0a0a0f]/90 px-4 py-3 backdrop-blur sm:gap-3">
            {[
              { tip: camOn ? 'Camera off' : 'Camera on', on: camOn, icon: camOn ? <Video /> : <VideoOff />, act: () => setCamOn(!camOn) },
              { tip: captions ? 'Hide question text' : 'Show question text', on: captions, icon: captions ? <Captions /> : <CaptionsOff />, act: () => setCaptions(!captions) },
              { tip: typing ? 'Answer by voice' : 'Type instead', on: !typing, icon: typing ? <Keyboard /> : <Mic />, act: () => { if (phase !== 'answering') setTyping(!typing) } },
              { tip: voiceOn ? 'Mute interviewer' : 'Unmute interviewer', on: voiceOn, icon: voiceOn ? <Volume2 /> : <VolumeX />, act: () => { if (voiceOn) tts.stop(); setVoiceOn(!voiceOn) } },
            ].map((b) => (
              <Tooltip key={b.tip} content={b.tip}>
                <button onClick={b.act} aria-label={b.tip} className={cn('grid size-11 place-items-center rounded-full transition-colors [&_svg]:size-5', b.on ? 'bg-white/10 hover:bg-white/15' : 'bg-red-500/90')}>{b.icon}</button>
              </Tooltip>
            ))}
            <Tooltip content="Repeat question">
              <button onClick={() => cur && tts.speak(cur.text)} disabled={!cur || rec.state === 'recording' || !voiceOn} aria-label="Repeat question" className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/15 disabled:opacity-40 [&_svg]:size-5"><RotateCcw /></button>
            </Tooltip>
            <Tooltip content="Skip question">
              <button onClick={() => { rec.cancel(); submit(true) }} disabled={phase === 'submitting'} aria-label="Skip question" className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/15 disabled:opacity-40 [&_svg]:size-5"><SkipForward /></button>
            </Tooltip>
            <Button variant="danger" className="ml-2 h-11 rounded-full px-5" onClick={() => setEndOpen(true)}><PhoneOff />End</Button>
          </footer>
        </>
      )}

      <Dialog open={endOpen} onOpenChange={setEndOpen} title="End the interview?" description={`You've answered ${answered} of ${iv.question_count}. Answers so far will be scored and you'll get a report.`}
        footer={<><Button variant="ghost" onClick={() => setEndOpen(false)}>Keep going</Button><Button variant="danger" onClick={finish}>End & see report</Button></>}>
        <span />
      </Dialog>
    </div>
  )
}
