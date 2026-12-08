import {
  BarChart3, FileText, Home, Library, MessageSquareText, Mic2, NotebookPen, Settings, Video,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = { to: string; label: string; icon: LucideIcon; desc: string; short?: string }

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: '', items: [{ to: '/', label: 'Home', icon: Home, desc: 'Your progress at a glance' }] },
  {
    label: 'Prepare',
    items: [
      { to: '/interview', label: 'Mock Interview', short: 'Interview', icon: Video, desc: 'Realistic, AI-evaluated' },
      { to: '/questions', label: 'Question Bank', short: 'Questions', icon: Library, desc: '1,159 real questions' },
      { to: '/communication', label: 'Communication', short: 'Speak', icon: Mic2, desc: 'Speak clearly and confidently' },
    ],
  },
  {
    label: 'Learn',
    items: [
      { to: '/tutor', label: 'AI Tutor', short: 'Tutor', icon: MessageSquareText, desc: 'Learn any concept quickly' },
      { to: '/notes', label: 'Notes', icon: NotebookPen, desc: 'Your study notes' },
    ],
  },
  { label: 'Career', items: [{ to: '/resume', label: 'Resume Builder', short: 'Resume', icon: FileText, desc: 'Tailor your resume to each job' }] },
  { label: 'Insights', items: [{ to: '/analytics', label: 'Analytics', icon: BarChart3, desc: 'Progress & trends' }] },
]

export const SETTINGS_ITEM: NavItem = { to: '/settings', label: 'Settings', icon: Settings, desc: 'Profile & preferences' }
export const ALL_NAV = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS_ITEM]
export const NAV_BY_PATH = Object.fromEntries(ALL_NAV.map((n) => [n.to, n]))

/** Open a tutor chat that teaches a topic, optionally grounded in what was missed. */
export function tutorLink(opts: { topicId?: string | null; title: string; missed?: string[]; questionId?: number }) {
  const missed = (opts.missed ?? []).filter(Boolean).slice(0, 3)
  const prompt = `Teach me ${opts.title}.${missed.length ? ` In my practice I missed: ${missed.join('; ')}.` : ''} Start simple, then take it to interview depth, then quiz me with two questions.`
  const p = new URLSearchParams({ prompt })
  if (opts.topicId) p.set('topic', opts.topicId)
  if (opts.questionId) p.set('question', String(opts.questionId))
  return `/tutor?${p}`
}
