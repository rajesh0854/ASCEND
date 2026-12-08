import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Bot, Loader2, RotateCcw, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { AnswerComposer, type AnswerPayload } from '@/components/app/AnswerComposer'
import { EvaluationView } from '@/components/app/EvaluationView'
import { PreparedButton } from './prepared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { tutorLink } from '@/components/app/nav'
import type { Attempt, QuestionDetail } from '@/lib/types'

const EVAL_STEPS = ['Reading your answer', 'Checking it against the rubric', 'Scoring each dimension', 'Writing a stronger version']

export function useAttempt(id: number | null) {
  return useQuery({
    queryKey: ['attempt', id],
    queryFn: () => api.get<Attempt>(`/api/attempts/${id}`),
    enabled: !!id,
    refetchInterval: (q) => (q.state.data?.status === 'pending' ? 1200 : false),
  })
}

export function Evaluating() {
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI((x) => Math.min(EVAL_STEPS.length - 1, x + 1)), 2500); return () => clearInterval(t) }, [])
  return (
    <Card className="flex flex-col items-center gap-4 p-10 text-center">
      <div className="relative grid size-16 place-items-center">
        <div className="absolute inset-0 animate-ping rounded-full bg-brand/20" />
        <div className="relative grid size-14 place-items-center rounded-full bg-brand-gradient text-white"><Sparkles className="size-6" /></div>
      </div>
      <div>
        <div className="font-semibold">Evaluating your answer…</div>
        <motion.div key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-1 text-sm text-fg-muted">{EVAL_STEPS[i]}</motion.div>
      </div>
    </Card>
  )
}

export default function Drill() {
  const { id } = useParams()
  const [sp, setSp] = useSearchParams()
  const nav = useNavigate()
  const qc = useQueryClient()
  const attemptId = sp.get('attempt') ? Number(sp.get('attempt')) : null
  const [submitting, setSubmitting] = useState(false)
  const { data: q, isLoading } = useQuery({ queryKey: ['question', id], queryFn: () => api.get<QuestionDetail>(`/api/questions/${id}`) })
  const attempt = useAttempt(attemptId)

  useEffect(() => {
    if (attempt.data?.status === 'done') { qc.invalidateQueries({ queryKey: ['question', id] }); qc.invalidateQueries({ queryKey: ['dashboard'] }) }
  }, [attempt.data?.status, id, qc])

  const submit = async (p: AnswerPayload) => {
    setSubmitting(true)
    try {
      const a = await api.post<Attempt>('/api/attempts', { question_id: Number(id), ...p })
      setSp({ attempt: String(a.id) }, { replace: false })
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }
  const next = async () => {
    try { const r = await api.get<{ id: number }>(`/api/questions/random?exclude=${id}`); nav(`/questions/${r.id}/answer`) } catch (e) { toast.error((e as Error).message) }
  }

  if (isLoading || !q) return <div className="mx-auto max-w-4xl space-y-4"><Skeleton className="h-40" /><Skeleton className="h-72" /></div>
  const coding = q.qtype === 'coding'

  return (
    <div className="mx-auto max-w-4xl">
      <button onClick={() => nav(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"><ArrowLeft className="size-4" />Back</button>
      <Card className="relative mb-5 overflow-hidden p-6 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-brand/15 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="brand">Drill</Badge>
            {q.topics.slice(0, 2).map((t) => <Badge key={t.id} tone="muted">{t.title}</Badge>)}
          </div>
          <h1 className="mt-4 text-lg font-medium leading-relaxed sm:text-xl">{q.text}</h1>
          {q.qtype === 'experience' && <p className="mt-3 text-xs text-fg-subtle">Tip: answer with context → your role → architecture & decisions → measurable impact.</p>}
        </div>
      </Card>

      {!attemptId && <AnswerComposer coding={coding} onSubmit={submit} submitting={submitting} />}
      {attemptId && (attempt.isLoading || attempt.data?.status === 'pending') && <Evaluating />}
      {attempt.data?.status === 'error' && (
        <Card className="p-6 text-center">
          <p className="text-sm text-danger">{attempt.data.error}</p>
          <Button className="mt-4" onClick={async () => { await api.post(`/api/attempts/${attemptId}/retry`); attempt.refetch() }}><RotateCcw />Retry evaluation</Button>
        </Card>
      )}
      {attempt.data?.status === 'done' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <EvaluationView attempt={attempt.data} />
          {(attempt.data.score ?? 0) >= 80 && !q.prepared && (
            <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-success/30 bg-success/[0.06] px-4 py-3">
              <span className="flex-1 text-[13.5px]"><b>Strong answer.</b> <span className="text-fg-muted">Mark it prepared to hide it from your list and random picks.</span></span>
              <PreparedButton id={q.id} prepared={false} />
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => nav(tutorLink({ title: q.topics[0]?.title ?? 'this question', topicId: q.topics[0]?.id, questionId: q.id, missed: attempt.data?.evaluation?.missed_points }))}><Bot />Learn with tutor</Button>
            {((attempt.data.score ?? 0) < 80 || q.prepared) && <PreparedButton id={q.id} prepared={!!q.prepared} />}
            <Button onClick={() => setSp({}, { replace: false })}><RotateCcw />Try again</Button>
            <Button variant="primary" onClick={next}>Next random question<ArrowRight /></Button>
          </div>
        </motion.div>
      )}
      {submitting && <div className="mt-4 flex items-center gap-2 text-sm text-fg-muted"><Loader2 className="size-4 animate-spin" />Submitting…</div>}
    </div>
  )
}
