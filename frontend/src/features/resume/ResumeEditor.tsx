import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle, ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, ClipboardCopy, Copy, Download, Eye, EyeOff, Lightbulb, Loader2,
  MoreHorizontal, Palette, Printer, Shrink, Sparkles, Target, Trash2, Type,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { DropdownContent, DropdownItem, DropdownMenu, DropdownSeparator, DropdownTrigger } from '@/components/ui/dropdown'
import { Input, Textarea } from '@/components/ui/input'
import { Segmented, Skeleton, Switch } from '@/components/ui/misc'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { downloadPdf, resumeApi } from './api'
import { ContentEditor } from './ContentEditor'
import { FitThumb, ResumePreview, ReviewChanges, listChanges, resolveChange } from './Preview'
import { FONTS } from './ResumeDocument'
import { runChecks } from './checks'
import { ACCENTS, TEMPLATE, TEMPLATES, templatePatch } from './templates'
import type { Design, ResumeData, ResumeFull } from './types'
import { SECTION_LABEL, newId, plainText } from './types'

type Tab = 'content' | 'style'

/** One step towards fitting on a page: spacing first, then margins, then font size. */
function nextFit(d: Design): Partial<Design> | null {
  if (d.spacing === 'relaxed') return { spacing: 'normal' }
  if (d.spacing === 'normal') return { spacing: 'compact' }
  if (d.margins === 'wide') return { margins: 'normal' }
  if (d.margins === 'normal') return { margins: 'narrow' }
  if (d.size > 9.5) return { size: Math.round((d.size - 0.25) * 100) / 100 }
  return null
}

export default function ResumeEditor() {
  const { id } = useParams()
  const rid = Number(id)
  const nav = useNavigate()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['resume', rid], queryFn: () => resumeApi.get(rid) })

  const [res, setRes] = useState<ResumeFull | null>(null)
  const [data, setData] = useState<ResumeData | null>(null)
  const [design, setDesign] = useState<Design | null>(null)
  const [name, setName] = useState('')
  const [tab, setTab] = useState<Tab>('content')
  const [state, setState] = useState<'saved' | 'dirty' | 'saving'>('saved')
  const [busy, setBusy] = useState<'' | 'tailor' | 'pdf' | 'fit'>('')
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit')
  const [matchOpen, setMatchOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [pages, setPages] = useState(1)
  const pagesRef = useRef(1)
  const pending = useRef<{ data?: ResumeData; design?: Design; name?: string }>({})
  const timer = useRef<number>(undefined)

  useEffect(() => {
    if (q.data && (!res || res.id !== q.data.id)) { setRes(q.data); setData(q.data.data); setDesign(q.data.design); setName(q.data.name) }
  }, [q.data, res])

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current)
    const body = pending.current
    if (!Object.keys(body).length) return
    pending.current = {}
    setState('saving')
    try {
      const r = await resumeApi.update(rid, body)
      setRes((old) => (old ? { ...old, match: r.match, match_score: r.match_score, updated_at: r.updated_at, name: r.name } : r))
      setState(Object.keys(pending.current).length ? 'dirty' : 'saved')
      qc.invalidateQueries({ queryKey: ['resumes'] })
    } catch (e) { setState('dirty'); pending.current = { ...body, ...pending.current }; toast.error((e as Error).message) }
  }, [rid, qc])
  const queue = (patch: typeof pending.current) => {
    pending.current = { ...pending.current, ...patch }
    setState('dirty')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 800)
  }
  useEffect(() => () => { window.clearTimeout(timer.current); if (Object.keys(pending.current).length) void flush() }, [flush])

  const changeData = (d: ResumeData) => { setData(d); queue({ data: d }) }
  const putDesign = (d: Design) => { setDesign(d); queue({ design: d }) }
  const changeDesign = (patch: Partial<Design>) => putDesign({ ...design!, ...patch })
  const onPages = useCallback((n: number) => { pagesRef.current = n; setPages(n) }, [])
  const tools = useMemo(() => ({ bullet: async (text: string, action: string, context: string) => (await resumeApi.bullet(rid, text, action, context)).text }), [rid])

  const fitOnePage = async () => {
    setBusy('fit')
    let d = design!
    for (let i = 0; i < 14 && pagesRef.current > 1; i++) {
      const step = nextFit(d)
      if (!step) break
      d = { ...d, ...step }
      putDesign(d)
      await new Promise((r) => setTimeout(r, 160))
    }
    setBusy('')
    if (pagesRef.current > 1) toast('Still more than one page', { description: 'Hide a project or trim a few bullets to finish the job.' })
    else toast.success('Fits on one page')
  }
  const retailor = async (jd: string) => {
    setBusy('tailor')
    try {
      await flush()
      if (jd.trim() !== res!.jd_text) await resumeApi.update(rid, { jd_text: jd })
      const r = await resumeApi.tailor(rid)
      setRes(r); setData(r.data); setName(r.name); setMatchOpen(false)
      const n = listChanges(r.data).length
      if (n) setReviewOpen(true)
      else toast.success('Tailored: order and selection updated.')
    } catch (e) { toast.error((e as Error).message) } finally { setBusy('') }
  }
  const exportPdf = async () => {
    setBusy('pdf')
    try { await flush(); await downloadPdf(rid) } catch (e) { toast.error((e as Error).message) } finally { setBusy('') }
  }
  const print = async () => {
    await flush()
    const { token } = await resumeApi.printToken(rid)
    window.open(`/resume-print/${rid}?t=${encodeURIComponent(token)}&print=1`, '_blank')
  }

  if (q.isError) return <div className="py-20 text-center text-fg-muted">Resume not found. <Link className="text-brand" to="/resume">Back</Link></div>
  if (!res || !data || !design) return <div className="grid gap-4 lg:grid-cols-2"><Skeleton className="h-[70vh]" /><Skeleton className="h-[70vh]" /></div>

  const changes = listChanges(data)
  const tips = runChecks(data, pages).filter((c) => !c.ok && c.id !== 'pages')
  const score = res.match?.score

  return (
    <div className="-mt-2">
      {/* top bar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link to="/resume" className="grid size-9 place-items-center rounded-xl text-fg-muted hover:bg-surface-2 hover:text-fg" aria-label="Back"><ArrowLeft className="size-4" /></Link>
        <Input value={name} onChange={(e) => { setName(e.target.value); queue({ name: e.target.value }) }} aria-label="Resume name"
          className="h-9 min-w-0 flex-1 border-transparent bg-transparent px-2 text-base font-semibold shadow-none hover:border-line focus:border-line sm:max-w-sm" />
        <span className="hidden items-center gap-1.5 text-xs text-fg-subtle sm:flex">
          {state === 'saving' ? <><Loader2 className="size-3.5 animate-spin" />Saving</> : state === 'saved' ? <><Check className="size-3.5" />Saved</> : 'Editing…'}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setMatchOpen(true)} className={cn(score != null && 'text-fg')}>
            <Target />{score != null ? <><span className="hidden sm:inline">Job match</span><span className={cn('tabular-nums font-semibold', score >= 70 ? 'text-success' : score >= 45 ? 'text-warning' : 'text-danger')}>{score}%</span></> : <span className="hidden sm:inline">Tailor to a job</span>}
          </Button>
          <Button size="sm" variant="primary" onClick={exportPdf} loading={busy === 'pdf'}><Download />Download PDF</Button>
          <DropdownMenu>
            <DropdownTrigger asChild><Button size="icon-sm" variant="ghost" aria-label="More"><MoreHorizontal /></Button></DropdownTrigger>
            <DropdownContent>
              <DropdownItem onSelect={print}><Printer className="size-4" />Print</DropdownItem>
              <DropdownItem onSelect={() => navigator.clipboard.writeText(plainText(data)).then(() => toast.success('Copied as plain text'))}><ClipboardCopy className="size-4" />Copy as plain text</DropdownItem>
              <DropdownItem onSelect={async () => { await flush(); const r = await resumeApi.duplicate(rid); nav(`/resume/${r.id}`) }}><Copy className="size-4" />Duplicate</DropdownItem>
              <DropdownSeparator />
              <DropdownItem danger onSelect={async () => { if (confirm('Delete this resume? This can’t be undone.')) { await resumeApi.remove(rid); qc.invalidateQueries({ queryKey: ['resumes'] }); nav('/resume') } }}><Trash2 className="size-4" />Delete</DropdownItem>
            </DropdownContent>
          </DropdownMenu>
        </div>
      </div>

      <Segmented className="mb-4 lg:hidden" value={mobileView} onChange={setMobileView} options={[{ value: 'edit', label: 'Edit' }, { value: 'preview', label: 'Preview' }]} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        <div className={cn('min-w-0 space-y-3', mobileView === 'preview' && 'hidden lg:block')}>
          <div className="flex gap-1 rounded-2xl border border-line bg-surface-2 p-1">
            {([['content', 'Content', Type], ['style', 'Style', Palette]] as const).map(([t, l, Icon]) => (
              <button key={t} type="button" onClick={() => setTab(t)}
                className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all',
                  tab === t ? 'bg-surface text-fg shadow-card' : 'text-fg-muted hover:text-fg')}><Icon className="size-3.5" />{l}</button>
            ))}
          </div>

          {pages > 1 && (
            <Card className="flex flex-wrap items-center gap-3 border-warning/30 bg-warning/[0.05] p-3.5">
              <AlertTriangle className="size-4 text-warning" />
              <div className="min-w-0 flex-1 text-[13px]"><b>Runs to {pages} pages.</b> <span className="text-fg-muted">One page reads best under 10 years of experience.</span></div>
              <Button size="xs" variant="secondary" loading={busy === 'fit'} onClick={fitOnePage}><Shrink />Fit to one page</Button>
            </Card>
          )}
          {changes.length > 0 && (
            <Card className="flex flex-wrap items-center gap-3 border-brand/30 bg-brand/[0.04] p-3.5">
              <Sparkles className="size-4 text-brand dark:text-violet-300" />
              <div className="min-w-0 flex-1 text-[13px]"><b>{changes.length} AI change{changes.length === 1 ? '' : 's'} to review.</b></div>
              <Button size="xs" variant="subtle" onClick={() => setReviewOpen(true)}>Review</Button>
              <Button size="xs" variant="ghost" onClick={() => changeData(changes.reduce((d, c) => resolveChange(d, c, true), data))}><Check />Accept all</Button>
            </Card>
          )}

          {tab === 'content' ? (
            <>
              <ContentEditor data={data} onChange={changeData} tools={tools} tailored />
              {tips.length > 0 && <Tips tips={tips} />}
            </>
          ) : <StylePanel data={data} design={design} onChange={changeDesign} />}
        </div>

        <div className={cn('min-w-0', mobileView === 'edit' && 'hidden lg:block')}>
          <div className="lg:sticky lg:top-20"><ResumePreview data={data} design={design} onPages={onPages} /></div>
        </div>
      </div>

      <MatchDialog open={matchOpen} onOpenChange={setMatchOpen} res={res} busy={busy === 'tailor'} onTailor={retailor}
        onAddSkill={(s) => {
          const skills = data.skills.length ? data.skills.map((g, i) => (i === 0 ? { ...g, items: [...g.items, s] } : g)) : [{ id: newId(), group: 'Skills', items: [s] }]
          changeData({ ...data, skills })
          const ms = (res.suggestions.missing_skills ?? []).filter((x) => x !== s)
          setRes({ ...res, suggestions: { ...res.suggestions, missing_skills: ms } })
          void resumeApi.update(rid, { suggestions: { ...res.suggestions, missing_skills: ms } })
          toast.success(`Added ${s} to your skills`)
        }} />
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen} title="Review AI changes" className="max-w-2xl"
        description="Accept what sounds like you; reject the rest."
        footer={<>{changes.length > 1 && <Button variant="ghost" onClick={() => changeData(changes.reduce((d, c) => resolveChange(d, c, false), data))}>Reject all</Button>}
          {changes.length > 1 && <Button onClick={() => changeData(changes.reduce((d, c) => resolveChange(d, c, true), data))}>Accept all</Button>}
          <Button variant="primary" onClick={() => setReviewOpen(false)}>Done</Button></>}>
        <div className="max-h-[60vh] overflow-y-auto pr-1"><ReviewChanges data={data} onChange={changeData} /></div>
      </Dialog>
    </div>
  )
}

function Tips({ tips }: { tips: ReturnType<typeof runChecks> }) {
  const [open, setOpen] = useState(false)
  return (
    <Card className="overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-4 py-3 text-left">
        <Lightbulb className="size-4 text-warning" />
        <span className="flex-1 text-[14px] font-semibold">{tips.length} tip{tips.length === 1 ? '' : 's'} to strengthen it</span>
        <ChevronDown className={cn('size-4 text-fg-subtle transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="divide-y divide-line border-t border-line">
          {tips.map((c) => (
            <div key={c.id} className="px-4 py-3">
              <div className="text-[13px] font-medium">{c.title}</div>
              <div className="text-[12.5px] text-fg-muted">{c.detail}</div>
              {c.items && c.items.length > 0 && <ul className="mt-1.5 space-y-1">{c.items.slice(0, 4).map((x, i) => <li key={i} className="truncate rounded-md bg-surface-2/60 px-2 py-1 text-[12px] text-fg-muted">{x}</li>)}</ul>}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

function MatchDialog({ open, onOpenChange, res, busy, onTailor, onAddSkill }: {
  open: boolean; onOpenChange: (o: boolean) => void; res: ResumeFull; busy: boolean; onTailor: (jd: string) => void; onAddSkill: (s: string) => void
}) {
  const [jd, setJd] = useState(res.jd_text)
  useEffect(() => { if (open) setJd(res.jd_text) }, [open, res.jd_text])
  const m = res.match
  const missing = res.suggestions?.missing_skills ?? []
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={res.jd_text ? 'Job match' : 'Tailor to a job'} className="max-w-2xl"
      footer={<><Button variant="ghost" onClick={() => onOpenChange(false)}>Close</Button>
        <Button variant="primary" loading={busy} disabled={jd.trim().length < 80} onClick={() => onTailor(jd)}><Sparkles />{res.jd_text ? 'Tailor again' : 'Tailor'}</Button></>}>
      <div className="max-h-[62vh] space-y-4 overflow-y-auto pr-1">
        {m && m.score != null && (
          <div className="rounded-xl bg-surface-2/60 p-3.5">
            <div className="flex items-baseline gap-2"><span className={cn('text-2xl font-semibold tabular-nums', m.score >= 70 ? 'text-success' : m.score >= 45 ? 'text-warning' : 'text-danger')}>{m.score}%</span>
              <span className="text-[13px] text-fg-muted">of the job's keywords appear on your resume. Required skills count double.</span></div>
            {m.missing.length > 0 && <div className="mt-3 flex flex-wrap gap-1">{m.missing.map((x) => <span key={x.term} className={cn('rounded-full border px-2 py-0.5 text-[11.5px]', x.must ? 'border-danger/40 text-danger' : 'border-line text-fg-muted')}>{x.term}{x.must && ' · required'}</span>)}</div>}
          </div>
        )}
        {missing.length > 0 && (
          <div>
            <div className="text-[13px] font-semibold">Skills they want that aren't in your details</div>
            <p className="text-[12px] text-fg-muted">Add one only if it's true.</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{missing.map((s) => <Button key={s} size="xs" variant="secondary" onClick={() => onAddSkill(s)}>+ {s}</Button>)}</div>
          </div>
        )}
        <label className="block"><span className="mb-1 block text-[13px] font-semibold">Job description</span>
          <Textarea rows={9} value={jd} onChange={(e) => setJd(e.target.value)} placeholder="Paste the job posting…" className="text-[13px]" /></label>
        <p className="text-[12px] text-fg-subtle">Tailoring rewrites the summary, rewords and reorders bullets and picks your most relevant projects. Locked items are never changed, and nothing is invented.</p>
      </div>
    </Dialog>
  )
}

function StylePanel({ data, design, onChange }: { data: ResumeData; design: Design; onChange: (p: Partial<Design>) => void }) {
  const [more, setMore] = useState(false)
  const order = design.order
  const mv = (i: number, d: -1 | 1) => { const a = [...order]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange({ order: a }) }
  const tpl = TEMPLATE[design.template]
  return (
    <div className="space-y-3">
      <Card className="p-4">
        <div className="mb-3 flex items-baseline justify-between"><div className="text-[14px] font-semibold">Template</div><div className="text-[12px] text-fg-subtle">{tpl?.family}</div></div>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {TEMPLATES.map((t) => (
            <button key={t.id} type="button" onClick={() => onChange(templatePatch(t.id))} title={t.blurb}
              className={cn('overflow-hidden rounded-xl border text-left transition-all', design.template === t.id ? 'border-brand ring-2 ring-brand/30' : 'border-line hover:border-line-strong')}>
              <div className="bg-surface-2 p-1.5 dark:bg-surface-3/50"><div className="overflow-hidden rounded-sm ring-1 ring-black/5" style={{ aspectRatio: '210 / 150' }}>
                <FitThumb data={data} design={design.template === t.id ? design : { ...design, ...templatePatch(t.id) }} /></div></div>
              <div className="px-2 py-1.5 text-[12px] font-medium">{t.label}</div>
            </button>
          ))}
        </div>
      </Card>
      <Card className="space-y-4 p-4">
        <div>
          <div className="mb-2 text-[13px] font-medium">Colour</div>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENTS.map((c) => <button key={c} type="button" aria-label={c} onClick={() => onChange({ accent: c })}
              className={cn('size-7 rounded-full ring-offset-2 ring-offset-surface transition-all', design.accent === c && 'ring-2 ring-fg')} style={{ background: c }} />)}
            <label className="relative size-7 cursor-pointer overflow-hidden rounded-full border border-line-strong" title="Custom colour"
              style={{ background: 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)' }}>
              <input type="color" value={design.accent} onChange={(e) => onChange({ accent: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" />
            </label>
          </div>
        </div>
        <div><div className="mb-1.5 text-[13px] font-medium">Fonts</div>
          <Select value={design.font} onChange={(v) => onChange({ font: v })} options={Object.entries(FONTS).map(([k, f]) => ({ value: k, label: f.label }))} /></div>
        <div>
          <div className="mb-1.5 flex justify-between text-[13px] font-medium"><span>Text size</span><span className="tabular-nums text-fg-muted">{design.size}pt</span></div>
          <input type="range" min={9} max={12} step={0.25} value={design.size} onChange={(e) => onChange({ size: Number(e.target.value) })} className="w-full accent-[var(--brand)]" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><div className="mb-1.5 text-[13px] font-medium">Spacing</div>
            <Segmented size="sm" value={design.spacing} onChange={(v) => onChange({ spacing: v })} options={[{ value: 'compact', label: 'Tight' }, { value: 'normal', label: 'Normal' }, { value: 'relaxed', label: 'Airy' }]} /></div>
          <div><div className="mb-1.5 text-[13px] font-medium">Margins</div>
            <Segmented size="sm" value={design.margins} onChange={(v) => onChange({ margins: v })} options={[{ value: 'narrow', label: 'Narrow' }, { value: 'normal', label: 'Normal' }, { value: 'wide', label: 'Wide' }]} /></div>
        </div>
      </Card>
      <Card className="overflow-hidden">
        <button type="button" onClick={() => setMore(!more)} className="flex w-full items-center gap-2 px-4 py-3 text-left">
          <span className="flex-1 text-[14px] font-semibold">More options</span><span className="text-[12px] text-fg-subtle">Paper, dates, sections</span>
          <ChevronDown className={cn('size-4 text-fg-subtle transition-transform', more && 'rotate-180')} />
        </button>
        {more && (
          <div className="space-y-4 border-t border-line p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><div className="mb-1.5 text-[13px] font-medium">Paper</div>
                <Segmented size="sm" value={design.page} onChange={(v) => onChange({ page: v })} options={[{ value: 'a4', label: 'A4' }, { value: 'letter', label: 'US Letter' }]} /></div>
              <div><div className="mb-1.5 text-[13px] font-medium">Dates</div>
                <Select value={design.date_format} onChange={(v) => onChange({ date_format: v as Design['date_format'] })}
                  options={[{ value: 'mmm_yyyy', label: 'Jan 2024' }, { value: 'mm_yyyy', label: '01/2024' }, { value: 'yyyy', label: '2024' }]} /></div>
            </div>
            <div className="flex flex-wrap gap-6">
              {tpl?.icons && <label className="flex items-center gap-2 text-[13px]"><Switch checked={design.show_icons} onChange={(v) => onChange({ show_icons: v })} />Contact icons</label>}
              <label className="flex items-center gap-2 text-[13px]"><Switch checked={design.show_links} onChange={(v) => onChange({ show_links: v })} />Show links</label>
            </div>
            <div>
              <div className="text-[13px] font-medium">Sections</div>
              <p className="mb-2 text-[12px] text-fg-muted">Reorder, hide or rename. Empty sections are left out.{design.template === 'sidebar' || design.template === 'split' ? ' Skills, education and certifications sit in the side column.' : ''}</p>
              <div className="space-y-1.5">
                {order.map((k, i) => {
                  const hidden = design.hidden.includes(k)
                  return (
                    <div key={k} className={cn('flex items-center gap-1.5 rounded-xl border border-line px-2 py-1', hidden && 'opacity-50')}>
                      <Input value={design.titles[k] ?? ''} placeholder={SECTION_LABEL[k]} className="h-8 flex-1 border-transparent bg-transparent text-[13px] shadow-none hover:border-line focus:border-line"
                        onChange={(e) => onChange({ titles: { ...design.titles, [k]: e.target.value } })} />
                      <button type="button" className="grid size-7 place-items-center rounded-lg text-fg-subtle hover:bg-surface-2" aria-label="Show or hide"
                        onClick={() => onChange({ hidden: hidden ? design.hidden.filter((x) => x !== k) : [...design.hidden, k] })}>{hidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}</button>
                      <button type="button" className="grid size-7 place-items-center rounded-lg text-fg-subtle hover:bg-surface-2 disabled:opacity-30" disabled={i === 0} onClick={() => mv(i, -1)} aria-label="Up"><ArrowUp className="size-3.5" /></button>
                      <button type="button" className="grid size-7 place-items-center rounded-lg text-fg-subtle hover:bg-surface-2 disabled:opacity-30" disabled={i === order.length - 1} onClick={() => mv(i, 1)} aria-label="Down"><ArrowDown className="size-3.5" /></button>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
