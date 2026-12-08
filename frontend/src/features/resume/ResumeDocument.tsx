import '@fontsource-variable/inter'
import '@fontsource-variable/source-serif-4'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-sans/700.css'
import '@fontsource/lato/400.css'
import '@fontsource/lato/700.css'
import './resume.css'
import { Globe, Mail, MapPin, Phone } from 'lucide-react'
import { forwardRef, type CSSProperties, type ReactNode } from 'react'
import { TEMPLATE } from './templates'
import type { Design, ResumeData, SectionKey } from './types'
import { SECTION_LABEL } from './types'

export const FONTS: Record<string, { label: string; body: string; head: string }> = {
  inter: { label: 'Inter', body: "'Inter Variable', Inter, system-ui, sans-serif", head: "'Inter Variable', Inter, system-ui, sans-serif" },
  serif: { label: 'Source Serif', body: "'Source Serif 4 Variable', Georgia, serif", head: "'Source Serif 4 Variable', Georgia, serif" },
  serif_inter: { label: 'Source Serif + Inter', body: "'Inter Variable', Inter, sans-serif", head: "'Source Serif 4 Variable', Georgia, serif" },
  serif_lato: { label: 'Source Serif + Lato', body: 'Lato, system-ui, sans-serif', head: "'Source Serif 4 Variable', Georgia, serif" },
  plex: { label: 'IBM Plex Sans', body: "'IBM Plex Sans', system-ui, sans-serif", head: "'IBM Plex Sans', system-ui, sans-serif" },
  lato: { label: 'Lato', body: 'Lato, system-ui, sans-serif', head: 'Lato, system-ui, sans-serif' },
}
export const MARGIN_MM = { narrow: 11, normal: 15, wide: 20 } as const
export const LINE = { compact: 1.3, normal: 1.42, relaxed: 1.55 } as const
export const PAGE_PX = { a4: { w: 794, h: 1123 }, letter: { w: 816, h: 1056 } } as const
/** Sections that go in the side column of the two-column templates. */
export const SIDE_SECTIONS: SectionKey[] = ['skills', 'education', 'certifications']
export const TWO_COL = new Set(['sidebar', 'split'])

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function fmtDate(s: string | undefined, f: Design['date_format']) {
  if (!s) return ''
  const m = /^(\d{4})(?:-(\d{1,2}))?/.exec(s.trim())
  if (!m) return s
  const [, y, mo] = m
  if (f === 'yyyy' || !mo) return y
  return f === 'mm_yyyy' ? `${mo.padStart(2, '0')}/${y}` : `${MON[Number(mo) - 1] ?? mo} ${y}`
}
function range(a: string | undefined, b: string | undefined, f: Design['date_format'], current = true) {
  const s = fmtDate(a, f), e = fmtDate(b, f) || (current && s ? 'Present' : '')
  return s && e ? `${s} – ${e}` : s || e
}
const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'CV'

function Row({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return <div className="rt-row"><div className="rt-row-l">{left}</div>{right ? <div className="rt-row-r">{right}</div> : null}</div>
}
/** Bullets carry a real "•" character so applicant tracking systems read them as list items. */
function Bullets({ items }: { items: { id: string; text: string }[] }) {
  const xs = items.filter((b) => b.text.trim())
  if (!xs.length) return null
  return <ul className="rt-ul">{xs.map((b) => <li key={b.id}><span className="rt-dot">•</span><span>{b.text}</span></li>)}</ul>
}

/** Renders the resume. The same component draws the live preview, the thumbnails and the page Chrome prints to PDF. */
export const ResumeDocument = forwardRef<HTMLDivElement, { data: ResumeData; design: Design; print?: boolean }>(({ data, design, print }, ref) => {
  const d = data, f = design.date_format
  const tpl = TEMPLATE[design.template] ?? TEMPLATE.clean
  const tid = tpl.id
  const font = FONTS[design.font] ?? FONTS.inter
  const page = PAGE_PX[design.page] ?? PAGE_PX.a4
  const icons = design.show_icons && tpl.icons
  const style = {
    '--accent': design.accent, '--fs': `${design.size}pt`, '--lh': LINE[design.spacing] ?? 1.42,
    '--font': font.body, '--font-head': font.head, '--pad': `${MARGIN_MM[design.margins] ?? 15}mm`,
    width: print ? undefined : page.w, minHeight: print ? undefined : page.h,
  } as CSSProperties
  const h = d.header
  const contact: { key: string; icon: ReactNode; text: string; href?: string }[] = [
    h.email && { key: 'e', icon: <Mail />, text: h.email, href: `mailto:${h.email}` },
    h.phone && { key: 'p', icon: <Phone />, text: h.phone },
    h.location && { key: 'l', icon: <MapPin />, text: h.location },
    ...(design.show_links ? h.links.filter((l) => l.url).map((l) => ({ key: l.id, icon: <Globe />, text: host(l.url), href: l.url })) : []),
  ].filter(Boolean) as { key: string; icon: ReactNode; text: string; href?: string }[]
  const title = (k: SectionKey) => design.titles?.[k] || SECTION_LABEL[k]

  const body: Record<SectionKey, () => ReactNode> = {
    summary: () => d.summary ? <p className="rt-p">{d.summary}</p> : null,
    experience: () => d.experience.length ? d.experience.map((e) => (
      <div key={e.id} className="rt-item">
        <Row left={<><b className="rt-strong">{e.role}</b>{e.company && <span className="rt-at">{e.role ? ', ' : ''}{e.company}</span>}</>}
          right={range(e.start, e.end, f)} />
        {e.location && <div className="rt-sub">{e.location}</div>}
        <Bullets items={e.bullets} />
      </div>
    )) : null,
    projects: () => {
      const ps = d.projects.filter((p) => !p.hidden)
      return ps.length ? ps.map((p) => (
        <div key={p.id} className="rt-item">
          <Row left={<><b className="rt-strong">{p.name}</b>{p.tech && <span className="rt-tech"> | {p.tech}</span>}</>}
            right={design.show_links && p.link ? <a href={p.link}>{host(p.link)}</a> : undefined} />
          {p.description && <p className="rt-p rt-desc">{p.description}</p>}
          <Bullets items={p.bullets} />
        </div>
      )) : null
    },
    skills: () => d.skills.some((g) => g.items.length) ? (
      <div className="rt-skills">{d.skills.filter((g) => g.items.length).map((g) => (
        <div key={g.id} className="rt-skill">{g.group && <b className="rt-strong rt-skill-g">{g.group}<span className="rt-comma">:</span> </b>}<span>{g.items.join(', ')}</span></div>
      ))}</div>
    ) : null,
    education: () => d.education.length ? d.education.map((e) => (
      <div key={e.id} className="rt-item">
        <Row left={<><b className="rt-strong">{e.degree}</b>{e.school && <span className="rt-at rt-school">{e.degree && <span className="rt-comma">, </span>}{e.school}</span>}</>}
          right={range(e.start, e.end, f, false)} />
        {(e.location || e.details) && <div className="rt-sub">{[e.location, e.details].filter(Boolean).join(' · ')}</div>}
      </div>
    )) : null,
    certifications: () => d.certifications.length ? d.certifications.map((c) => (
      <div key={c.id} className="rt-item rt-cert">
        <Row left={<><b className="rt-strong">{c.name}</b>{c.issuer && <span className="rt-at">, {c.issuer}</span>}</>} right={fmtDate(c.date, f)} />
      </div>
    )) : null,
    achievements: () => d.achievements.some((a) => a.text.trim()) ? <Bullets items={d.achievements} /> : null,
    custom: () => null,
  }

  const build = (keys: SectionKey[]) => {
    const out: { key: string; title: string; content: ReactNode }[] = []
    for (const k of keys) {
      if (design.hidden.includes(k)) continue
      if (k === 'custom') {
        d.custom.filter((c) => c.items.some((x) => x.text)).forEach((c) => out.push({ key: c.id, title: c.title || title('custom'), content: <Bullets items={c.items} /> }))
        continue
      }
      const content = body[k]?.()
      if (content) out.push({ key: k, title: title(k), content })
    }
    return out
  }
  const twoCol = TWO_COL.has(tid)
  const main = build(twoCol ? design.order.filter((k) => !SIDE_SECTIONS.includes(k)) : design.order)
  const side = twoCol ? build(design.order.filter((k) => SIDE_SECTIONS.includes(k))) : []
  const render = (xs: typeof main) => xs.map((s) => (
    <section key={s.key} className="rt-sec">
      <h2 className="rt-h"><span>{s.title}</span></h2>
      <div className="rt-body">{s.content}</div>
    </section>
  ))
  const contactList = (vertical = false) => contact.length > 0 && (
    <div className={`rt-contact${vertical ? ' rt-contact-v' : ''}`}>
      {contact.map((c, i) => (
        <span key={c.key} className="rt-c">
          {!icons && !vertical && i > 0 && <span className="rt-sep">·</span>}
          {icons && <span className="rt-ic">{c.icon}</span>}
          {c.href ? <a href={c.href}>{c.text}</a> : c.text}
        </span>
      ))}
    </div>
  )
  const nameBlock = (
    <div className="rt-head-main">
      <h1 className="rt-name">{h.name || 'Your name'}</h1>
      {h.headline && <div className="rt-headline">{h.headline}</div>}
    </div>
  )

  let content: ReactNode
  if (tid === 'sidebar') {
    content = (
      <div className="rt-grid">
        {/* the name comes first in reading order, so text extraction (ATS) sees it before the sidebar */}
        <header className="rt-head">{nameBlock}</header>
        <aside className="rt-side">
          {contact.length > 0 && <section className="rt-sec"><h2 className="rt-h"><span>Contact</span></h2>{contactList(true)}</section>}
          {render(side)}
        </aside>
        <div className="rt-main">{render(main)}</div>
      </div>
    )
  } else if (tid === 'split') {
    content = (
      <>
        <header className="rt-head">{nameBlock}{contactList()}</header>
        <div className="rt-grid">
          <div className="rt-main">{render(main)}</div>
          {side.length > 0 && <aside className="rt-side">{render(side)}</aside>}
        </div>
      </>
    )
  } else if (tid === 'monogram') {
    content = (
      <>
        <header className="rt-head">
          <div className="rt-mono-row"><div className="rt-badge" aria-hidden>{initials(h.name)}</div>{nameBlock}</div>
          {contactList()}
        </header>
        {render(main)}
      </>
    )
  } else {
    content = (
      <>
        <header className="rt-head">{nameBlock}{contactList()}</header>
        {render(main)}
      </>
    )
  }

  return (
    <div ref={ref} className={`rt rt-${tid}${icons ? ' rt-icons' : ''}${print ? ' rt-print' : ''}`} style={style}>
      {content}
    </div>
  )
})
ResumeDocument.displayName = 'ResumeDocument'
