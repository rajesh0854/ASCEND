import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Bookmark, Bot, Target } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { ModelAnswer } from '@/components/app/EvaluationView'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/misc'
import { ScorePill } from '@/components/ui/score'
import { api } from '@/lib/api'
import { tutorLink } from '@/components/app/nav'
import { useMeta } from '@/lib/hooks'
import type { QuestionDetail as Q } from '@/lib/types'
import { cn, relTime } from '@/lib/utils'
import { PreparedButton } from './prepared'

export default function QuestionDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const qc = useQueryClient()
  const { data: meta } = useMeta()
  const { data: q, isLoading } = useQuery({ queryKey: ['question', id], queryFn: () => api.get<Q>(`/api/questions/${id}`) })
  if (isLoading || !q) return <div className="space-y-4"><Skeleton className="h-8 w-40" /><Skeleton className="h-40" /><Skeleton className="h-60" /></div>

  return (
    <div className="mx-auto max-w-4xl">
      <button onClick={() => nav(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"><ArrowLeft className="size-4" />Back</button>
      <Card className="p-6 sm:p-8">
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="brand">{meta?.categories[q.category] ?? q.category}</Badge>
          {q.topics.map((t) => <Badge key={t.id} tone="muted">{t.title}</Badge>)}
        </div>
        <h1 className="mt-4 text-xl font-medium leading-relaxed tracking-tight sm:text-2xl">{q.text}</h1>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => nav(`/questions/${q.id}/answer`)}><Target />Answer this</Button>
          <Button onClick={() => nav(tutorLink({ title: q.topics[0]?.title ?? 'this question', topicId: q.topics[0]?.id, questionId: q.id }))}><Bot />Learn with tutor</Button>
          <PreparedButton id={q.id} prepared={!!q.prepared} size="md" />
          <Button variant="ghost" onClick={async () => { await api.post(`/api/questions/${q.id}/bookmark`); qc.invalidateQueries({ queryKey: ['question', id] }) }}>
            <Bookmark className={cn(q.bookmarked && 'fill-current text-amber-500')} />{q.bookmarked ? 'Bookmarked' : 'Bookmark'}
          </Button>
        </div>
      </Card>

      <div className="mt-5"><ModelAnswer questionId={q.id} initial={q.model_answer_md} rubric={q.rubric} /></div>

      <h2 className="mb-3 mt-8 text-lg font-semibold tracking-tight">Your attempts</h2>
      {q.history.length === 0 ? (
        <p className="text-sm text-fg-muted">You haven’t answered this one yet.</p>
      ) : (
        <Card className="divide-y divide-line">
          {q.history.map((a) => (
            <Link key={a.id} to={a.interview_id ? `/interview/${a.interview_id}/report` : `/questions/${q.id}/answer?attempt=${a.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-surface-2/60">
              <ScorePill score={a.score} />
              <span className="flex-1 text-sm">{a.source === 'interview' ? 'Mock interview' : 'Drill'}{a.duration_s ? ' · spoken' : ' · typed'}</span>
              <span className="text-xs text-fg-subtle">{relTime(a.created_at)}</span>
            </Link>
          ))}
        </Card>
      )}
    </div>
  )
}
