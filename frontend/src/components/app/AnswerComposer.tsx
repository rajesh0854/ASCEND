import { Keyboard, Loader2, Mic, Send, Square } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { Segmented } from '@/components/ui/misc'
import { useRecorder } from '@/lib/audio/useRecorder'
import { useStatus } from '@/lib/hooks'
import type { Word } from '@/lib/types'
import { clock, cn } from '@/lib/utils'
import { VoiceViz } from './VoiceViz'

const CodeEditor = lazy(() => import('./CodeEditor'))

export type AnswerPayload = { answer_text: string; audio_id: string | null; duration_s: number | null; words: Word[] | null; code: string | null }

export function AnswerComposer({ coding, onSubmit, submitting }: { coding?: boolean; onSubmit: (p: AnswerPayload) => void; submitting?: boolean }) {
  const { data: status } = useStatus()
  const sttReady = status?.stt.state === 'ready'
  const [mode, setMode] = useState<'voice' | 'text'>(sttReady === false ? 'text' : 'voice')
  const [text, setText] = useState('')
  const [code, setCode] = useState(coding ? '# Explain your approach out loud or in the box, then code it here.\n\ndef solve():\n    pass\n' : '')
  const [voice, setVoice] = useState<{ audio_id: string | null; duration: number; words: Word[] } | null>(null)
  const rec = useRecorder()

  const stopRec = async () => {
    const r = await rec.stop()
    if (r) {
      setText((t) => (t ? t + ' ' : '') + r.text)
      setVoice({ audio_id: r.audio_id, duration: r.elapsed, words: r.words })
    }
  }

  const submit = () => onSubmit({
    answer_text: text.trim(), audio_id: voice?.audio_id ?? null, duration_s: voice ? voice.duration : null,
    words: voice?.words ?? null, code: coding ? code : null,
  })

  return (
    <div className="space-y-4">
      {coding && (
        <Suspense fallback={<div className="grid h-80 place-items-center rounded-2xl border border-line"><Loader2 className="size-5 animate-spin text-fg-subtle" /></div>}>
          <CodeEditor value={code} onChange={setCode} height={320} />
        </Suspense>
      )}
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <div className="mb-3 flex items-center justify-between gap-3">
          <Segmented size="sm" value={mode} onChange={setMode} options={[{ value: 'voice', label: <><Mic />Speak</> }, { value: 'text', label: <><Keyboard />Type</> }]} />
          {mode === 'voice' && !sttReady && <span className="text-xs text-warning">Speech engine {status?.stt.state ?? '…'} — you can type instead</span>}
        </div>

        {mode === 'voice' && (
          <div className="mb-3 flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong bg-surface-2/50 px-4 py-6">
            <div className="flex items-center gap-5">
              <button
                onClick={() => (rec.state === 'recording' ? stopRec() : rec.start().catch(() => setMode('text')))}
                disabled={rec.state === 'starting' || rec.state === 'finishing' || !sttReady}
                className={cn(
                  'relative grid size-16 place-items-center rounded-full text-white transition-transform active:scale-95 disabled:opacity-50',
                  rec.state === 'recording' ? 'bg-danger animate-pulse-ring' : 'bg-brand-gradient shadow-glow',
                )}
                aria-label={rec.state === 'recording' ? 'Stop recording' : 'Start recording'}
              >
                {rec.state === 'starting' || rec.state === 'finishing' ? <Loader2 className="size-6 animate-spin" /> : rec.state === 'recording' ? <Square className="size-6 fill-current" /> : <Mic className="size-7" />}
              </button>
              <div className="w-40 sm:w-56"><VoiceViz level={rec.level} active={rec.state === 'recording'} /></div>
              <div className="w-12 font-mono text-sm tabular-nums text-fg-muted">{clock(rec.elapsed)}</div>
            </div>
            <p className="text-center text-xs text-fg-subtle">
              {rec.state === 'recording' ? 'Listening… pause naturally — captions appear as you speak. Click stop when done.' : rec.state === 'finishing' ? 'Finishing transcription…' : 'Click the mic and answer as you would in the interview.'}
            </p>
            {rec.state !== 'idle' && rec.liveText && <p className="max-h-32 w-full overflow-y-auto text-center text-sm leading-relaxed text-fg-muted">{rec.liveText}</p>}
          </div>
        )}

        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={mode === 'voice' ? 'Your transcript appears here — edit it before submitting if the speech engine misheard a term.' : 'Type your answer as you would say it in the interview…'}
          className="min-h-36"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-fg-subtle">{text.trim().split(/\s+/).filter(Boolean).length} words</span>
          <Button variant="primary" onClick={submit} loading={submitting} disabled={rec.state !== 'idle' || (!text.trim() && !(coding && code.trim()))}>
            <Send />Submit for evaluation
          </Button>
        </div>
      </div>
    </div>
  )
}
