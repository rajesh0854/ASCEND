import type { Design, ResumeData, TemplateId } from './types'

export type TemplateMeta = {
  id: TemplateId; label: string; family: 'Single column' | 'Two column' | 'Bold header'; blurb: string
  font: string; accent: string; size: number; spacing: Design['spacing']; icons: boolean
}

export const TEMPLATES: TemplateMeta[] = [
  { id: 'harvard', label: 'Harvard', family: 'Single column', blurb: 'Serif, centred, ruled sections. The safest choice for any ATS.', font: 'serif', accent: '#1f2937', size: 10.5, spacing: 'normal', icons: false },
  { id: 'clean', label: 'Clean', family: 'Single column', blurb: 'Modern sans, accent headings and plenty of white space.', font: 'inter', accent: '#1d4ed8', size: 10.5, spacing: 'normal', icons: true },
  { id: 'compact', label: 'Compact', family: 'Single column', blurb: 'Dense one-pager for engineers with a lot to show.', font: 'plex', accent: '#0f766e', size: 10, spacing: 'compact', icons: true },
  { id: 'elegant', label: 'Elegant', family: 'Single column', blurb: 'Serif headings, letter-spaced titles, a fine accent rule.', font: 'serif_lato', accent: '#9a3412', size: 10.5, spacing: 'normal', icons: false },
  { id: 'sidebar', label: 'Sidebar', family: 'Two column', blurb: 'Tinted sidebar for contact, skills and education.', font: 'inter', accent: '#1e3a8a', size: 10, spacing: 'normal', icons: true },
  { id: 'split', label: 'Split', family: 'Two column', blurb: 'White page with a slim right column and a hairline divider.', font: 'lato', accent: '#6d28d9', size: 10.25, spacing: 'normal', icons: true },
  { id: 'banner', label: 'Banner', family: 'Bold header', blurb: 'Full-bleed colour header, calm single column below.', font: 'inter', accent: '#1e293b', size: 10.5, spacing: 'normal', icons: true },
  { id: 'monogram', label: 'Monogram', family: 'Bold header', blurb: 'Initials badge and refined accent dividers.', font: 'serif_inter', accent: '#0f766e', size: 10.5, spacing: 'normal', icons: false },
]
export const TEMPLATE = Object.fromEntries(TEMPLATES.map((t) => [t.id, t])) as Record<TemplateId, TemplateMeta>
export const FAMILIES = ['Single column', 'Two column', 'Bold header'] as const

export const ACCENTS = ['#1f2937', '#1e3a8a', '#1d4ed8', '#0f766e', '#15803d', '#9a3412', '#be123c', '#6d28d9']

/** Design patch applied when a template is picked: its font, colour and size, keeping the user's other choices. */
export function templatePatch(id: TemplateId): Partial<Design> {
  const t = TEMPLATE[id]
  return { template: id, font: t.font, accent: t.accent, size: t.size, spacing: t.spacing, show_icons: t.icons }
}

export function defaultDesign(): Design {
  return {
    template: 'clean', accent: '#1d4ed8', font: 'inter', size: 10.5, spacing: 'normal', margins: 'normal', page: 'a4',
    order: ['summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'achievements', 'custom'],
    hidden: [], titles: {}, date_format: 'mmm_yyyy', show_icons: true, show_links: true,
  }
}

/** How complete the master profile is, 0–100. */
export function completeness(d?: ResumeData) {
  if (!d) return 0
  const checks = [d.header.name, d.header.email, d.header.phone || d.header.location, d.summary, d.experience.length, d.projects.length,
    d.skills.length, d.education.length, d.header.links.length]
  return Math.round((100 * checks.filter(Boolean).length) / checks.length)
}
