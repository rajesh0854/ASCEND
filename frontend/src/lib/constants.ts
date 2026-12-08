import {
  Binary, Brain, Cloud, Code2, Database, Layers, Network, Sparkles, Users, type LucideIcon,
} from 'lucide-react'
import type { HireSignal } from './types'

export const TRACK_ICONS: Record<string, LucideIcon> = {
  code: Code2, brain: Brain, network: Network, sparkles: Sparkles, cloud: Cloud, layers: Layers, database: Database,
  binary: Binary, users: Users,
}

/** Static class strings so Tailwind can see them. */
export const TRACK_COLORS: Record<string, { text: string; bg: string; ring: string; grad: string; hex: string }> = {
  sky: { text: 'text-sky-500 dark:text-sky-400', bg: 'bg-sky-500/10', ring: 'ring-sky-500/30', grad: 'from-sky-500/20', hex: '#0ea5e9' },
  emerald: { text: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-500/10', ring: 'ring-emerald-500/30', grad: 'from-emerald-500/20', hex: '#10b981' },
  amber: { text: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-500/10', ring: 'ring-amber-500/30', grad: 'from-amber-500/20', hex: '#f59e0b' },
  violet: { text: 'text-violet-500 dark:text-violet-400', bg: 'bg-violet-500/10', ring: 'ring-violet-500/30', grad: 'from-violet-500/20', hex: '#8b5cf6' },
  cyan: { text: 'text-cyan-500 dark:text-cyan-400', bg: 'bg-cyan-500/10', ring: 'ring-cyan-500/30', grad: 'from-cyan-500/20', hex: '#06b6d4' },
  rose: { text: 'text-rose-500 dark:text-rose-400', bg: 'bg-rose-500/10', ring: 'ring-rose-500/30', grad: 'from-rose-500/20', hex: '#f43f5e' },
  lime: { text: 'text-lime-600 dark:text-lime-400', bg: 'bg-lime-500/10', ring: 'ring-lime-500/30', grad: 'from-lime-500/20', hex: '#84cc16' },
  orange: { text: 'text-orange-500 dark:text-orange-400', bg: 'bg-orange-500/10', ring: 'ring-orange-500/30', grad: 'from-orange-500/20', hex: '#f97316' },
  pink: { text: 'text-pink-500 dark:text-pink-400', bg: 'bg-pink-500/10', ring: 'ring-pink-500/30', grad: 'from-pink-500/20', hex: '#ec4899' },
}
export const trackColor = (c: string) => TRACK_COLORS[c] ?? TRACK_COLORS.violet

export const QTYPE_LABEL: Record<string, string> = {
  conceptual: 'Conceptual', experience: 'Experience', scenario: 'Scenario', system_design: 'System design',
  coding: 'Coding', debugging: 'Debugging', behavioral: 'Behavioral',
}

export const DIFF_TONE = { easy: 'success', medium: 'warning', hard: 'danger' } as const

export const HIRE: Record<HireSignal, { label: string; tone: 'success' | 'warning' | 'danger' | 'brand'; blurb: string }> = {
  strong_hire: { label: 'Strong hire', tone: 'success', blurb: 'Above the bar across the board.' },
  hire: { label: 'Hire', tone: 'success', blurb: 'Meets the bar with clear strengths.' },
  lean_hire: { label: 'Lean hire', tone: 'warning', blurb: 'Close to the bar — a few gaps to close.' },
  lean_no_hire: { label: 'Lean no hire', tone: 'warning', blurb: 'Promising, but key gaps remain.' },
  no_hire: { label: 'Not yet', tone: 'danger', blurb: 'Below the bar today — the plan below fixes that.' },
}

export const TUTOR_MODES: { value: string; label: string; hint: string }[] = [
  { value: 'standard', label: 'Explain', hint: 'Clear, structured explanations' },
  { value: 'eli5', label: 'Simple', hint: 'Like I am new to this' },
  { value: 'deep', label: 'Deep dive', hint: 'Expert-level internals' },
  { value: 'socratic', label: 'Socratic', hint: 'Guides you with questions' },
  { value: 'quiz', label: 'Quiz me', hint: 'Interview-style questions' },
  { value: 'interviewer', label: 'Interviewer', hint: 'Practice conversation' },
]
