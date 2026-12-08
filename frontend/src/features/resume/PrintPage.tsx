import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { MARGIN_MM, ResumeDocument } from './ResumeDocument'
import type { Design, ResumeData } from './types'

/** Bare page that headless Chrome prints to PDF. Authorised by a short-lived token in the URL, not by the login cookie. */
export default function PrintPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const [doc, setDoc] = useState<{ data: ResumeData; design: Design; name: string } | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    document.documentElement.classList.remove('dark')
    fetch(`/api/resume/print/${id}?t=${encodeURIComponent(params.get('t') ?? '')}`)
      .then(async (r) => (r.ok ? r.json() : Promise.reject(new Error((await r.json()).detail ?? 'Not found'))))
      .then((d: { data: ResumeData; design: Design; name: string }) => {
        setDoc(d)
        const h = d.data.header
        document.title = [h.name, h.headline].filter(Boolean).join(' — ') || d.name
        const meta = document.querySelector('meta[name="author"]') ?? document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'author' }))
        meta.setAttribute('content', h.name)
      })
      .catch((e) => setErr(e.message))
  }, [id, params])
  useEffect(() => {
    if (!doc) return
    document.fonts.ready.then(() => {
      document.body.dataset.ready = '1'
      if (params.get('print') === '1') setTimeout(() => window.print(), 200)
    })
  }, [doc, params])
  if (err) return <p style={{ padding: 40, fontFamily: 'system-ui' }}>{err}</p>
  if (!doc) return null
  const m = MARGIN_MM[doc.design.margins] ?? 15
  const letter = doc.design.page === 'letter'
  const sidebar = doc.design.template === 'sidebar'
  // Two-column sidebar: paint the tint as the page background so it repeats on every printed page, margins included.
  const tint = `color-mix(in srgb, ${doc.design.accent} 8%, #fff)`
  const pageBg = sidebar ? `linear-gradient(90deg, ${tint} 0 64mm, #fff 64mm)` : '#fff'
  return (
    <>
      <style>{`@page { size: ${letter ? 'letter' : 'A4'}; margin: ${sidebar ? '0' : `${m}mm 0 ${m}mm 0`}; } @page :first { margin-top: 0; }
        ${sidebar ? `@media print { .rt-print.rt-sidebar .rt-grid { box-decoration-break: clone; -webkit-box-decoration-break: clone; padding: ${m}mm 0; }
          .rt-print.rt-sidebar .rt-head, .rt-print.rt-sidebar .rt-side, .rt-print.rt-sidebar .rt-main { padding-top: 0 !important; padding-bottom: 0 !important; } }` : ''}
        html, body, #root { margin: 0; padding: 0; color-scheme: light; }
        @media print { html { background: ${pageBg} !important; } body, #root { background: transparent !important; } }
        @media screen { html, body, #root { background: #e9eaee !important; } body { padding: 24px 0; }
          .rt-print { max-width: ${letter ? '8.5in' : '210mm'}; margin: 0 auto; padding-bottom: ${m}mm !important; box-shadow: 0 10px 40px rgba(0,0,0,.12); }
          .rt-print.rt-sidebar .rt-side { background: ${tint}; } }`}</style>
      <ResumeDocument data={doc.data} design={doc.design} print />
    </>
  )
}
