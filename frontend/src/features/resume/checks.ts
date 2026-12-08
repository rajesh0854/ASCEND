import type { ResumeData } from './types'

export type Check = { id: string; ok: boolean; title: string; detail: string; items?: string[] }

const WEAK = ['responsible for', 'helped with', 'helped to', 'worked on', 'assisted', 'duties included', 'various', 'etc']

export function runChecks(d: ResumeData, pages: number): Check[] {
  const bullets = [...d.experience.flatMap((e) => e.bullets), ...d.projects.filter((p) => !p.hidden).flatMap((p) => p.bullets)].map((b) => b.text.trim()).filter(Boolean)
  const noNumber = bullets.filter((b) => !/\d/.test(b))
  const weak = bullets.filter((b) => WEAK.some((w) => b.toLowerCase().includes(w)))
  const long = bullets.filter((b) => b.length > 230)
  const pronoun = bullets.filter((b) => /^(i|we|my)\b/i.test(b))
  const placeholders = bullets.filter((b) => /\[[^\]]*\]/.test(b))
  const h = d.header
  const missingContact = [!h.email && 'email', !h.phone && 'phone', !h.location && 'location', !h.links.length && 'a LinkedIn or GitHub link'].filter(Boolean) as string[]
  const dates = [...d.experience.flatMap((e) => [e.start, e.end]), ...d.education.flatMap((e) => [e.start, e.end])].filter((x): x is string => !!x)
  const oddDates = dates.filter((x) => !/^\d{4}(-\d{1,2})?$/.test(x.trim()) && !/present|current/i.test(x))
  const sumWords = d.summary.trim().split(/\s+/).filter(Boolean).length
  const pct = bullets.length ? Math.round((100 * (bullets.length - noNumber.length)) / bullets.length) : 0
  return [
    { id: 'pages', ok: pages <= 1, title: pages <= 1 ? 'Fits on one page' : `Runs to ${pages} pages`,
      detail: pages <= 1 ? 'Ideal for most roles under 10 years of experience.' : 'Try the Technical template, tighter spacing, a smaller font, or hide less relevant projects.' },
    { id: 'placeholders', ok: placeholders.length === 0, title: placeholders.length ? 'Fill in the [placeholders]' : 'No placeholders left',
      detail: 'Suggested metrics are inserted as [X%]. Replace them with your real numbers or remove them.', items: placeholders },
    { id: 'numbers', ok: pct >= 50 || bullets.length === 0, title: `${pct}% of bullets have a number`,
      detail: 'Numbers make impact concrete: users, latency, accuracy, cost, time saved. Aim for at least half.', items: noNumber },
    { id: 'weak', ok: weak.length === 0, title: weak.length ? 'Weak phrases' : 'No weak phrases',
      detail: 'Replace "responsible for", "helped with" or "worked on" with what you actually did: Built, Led, Cut, Shipped.', items: weak },
    { id: 'long', ok: long.length === 0, title: long.length ? 'Some bullets are too long' : 'Bullets are a good length',
      detail: 'Keep each bullet to one or two lines.', items: long },
    { id: 'pronoun', ok: pronoun.length === 0, title: pronoun.length ? 'Bullets start with "I" or "we"' : 'Bullets start with verbs',
      detail: 'Drop the pronoun and lead with the action verb.', items: pronoun },
    { id: 'contact', ok: missingContact.length === 0, title: missingContact.length ? 'Contact details incomplete' : 'Contact details complete',
      detail: missingContact.length ? `Add your ${missingContact.join(', ')}.` : 'Recruiters can reach you.' },
    { id: 'summary', ok: sumWords === 0 || (sumWords >= 25 && sumWords <= 80), title: 'Summary length',
      detail: sumWords === 0 ? 'Optional, but a 2–3 sentence summary helps recruiters place you fast.' : `${sumWords} words. 25 to 80 reads best.` },
    { id: 'dates', ok: oddDates.length === 0, title: oddDates.length ? 'Some dates are in an unusual format' : 'Dates are consistent',
      detail: 'Use YYYY-MM (for example 2023-04). The template formats them for you.', items: oddDates },
  ]
}
