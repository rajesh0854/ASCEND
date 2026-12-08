import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, CheckCircle2, ChevronLeft, ChevronRight, ListTodo, Search, Shuffle, Target } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/app/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Chip, EmptyState, Skeleton, Tooltip } from '@/components/ui/misc'
import { ScorePill } from '@/components/ui/score'
import { api } from '@/lib/api'
import { useMeta } from '@/lib/hooks'
import type { QuestionItem } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useSetPrepared } from './prepared'

type Page = { total: number; page: number; page_size: number; items: QuestionItem[]; facets: Record<string, Record<string, number>>; stats: { bank_total: number; attempted: number; bookmarked: number; prepared: number } }

export default function QuestionBank() {
  const [sp, setSp] = useSearchParams()
  const nav = useNavigate()
  const qc = useQueryClient()
  const { data: meta } = useMeta()
  const [q, setQ] = useState(sp.get('q') ?? '')
  const params = Object.fromEntries(sp.entries())
  const page = Number(params.page ?? 1)

  useEffect(() => {
    const t = setTimeout(() => setParam('q', q), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  function setParam(k: string, v: string | null) {
    const n = new URLSearchParams(sp)
    if (v) n.set(k, v); else n.delete(k)
    if (k !== 'page') n.delete('page')
    setSp(n, { replace: true })
  }

  const qs = new URLSearchParams({ page_size: '25', ...params }).toString()
  const { data, isLoading } = useQuery({ queryKey: ['questions', qs], queryFn: () => api.get<Page>(`/api/questions?${qs}`), placeholderData: keepPreviousData })
  const pages = data ? Math.ceil(data.total / data.page_size) : 1
  const f = data?.facets

  const toggleBookmark = async (id: number) => {
    await api.post(`/api/questions/${id}/bookmark`)
    qc.invalidateQueries({ queryKey: ['questions'] })
  }
  const random = async () => {
    const p = new URLSearchParams()
    if (params.category) p.set('category', params.category)
    const r = await api.get<{ id: number }>(`/api/questions/random?${p}`)
    nav(`/questions/${r.id}/answer`)
  }
  const view = params.view ?? 'todo'
  const setPrepared = useSetPrepared()
  const activeFilters = ['category', 'q'].filter((k) => params[k])

  return (
    <div>
      <PageHeader
        eyebrow="Question bank"
        title="Real questions from real interviews"
        description="Answer any question by speaking or typing, and the AI tells you what was good, what to improve and what you missed."
        actions={<Button size="lg" variant="primary" onClick={random}><Shuffle />Random question{params.category && meta ? ` · ${meta.categories[params.category]}` : ''}</Button>}
      />

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface-2 p-1 sm:inline-flex">
        {([['todo', 'To prepare', (data?.stats.bank_total ?? 0) - (data?.stats.prepared ?? 0)], ['prepared', 'Prepared', data?.stats.prepared], ['bookmarked', 'Bookmarked', data?.stats.bookmarked]] as const).map(([k, l, n]) => (
          <button key={k} onClick={() => setParam('view', k === 'todo' ? null : k)}
            className={cn('flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-[13.5px] font-medium transition-all', view === k ? 'bg-surface text-fg shadow-card' : 'text-fg-muted hover:text-fg')}>
            {k === 'prepared' ? <CheckCircle2 className="size-4" /> : k === 'bookmarked' ? <Bookmark className="size-4" /> : <ListTodo className="size-4" />}{l}
            <span className="rounded-full bg-surface-3 px-1.5 text-[11px] tabular-nums text-fg-subtle">{n ?? '—'}</span>
          </button>
        ))}
      </div>

      <Card className="mb-5 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions — e.g. “LoRA”, “Kubernetes”, “hallucination”" className="h-11 pl-10" />
        </div>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          <Chip active={!params.category} onClick={() => setParam('category', null)}>All</Chip>
          {meta && Object.entries(meta.categories).map(([k, v]) => (
            <Chip key={k} active={params.category === k} onClick={() => setParam('category', params.category === k ? null : k)}>
              {v}<span className="tabular-nums text-fg-subtle">{f?.category?.[k] ?? 0}</span>
            </Chip>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {activeFilters.length > 0 && <Button size="xs" variant="ghost" onClick={() => { setQ(''); setSp({}, { replace: true }) }}>Clear filters</Button>}
          <span className="ml-auto text-xs text-fg-subtle">{data?.total.toLocaleString() ?? '…'} results</span>
        </div>
      </Card>

      {isLoading && <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>}
      {data && data.items.length === 0 && (view === 'prepared' ? <EmptyState icon={<CheckCircle2 />} title="Nothing marked prepared yet" description="When you're confident with a question, tap the tick to move it here and keep your list fresh." /> : <EmptyState icon={<Search />} title="No questions match" description="Try a different search or clear some filters." />)}
      <div className="space-y-2.5">
        {data?.items.map((x) => (
          <Card key={x.id} className="group flex flex-col gap-3 p-4 transition-colors hover:border-line-strong sm:flex-row sm:items-center sm:p-5">
            <div className="min-w-0 flex-1">
              <Link to={`/questions/${x.id}`} className="text-[14.5px] leading-relaxed hover:text-brand">{x.text}</Link>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="neutral">{meta?.categories[x.category] ?? x.category}</Badge>
                {x.topics.slice(0, 1).map((t) => <Badge key={t.id} tone="muted">{t.title}</Badge>)}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
              {x.attempts === 0 && view === 'todo' && <Badge tone="brand">New</Badge>}
              {x.attempts > 0 && <span className="text-xs text-fg-subtle">{x.attempts}×</span>}
              {x.attempts > 0 && <ScorePill score={x.best_score} />}
              <button onClick={() => toggleBookmark(x.id)} className={cn('rounded-lg p-2 transition-colors hover:bg-surface-2', x.bookmarked ? 'text-amber-500' : 'text-fg-subtle')} aria-label="Bookmark">
                <Bookmark className={cn('size-4', x.bookmarked && 'fill-current')} />
              </button>
              <Tooltip content={x.prepared ? 'Move back to To prepare' : 'Mark as prepared and hide it'}>
                <button onClick={() => setPrepared(x.id, !x.prepared)} aria-label={x.prepared ? 'Unmark prepared' : 'Mark prepared'}
                  className={cn('rounded-lg p-2 transition-colors hover:bg-surface-2', x.prepared ? 'text-success' : 'text-fg-subtle hover:text-success')}>
                  <CheckCircle2 className="size-4" />
                </button>
              </Tooltip>
              <Button size="sm" variant="subtle" onClick={() => nav(`/questions/${x.id}/answer`)}><Target />Answer</Button>
            </div>
          </Card>
        ))}
      </div>
      {data && pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button size="sm" disabled={page <= 1} onClick={() => setParam('page', String(page - 1))}><ChevronLeft />Prev</Button>
          <span className="text-sm tabular-nums text-fg-muted">Page {page} of {pages}</span>
          <Button size="sm" disabled={page >= pages} onClick={() => setParam('page', String(page + 1))}>Next<ChevronRight /></Button>
        </div>
      )}
    </div>
  )
}
