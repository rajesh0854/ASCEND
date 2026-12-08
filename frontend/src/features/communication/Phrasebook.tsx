import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, BookOpenCheck, Check, RotateCcw, Trash2, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/app/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState, Segmented, Skeleton } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { useInterviewerVoice } from '@/lib/audio/voice'
import type { CommPhrase } from '@/lib/types'
import { relTime } from '@/lib/utils'

export default function Phrasebook() {
  const qc = useQueryClient()
  const [view, setView] = useState<'learn' | 'learned'>('learn')
  const tts = useInterviewerVoice(true)
  const q = useQuery({ queryKey: ['comm-phrases', view], queryFn: () => api.get<CommPhrase[]>(`/api/comm/phrases?learned=${view === 'learned'}`) })
  const refresh = () => qc.invalidateQueries({ queryKey: ['comm-phrases'] })
  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/communication" className="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"><ArrowLeft className="size-4" />Communication</Link>
      <PageHeader eyebrow="Communication" title="Phrasebook"
        description="Every “say this instead” and grammar fix from your sessions. Read them aloud, then mark the ones you’ve made your own."
        actions={<Segmented value={view} onChange={setView} options={[{ value: 'learn', label: 'To learn' }, { value: 'learned', label: 'Learned' }]} />} />
      {q.isLoading && <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>}
      {q.data?.length === 0 && <EmptyState icon={<BookOpenCheck />} title={view === 'learn' ? 'Nothing to learn yet' : 'Nothing marked learned yet'} description="Finish a speaking session and the coach’s suggestions appear here." />}
      <div className="space-y-2.5">
        {q.data?.map((p) => (
          <Card key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <Badge tone={p.kind === 'grammar' ? 'warning' : 'brand'} className="mb-1.5">{p.kind === 'grammar' ? 'Grammar' : 'Better phrasing'}</Badge>
              {p.said && <div className={p.kind === 'grammar' ? 'text-[13px] text-fg-subtle line-through decoration-danger/50' : 'text-[12.5px] text-fg-subtle'}>{p.said}</div>}
              <div className="mt-0.5 text-[14.5px] leading-relaxed">“{p.better}”</div>
              <div className="mt-1 text-[11px] text-fg-subtle">{relTime(p.created_at)}{p.attempt_id && <> · <Link className="hover:text-fg" to={`/communication/session/${p.attempt_id}`}>from this session</Link></>}</div>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button size="icon-sm" variant="ghost" aria-label="Listen" onClick={() => tts.speak(p.better)}><Volume2 /></Button>
              <Button size="sm" variant={p.learned ? 'ghost' : 'subtle'} onClick={async () => { await api.patch(`/api/comm/phrases/${p.id}`, { learned: !p.learned }); refresh() }}>
                {p.learned ? <><RotateCcw />Learn again</> : <><Check />Learned</>}
              </Button>
              <Button size="icon-sm" variant="ghost" aria-label="Delete" onClick={async () => { await api.del(`/api/comm/phrases/${p.id}`); refresh() }}><Trash2 /></Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
