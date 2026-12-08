import { useQuery, useQueryClient } from '@tanstack/react-query'
import { MessagesSquare, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Pencil, Plus, Search, SquarePen, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { DropdownContent, DropdownItem, DropdownMenu, DropdownTrigger } from '@/components/ui/dropdown'
import { Input } from '@/components/ui/input'
import { Tooltip } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { TUTOR_MODES } from '@/lib/constants'
import type { ChatThread } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ChatPanel } from './ChatPanel'

function group(threads: ChatThread[]) {
  const now = new Date()
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const out: { label: string; items: ChatThread[] }[] = [{ label: 'Today', items: [] }, { label: 'This week', items: [] }, { label: 'Older', items: [] }]
  for (const t of threads) {
    const ts = new Date(t.updated_at.endsWith('Z') ? t.updated_at : t.updated_at + 'Z').getTime()
    out[ts >= day ? 0 : ts >= day - 6 * 864e5 ? 1 : 2].items.push(t)
  }
  return out.filter((g) => g.items.length)
}

function ThreadList({ activeId, onPick, onNew, onClose }: { activeId: number | null; onPick: (id: number) => void; onNew: () => void; onClose?: () => void }) {
  const qc = useQueryClient()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const { data } = useQuery({ queryKey: ['threads'], queryFn: () => api.get<ChatThread[]>('/api/tutor/threads') })
  const groups = useMemo(() => group((data ?? []).filter((t) => t.title.toLowerCase().includes(q.toLowerCase()))), [data, q])
  const rename = async (t: ChatThread) => {
    const title = prompt('Rename chat', t.title)?.trim()
    if (!title) return
    await api.patch(`/api/tutor/threads/${t.id}`, { title })
    qc.invalidateQueries({ queryKey: ['threads'] }); qc.invalidateQueries({ queryKey: ['thread', t.id] })
  }
  const remove = async (t: ChatThread) => {
    if (!confirm(`Delete “${t.title}”?`)) return
    await api.del(`/api/tutor/threads/${t.id}`)
    qc.invalidateQueries({ queryKey: ['threads'] })
    if (activeId === t.id) nav('/tutor')
  }
  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 p-3">
        <div className="flex gap-2">
          <Button variant="primary" className="flex-1" onClick={onNew}><Plus />New chat</Button>
          {onClose && <Tooltip content="Hide sidebar"><Button size="icon" variant="ghost" onClick={onClose} aria-label="Hide sidebar"><PanelLeftClose /></Button></Tooltip>}
        </div>
        <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" className="h-9 pl-8 text-[13px]" /></div>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-3 scrollbar-thin">
        {(data ?? []).length === 0 && <p className="px-3 py-8 text-center text-xs text-fg-subtle">Your conversations appear here.</p>}
        {groups.map((g) => (
          <div key={g.label} className="mb-3">
            <div className="px-3 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">{g.label}</div>
            {g.items.map((t) => (
              <div key={t.id} className={cn('group flex items-center rounded-xl transition-colors', activeId === t.id ? 'bg-surface-3' : 'hover:bg-surface-2')}>
                <button onClick={() => onPick(t.id)} className="min-w-0 flex-1 px-3 py-2 text-left">
                  <div className="truncate text-[13px] font-medium">{t.title}</div>
                  <div className="text-[11px] text-fg-subtle">{TUTOR_MODES.find((m) => m.value === t.mode)?.label}</div>
                </button>
                <DropdownMenu>
                  <DropdownTrigger asChild>
                    <button aria-label="Chat options" className="mr-1 grid size-7 place-items-center rounded-lg text-fg-subtle opacity-0 hover:bg-surface hover:text-fg group-hover:opacity-100 data-[state=open]:opacity-100"><MoreHorizontal className="size-4" /></button>
                  </DropdownTrigger>
                  <DropdownContent>
                    <DropdownItem onSelect={() => rename(t)}><Pencil className="size-4" />Rename</DropdownItem>
                    <DropdownItem danger onSelect={() => remove(t)}><Trash2 className="size-4" />Delete</DropdownItem>
                  </DropdownContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function TutorPage() {
  const { threadId } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const [listOpen, setListOpen] = useState(false)
  const [sideOpen, setSideOpenState] = useState(() => localStorage.getItem('ascend.tutor.sidebar') !== 'closed')
  const setSideOpen = (v: boolean) => { setSideOpenState(v); localStorage.setItem('ascend.tutor.sidebar', v ? 'open' : 'closed') }
  const id = threadId ? Number(threadId) : null
  const question = sp.get('question')
  // Keep the panel mounted when a brand-new chat gets its id, so the pending reply isn't lost.
  const [created, setCreated] = useState<{ id: number; key: string } | null>(null)
  const freshKey = `new-${sp.toString()}`
  const key = created && id === created.id ? created.key : id != null ? `t-${id}` : freshKey

  return (
    <div className="-mx-4 -mb-28 -mt-6 flex h-[calc(100dvh-3.5rem-4.5rem)] sm:-mx-6 lg:-mb-12 lg:h-[calc(100dvh-3.5rem)]">
      <aside className={cn('hidden shrink-0 overflow-hidden border-line bg-surface/40 transition-[width] duration-200 md:block', sideOpen ? 'w-72 border-r' : 'w-0')}>
        <div className="h-full w-72"><ThreadList activeId={id} onPick={(i) => nav(`/tutor/${i}`)} onNew={() => nav('/tutor')} onClose={() => setSideOpen(false)} /></div>
      </aside>
      <div className="relative min-w-0 flex-1">
        <Button size="icon-sm" variant="secondary" className="absolute left-3 top-3 z-10 md:hidden" onClick={() => setListOpen(true)} aria-label="Chats"><MessagesSquare /></Button>
        {!sideOpen && (
          <div className="absolute left-3 top-3 z-10 hidden gap-1 md:flex">
            <Tooltip content="Show sidebar" side="right"><Button size="icon-sm" variant="secondary" onClick={() => setSideOpen(true)} aria-label="Show sidebar"><PanelLeftOpen /></Button></Tooltip>
            <Tooltip content="New chat" side="right"><Button size="icon-sm" variant="secondary" onClick={() => nav('/tutor')} aria-label="New chat"><SquarePen /></Button></Tooltip>
          </div>
        )}
        <ChatPanel key={key} threadId={id}
          defaults={{ mode: sp.get('mode') ?? undefined, topic_id: sp.get('topic'), question_id: question ? Number(question) : null, prompt: sp.get('prompt') }}
          onThread={(t) => { setCreated({ id: t.id, key }); nav(`/tutor/${t.id}`, { replace: true }) }} />
      </div>
      <Dialog open={listOpen} onOpenChange={setListOpen} title="Conversations" className="h-[80dvh] p-0 pt-6">
        <div className="h-[calc(80dvh-5rem)]"><ThreadList activeId={id} onPick={(i) => { setListOpen(false); nav(`/tutor/${i}`) }} onNew={() => { setListOpen(false); nav('/tutor') }} /></div>
      </Dialog>
    </div>
  )
}
