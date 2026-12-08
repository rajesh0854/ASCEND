import { useQuery } from '@tanstack/react-query'
import { Command } from 'cmdk'
import { Dialog as D } from 'radix-ui'
import { FileText, HelpCircle, Mic2, Plus, Search, Video } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '@/lib/api'
import type { QuestionItem } from '@/lib/types'
import { ALL_NAV } from './nav'

const item = 'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-fg-muted aria-selected:bg-surface-3 aria-selected:text-fg [&_svg]:size-4 [&_svg]:shrink-0'
const group = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-fg-subtle'

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const questions = useQuery({
    queryKey: ['cmd-q', q],
    queryFn: () => api.get<{ items: QuestionItem[] }>(`/api/questions?page_size=6&q=${encodeURIComponent(q)}`),
    enabled: open && q.trim().length > 2,
    staleTime: 30_000,
  })
  const go = (to: string) => { onOpenChange(false); setQ(''); nav(to) }

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <D.Content className="fixed left-1/2 top-[12vh] z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-surface shadow-pop animate-fade-in">
          <D.Title className="sr-only">Command palette</D.Title>
          <D.Description className="sr-only">Search pages and questions</D.Description>
          <Command shouldFilter={true} loop>
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 text-fg-subtle" />
              <Command.Input value={q} onValueChange={setQ} placeholder="Search questions and pages…" className="h-13 flex-1 bg-transparent py-4 text-[15px] outline-none placeholder:text-fg-subtle" />
            </div>
            <Command.List className="max-h-[60vh] overflow-y-auto p-2 scrollbar-thin">
              <Command.Empty className="py-10 text-center text-sm text-fg-subtle">No results.</Command.Empty>
              <Command.Group heading="Quick actions" className={group}>
                <Command.Item className={item} onSelect={() => go('/interview')}><Video />Start a mock interview</Command.Item>
                <Command.Item className={item} onSelect={() => go('/tutor?new=1')}><Plus />New tutor chat</Command.Item>
                <Command.Item className={item} onSelect={() => go('/communication')}><Mic2 />Practise speaking</Command.Item>
                <Command.Item className={item} onSelect={() => go('/resume')}><FileText />Tailor a resume</Command.Item>
              </Command.Group>
              <Command.Group heading="Pages" className={group}>
                {ALL_NAV.map((n) => (
                  <Command.Item key={n.to} value={`page ${n.label} ${n.desc}`} className={item} onSelect={() => go(n.to)}>
                    <n.icon />{n.label}<span className="ml-auto text-xs text-fg-subtle">{n.desc}</span>
                  </Command.Item>
                ))}
              </Command.Group>
              {(questions.data?.items.length ?? 0) > 0 && (
                <Command.Group heading="Questions" className={group} forceMount>
                  {questions.data!.items.map((x) => (
                    <Command.Item key={x.id} value={`question ${q} ${x.text}`} className={item} onSelect={() => go(`/questions/${x.id}`)}>
                      <HelpCircle /><span className="line-clamp-1">{x.text}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}
