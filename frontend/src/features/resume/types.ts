export type Bullet = { id: string; text: string; locked?: boolean; ai?: boolean; original?: string }
export type Link = { id: string; label: string; url: string }
export type Experience = { id: string; company: string; role: string; location?: string; start?: string; end?: string; bullets: Bullet[]; locked?: boolean }
export type Project = { id: string; name: string; tech?: string; link?: string; description?: string; bullets: Bullet[]; locked?: boolean; hidden?: boolean }
export type SkillGroup = { id: string; group: string; items: string[] }
export type Education = { id: string; school: string; degree: string; location?: string; start?: string; end?: string; details?: string }
export type Cert = { id: string; name: string; issuer?: string; date?: string }
export type Achievement = { id: string; text: string }
export type CustomSection = { id: string; title: string; items: { id: string; text: string }[] }

export type ResumeData = {
  header: { name: string; headline: string; email: string; phone: string; location: string; links: Link[] }
  summary: string
  summary_ai?: boolean
  summary_original?: string
  experience: Experience[]
  projects: Project[]
  skills: SkillGroup[]
  education: Education[]
  certifications: Cert[]
  achievements: Achievement[]
  custom: CustomSection[]
}

export type SectionKey = 'summary' | 'experience' | 'projects' | 'skills' | 'education' | 'certifications' | 'achievements' | 'custom'
export type TemplateId = 'harvard' | 'clean' | 'compact' | 'elegant' | 'sidebar' | 'split' | 'banner' | 'monogram'

export type Design = {
  template: TemplateId
  accent: string
  font: string
  size: number
  spacing: 'compact' | 'normal' | 'relaxed'
  margins: 'narrow' | 'normal' | 'wide'
  page: 'a4' | 'letter'
  order: SectionKey[]
  hidden: SectionKey[]
  titles: Partial<Record<SectionKey, string>>
  date_format: 'mmm_yyyy' | 'mm_yyyy' | 'yyyy'
  show_icons: boolean
  show_links: boolean
}

export type JDAnalysis = {
  role: string; company: string; seniority: string; summary: string
  must_have: string[]; nice_to_have: string[]; keywords: string[]; responsibilities: string[]
}
export type Match = { score: number | null; matched: string[]; missing: { term: string; must: boolean }[] }

export type ResumeSummary = {
  id: number; name: string; company: string; role: string; match_score: number | null; template: TemplateId
  created_at: string; updated_at: string
}
export type ResumeFull = ResumeSummary & {
  jd_text: string; analysis: JDAnalysis | null; data: ResumeData; design: Design
  suggestions: { missing_skills?: string[]; reverted_numbers?: { id: string; numbers: string[] }[]; changed?: number; score_before?: number | null }
  fit_notes: string[]; match: Match | null
}

export const SECTION_LABEL: Record<SectionKey, string> = {
  summary: 'Summary', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education',
  certifications: 'Certifications', achievements: 'Achievements', custom: 'Additional',
}

export const newId = () => Math.random().toString(36).slice(2, 12)

export function emptyData(): ResumeData {
  return { header: { name: '', headline: '', email: '', phone: '', location: '', links: [] }, summary: '', experience: [],
    projects: [], skills: [], education: [], certifications: [], achievements: [], custom: [] }
}

export function plainText(d: ResumeData): string {
  const h = d.header
  const out: string[] = [h.name, h.headline, [h.email, h.phone, h.location].filter(Boolean).join(' | '), ...h.links.map((l) => l.url)]
  if (d.summary) out.push('', 'SUMMARY', d.summary)
  if (d.experience.length) {
    out.push('', 'EXPERIENCE')
    d.experience.forEach((e) => { out.push(`${e.role}, ${e.company} (${e.start ?? ''} – ${e.end || 'Present'})`); e.bullets.forEach((b) => b.text && out.push(`- ${b.text}`)) })
  }
  const projects = d.projects.filter((p) => !p.hidden)
  if (projects.length) {
    out.push('', 'PROJECTS')
    projects.forEach((p) => { out.push(p.name + (p.tech ? ` — ${p.tech}` : '')); if (p.description) out.push(p.description); p.bullets.forEach((b) => b.text && out.push(`- ${b.text}`)) })
  }
  if (d.skills.length) out.push('', 'SKILLS', ...d.skills.map((g) => `${g.group}: ${g.items.join(', ')}`))
  if (d.education.length) out.push('', 'EDUCATION', ...d.education.map((e) => `${e.degree}, ${e.school} ${e.end ?? ''}`.trim()))
  if (d.certifications.length) out.push('', 'CERTIFICATIONS', ...d.certifications.map((c) => `${c.name}${c.issuer ? ' — ' + c.issuer : ''}`))
  if (d.achievements.length) out.push('', 'ACHIEVEMENTS', ...d.achievements.map((a) => `- ${a.text}`))
  d.custom.forEach((c) => out.push('', c.title.toUpperCase(), ...c.items.map((x) => `- ${x.text}`)))
  return out.filter((x) => x != null).join('\n').trim()
}
