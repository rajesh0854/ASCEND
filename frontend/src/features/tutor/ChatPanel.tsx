import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUp, Check, Copy, Loader2, Mic, NotebookPen, RefreshCw, Sparkles, Square } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Markdown } from '@/components/app/Markdown'
import { Tooltip } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { useRecorder } from '@/lib/audio/useRecorder'
import { TUTOR_MODES } from '@/lib/constants'
import { useStatus } from '@/lib/hooks'
import type { ChatMessage, ChatThread } from '@/lib/types'
import { cn } from '@/lib/utils'
import { SuggestionList, useSuggestions } from './Suggestions'

type Msg = Pick<ChatMessage, 'role' | 'content'> & { id: number | string }
type Reply = { user_message: ChatMessage; reply: ChatMessage; title: string }

const STARTERS = [
  { title: 'Explain RAG', text: 'Explain RAG like I am new to it, then show how it works in production' },
  { title: 'Fine-tuning vs RAG', text: 'What is the difference between fine-tuning and RAG? When do I pick each?' },
  { title: 'How transformers work', text: 'Walk me through how a transformer processes one token' },
  { title: 'Evaluate an LLM app', text: 'How would you design an evaluation pipeline for an LLM chatbot?' },
]
const FOLLOWUPS = [
  { label: 'Explain simpler', text: 'Explain that again more simply, with an everyday analogy.' },
  { label: 'Go deeper', text: 'Go one level deeper: internals, trade-offs and what interviewers probe on.' },
  { label: 'Give an example', text: 'Give me a concrete real-world example of this.' },
  { label: 'Quiz me', text: 'Quiz me on this with two interview-style questions, one at a time.' },
]

function Actions({ content, topicId, onRegenerate, canRegen }: { content: string; topicId?: string | null; onRegenerate: () => void; canRegen: boolean }) {
  const [copied, setCopied] = useState(false)
  const qc = useQueryClient()
  const btn = 'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg'
  return (
    <div className="mt-3 flex flex-wrap items-center gap-0.5 border-t border-line pt-2">
      <button className={btn} onClick={() => { navigator.clipboard.writeText(content); setCopied(true); setTimeout(() => setCopied(false), 1200) }}>
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{copied ? 'Copied' : 'Copy'}
      </button>
      <button className={btn} onClick={async () => {
        const title = content.replace(/[#*`>]/g, '').trim().split('\n')[0].slice(0, 70) || 'Tutor note'
        await api.post('/api/notes', { title, content_md: content, tags: ['tutor'], topic_id: topicId ?? null })
        qc.invalidateQueries({ queryKey: ['notes'] })
        toast.success('Saved to notes')
      }}><NotebookPen className="size-3.5" />Save to notes</button>
      {canRegen && <button className={btn} onClick={onRegenerate}><RefreshCw className="size-3.5" />Regenerate</button>}
    </div>
  )
}

function Thinking() {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="mb-3 flex items-center gap-2 text-[13px] text-fg-muted"><Sparkles className="size-4 animate-pulse text-brand dark:text-violet-300" />Thinking it through…</div>
      <div className="space-y-2">{[92, 80, 86, 55].map((w, i) => <div key={i} className="h-3 animate-pulse rounded-full bg-surface-3" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />)}</div>
    </motion.div>
  )
}

export function ChatPanel({ threadId, onThread, defaults, className }: {
  threadId: number | null
  onThread?: (t: ChatThread) => void
  defaults?: { mode?: string; topic_id?: string | null; question_id?: number | null; prompt?: string | null }
  className?: string
}) {
  const qc = useQueryClient()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [mode, setMode] = useState(defaults?.mode ?? 'standard')
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const lastAnswer = useRef<HTMLDivElement>(null)
  const { data: status } = useStatus()
  const rec = useRecorder({ save: false })
  const sttReady = status?.stt.state === 'ready'
  const sugg = useSuggestions()

  const thread = useQuery({ queryKey: ['thread', threadId], queryFn: () => api.get<ChatThread>(`/api/tutor/threads/${threadId}`), enabled: !!threadId })
  useEffect(() => {
    if (!threadId) { setMsgs([]); return }
    if (thread.data && !busy) { setMsgs(thread.data.messages ?? []); setMode(thread.data.mode) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thread.data, threadId])

  // Scroll so the start of a new answer is visible (not the bottom of a long one).
  const scrollTo = (where: 'bottom' | 'answer') => requestAnimationFrame(() => {
    const el = scroller.current
    if (!el) return
    if (where === 'answer' && lastAnswer.current) el.scrollTo({ top: lastAnswer.current.offsetTop - 16, behavior: 'smooth' })
    else el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  })
  useEffect(() => { if (thread.data && !busy) scrollTo('bottom') }, [thread.data]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (rec.state === 'recording') setInput(rec.liveText) }, [rec.liveText, rec.state])

  const autoSent = useRef(false)
  useEffect(() => {
    if (!threadId && defaults?.prompt && !autoSent.current) { autoSent.current = true; send(defaults.prompt) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const changeMode = async (m: string) => {
    setMode(m)
    if (threadId) await api.patch(`/api/tutor/threads/${threadId}`, { mode: m })
  }

  const post = async <T,>(path: string, body: unknown): Promise<T> => {
    abort.current = new AbortController()
    const res = await fetch(path, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: abort.current.signal })
    if (!res.ok) { let m = 'The tutor is unavailable right now'; try { m = (await res.json()).detail ?? m } catch { /* */ } throw new Error(m) }
    return res.json()
  }

  const send = async (text?: string) => {
    const content = (text ?? input).trim()
    if (!content || busy) return
    setInput('')
    setBusy(true)
    const tempId = `u${Date.now()}`
    setMsgs((m) => [...m, { id: tempId, role: 'user', content }])
    scrollTo('bottom')
    let tid = threadId
    try {
      if (!tid) {
        const t = await api.post<ChatThread>('/api/tutor/threads', { mode, topic_id: defaults?.topic_id ?? null, question_id: defaults?.question_id ?? null })
        tid = t.id
        onThread?.(t)
      }
      const r = await post<Reply>(`/api/tutor/threads/${tid}/messages`, { content })
      setMsgs((m) => [...m.filter((x) => x.id !== tempId), r.user_message, r.reply])
      scrollTo('answer')
    } catch (e) {
      setMsgs((m) => m.filter((x) => x.id !== tempId))
      setInput(content)
      if ((e as Error).name !== 'AbortError') toast.error((e as Error).message)
    } finally {
      setBusy(false)
      qc.invalidateQueries({ queryKey: ['threads'] })
      if (tid) qc.invalidateQueries({ queryKey: ['thread', tid] })
    }
  }

  const regenerate = async () => {
    if (!threadId || busy) return
    setBusy(true)
    const last = msgs[msgs.length - 1]
    setMsgs((m) => m.slice(0, -1))
    try {
      const r = await post<{ reply: ChatMessage }>(`/api/tutor/threads/${threadId}/regenerate`, {})
      setMsgs((m) => [...m, r.reply])
      scrollTo('answer')
    } catch (e) {
      setMsgs((m) => [...m, last])
      if ((e as Error).name !== 'AbortError') toast.error((e as Error).message)
    } finally { setBusy(false); qc.invalidateQueries({ queryKey: ['thread', threadId] }) }
  }

  const empty = msgs.length === 0 && !busy
  const lastModel = [...msgs].reverse().find((m) => m.role === 'model')

  return (
    <div className={cn('flex h-full min-h-0 flex-col', className)}>
      <div ref={scroller} className="relative flex-1 overflow-y-auto scrollbar-thin">
        {empty ? (
          <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col justify-center px-5 py-10">
            <div className="grid size-12 place-items-center rounded-2xl bg-brand-gradient text-white shadow-glow"><Sparkles className="size-6" /></div>
            <h2 className="mt-5 text-[26px] font-semibold tracking-tight">What do you want to learn?</h2>
            <p className="mt-1.5 text-[14.5px] text-fg-muted">Ask in your own words. Answers come with diagrams and code when they help; code stays folded until you open it.</p>
            {!!sugg.data?.length && (
              <div className="mt-7">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">Recommended from your interviews</div>
                <SuggestionList limit={3} />
              </div>
            )}
            <div className="mt-7 mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">Try asking</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {STARTERS.map((s) => (
                <button key={s.title} onClick={() => send(s.text)} className="rounded-xl border border-line bg-surface px-4 py-3 text-left transition-all hover:-translate-y-px hover:border-brand/40 hover:shadow-card">
                  <div className="text-[13.5px] font-medium">{s.title}</div>
                  <div className="mt-0.5 line-clamp-1 text-[12.5px] text-fg-subtle">{s.text}</div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[760px] space-y-5 px-4 py-6 sm:px-5">
            {msgs.map((m) => {
              const isLast = m === lastModel
              return m.role === 'user' ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-brand-gradient px-4 py-2.5 text-[14px] leading-relaxed text-white shadow-card">{m.content}</div>
                </div>
              ) : (
                <div key={m.id} ref={isLast ? lastAnswer : undefined}>
                  <div className="rounded-2xl border border-line bg-surface px-5 py-4 shadow-card sm:px-6 sm:py-5">
                    <Markdown className="text-[14.5px]">{m.content}</Markdown>
                    <Actions content={m.content} topicId={defaults?.topic_id} onRegenerate={regenerate} canRegen={isLast && !busy && !!threadId} />
                  </div>
                  {isLast && !busy && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {FOLLOWUPS.map((f) => (
                        <button key={f.label} onClick={() => send(f.text)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-[12.5px] text-fg-muted transition-colors hover:border-brand/40 hover:text-fg">{f.label}</button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
            {busy && <Thinking />}
          </div>
        )}
      </div>

      <div className="border-t border-line bg-bg/80 px-3 pb-3 pt-2 backdrop-blur">
        <div className="mx-auto w-full max-w-[760px]">
          <div className="mb-2 flex gap-1 overflow-x-auto scrollbar-none">
            {TUTOR_MODES.map((m) => (
              <Tooltip key={m.value} content={m.hint}>
                <button onClick={() => changeMode(m.value)}
                  className={cn('shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                    mode === m.value ? 'bg-brand/12 text-brand dark:bg-brand/20 dark:text-violet-200' : 'text-fg-subtle hover:bg-surface-2 hover:text-fg')}>{m.label}</button>
              </Tooltip>
            ))}
          </div>
          <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-2 shadow-card transition-colors focus-within:border-brand/50">
            <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
              placeholder={rec.state === 'recording' ? 'Listening…' : 'Ask anything… (Shift+Enter for a new line)'}
              className="max-h-44 min-h-9 flex-1 resize-none bg-transparent px-2 py-2 text-[14px] outline-none placeholder:text-fg-subtle field-sizing-content" />
            <Tooltip content={sttReady ? (rec.state === 'recording' ? 'Stop dictation' : 'Dictate') : 'Speech engine not ready'}>
              <button onClick={async () => { if (rec.state === 'recording') { const r = await rec.stop(); if (r?.text) setInput(r.text) } else rec.start().catch(() => undefined) }}
                disabled={!sttReady || rec.state === 'starting' || rec.state === 'finishing'} aria-label="Dictate"
                className={cn('grid size-9 shrink-0 place-items-center rounded-xl transition-colors disabled:opacity-40', rec.state === 'recording' ? 'bg-danger text-white' : 'text-fg-muted hover:bg-surface-2')}>
                {rec.state === 'finishing' ? <Loader2 className="size-4 animate-spin" /> : rec.state === 'recording' ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
              </button>
            </Tooltip>
            {busy ? (
              <button onClick={() => abort.current?.abort()} aria-label="Stop" className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-3 text-fg hover:bg-line"><Square className="size-3.5 fill-current" /></button>
            ) : (
              <button onClick={() => send()} disabled={!input.trim()} aria-label="Send" className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-gradient text-white shadow-glow transition-opacity disabled:opacity-40"><ArrowUp className="size-4" /></button>
            )}
          </div>
          <p className="mt-1.5 text-center text-[11px] text-fg-subtle">AI can make mistakes. Double-check important facts before an interview.</p>
        </div>
      </div>
    </div>
  )
}
