import { BookUser, Brain, Drama, Lightbulb, Megaphone, MessagesSquare, Presentation, Zap, type LucideIcon } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'

export const EX_ICON: Record<string, LucideIcon> = {
  intro: BookUser, explain: Lightbulb, impromptu: Zap, star: Presentation, scenario: Brain, roleplay: Drama,
  filler_free: MessagesSquare, persuade: Megaphone,
}

export const DIM_LABEL: Record<string, string> = {
  clarity: 'Clarity', structure: 'Structure', conciseness: 'Conciseness', confidence: 'Confidence',
  language: 'Grammar & vocabulary', engagement: 'Tone & engagement', relevance: 'Relevance',
}

const FILLERS = ['um', 'uh', 'erm', 'er', 'hmm', 'ah', 'you know', 'i mean', 'basically', 'sort of', 'kind of', 'like i said']
const FILLER_RE = new RegExp(`(?<![a-z'])(${FILLERS.map((f) => f.replace(/ /g, '\\s+')).join('|')})(?![a-z'])`, 'gi')
const HEDGES = ['i think', 'i guess', 'maybe', 'probably', 'perhaps', 'i feel like', 'i believe', 'might', 'just', 'a little bit', 'hopefully', 'i suppose']

/** Live counts from the running caption text. */
export function liveStats(text: string, elapsed: number) {
  const words = (text.match(/[A-Za-z0-9']+/g) ?? []).length
  const fillers = (text.match(FILLER_RE) ?? []).length
  return { words, fillers, wpm: elapsed > 5 ? Math.round(words / (elapsed / 60)) : 0 }
}

/** Transcript with fillers, hedges and over-used words marked inline. */
export function HighlightedTranscript({ text, repeated = [] }: { text: string; repeated?: string[] }) {
  const phrases = [...FILLERS.map((f) => ({ f, k: 'filler' as const })), ...HEDGES.map((f) => ({ f, k: 'hedge' as const }))]
    .sort((a, b) => b.f.length - a.f.length)
  const rep = new Set(repeated.map((r) => r.toLowerCase()))
  const re = new RegExp(`(?<![A-Za-z'])(${phrases.map((p) => p.f.replace(/ /g, '\\s+')).join('|')}${rep.size ? '|' + [...rep].map((r) => r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') : ''})(?![A-Za-z'])`, 'gi')
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(re)) {
    const w = m[0].toLowerCase().replace(/\s+/g, ' ')
    const kind = phrases.find((p) => p.f === w)?.k ?? (rep.has(w) ? 'repeat' : null)
    if (!kind) continue
    out.push(<Fragment key={last}>{text.slice(last, m.index)}</Fragment>)
    out.push(<mark key={`m${m.index}`} className={kind === 'filler' ? 'rounded bg-danger/15 px-0.5 text-danger' : kind === 'hedge' ? 'rounded bg-warning/15 px-0.5 text-warning' : 'rounded bg-sky-500/15 px-0.5 text-sky-600 dark:text-sky-300'}>{m[0]}</mark>)
    last = (m.index ?? 0) + m[0].length
  }
  out.push(<Fragment key="end">{text.slice(last)}</Fragment>)
  return <>{out}</>
}

export function TranscriptLegend() {
  return (
    <div className="flex flex-wrap gap-3 text-[11.5px] text-fg-subtle">
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-danger/40" />Filler</span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-warning/40" />Hedge</span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-sky-500/40" />Repeated word</span>
    </div>
  )
}

export const TECHNIQUES = [
  { title: 'Answer first', text: 'Say your main point in the first sentence, then support it. Listeners relax when they know where you are going.' },
  { title: 'STAR', text: 'Situation and Task briefly, most of your time on the Actions you took, and finish with a measurable Result.' },
  { title: 'PREP', text: 'Point, Reason, Example, Point. A reliable shape for opinions and impromptu answers.' },
  { title: 'Signposting', text: '“There are three reasons… First… Second…” makes long answers easy to follow.' },
  { title: 'Pause, don’t fill', text: 'A one-second silence sounds confident. “Um” and “you know” sound unsure. Pause and breathe instead.' },
  { title: 'Drop the hedges', text: '“I think maybe we could” becomes “I recommend we…”. Commit to what you know.' },
]
