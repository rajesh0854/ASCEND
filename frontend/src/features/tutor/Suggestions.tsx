import { useQuery } from '@tanstack/react-query'
import { ArrowRight, GraduationCap, Library, Video } from 'lucide-react'
import { useNavigate } from 'react-router'
import { tutorLink } from '@/components/app/nav'
import { Skeleton } from '@/components/ui/misc'
import { api } from '@/lib/api'
import type { TutorSuggestion } from '@/lib/types'
import { cn } from '@/lib/utils'

export function useSuggestions() {
  return useQuery({ queryKey: ['tutor-suggestions'], queryFn: () => api.get<TutorSuggestion[]>('/api/tutor/suggestions'), staleTime: 60_000 })
}

const ICON = { interview: Video, drill: Library, topic: GraduationCap }

/** "What to study next" cards; each opens a tutor chat that teaches the gap. */
export function SuggestionList({ limit = 4, emptyHint, compact, className }: { limit?: number; emptyHint?: string; compact?: boolean; className?: string }) {
  const nav = useNavigate()
  const { data, isLoading } = useSuggestions()
  if (isLoading) return <div className={cn('space-y-2', className)}>{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div>
  const items = (data ?? []).slice(0, limit)
  if (!items.length) return emptyHint ? <p className={cn('rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-fg-subtle', className)}>{emptyHint}</p> : null
  return (
    <div className={cn('space-y-2', className)}>
      {items.map((s) => {
        const Icon = ICON[s.source]
        return (
          <button key={(s.topic_id ?? '') + s.title} onClick={() => nav(tutorLink({ topicId: s.topic_id, title: s.title, missed: s.missed }))}
            className="group flex w-full items-start gap-3 rounded-xl border border-line bg-surface-2/50 px-3.5 py-3 text-left transition-all hover:border-brand/40 hover:bg-brand/[0.04]">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand dark:text-violet-300"><Icon className="size-4" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2 text-[13.5px] font-medium">
                <span className="truncate">{s.title}</span>
                {s.score != null && <span className={cn('shrink-0 rounded-md px-1.5 text-[11px] tabular-nums', s.score >= 60 ? 'bg-warning/10 text-warning' : 'bg-danger/10 text-danger')}>{s.score}</span>}
              </span>
              {!compact && <span className="mt-0.5 line-clamp-2 block text-[12.5px] text-fg-muted">{s.reason}</span>}
            </span>
            <span className="mt-1 flex shrink-0 items-center gap-1 text-[12px] font-medium text-brand opacity-70 transition-opacity group-hover:opacity-100 dark:text-violet-300">Learn<ArrowRight className="size-3.5" /></span>
          </button>
        )
      })}
    </div>
  )
}
