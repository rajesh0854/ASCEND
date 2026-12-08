import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Briefcase, Check, Download, FileText, Loader2, PenLine, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input, Textarea } from '@/components/ui/input'
import { Chip, Skeleton } from '@/components/ui/misc'
import { cn } from '@/lib/utils'
import { downloadPdf, resumeApi } from './api'
import { FitThumb, ResumePreview, ReviewChanges, listChanges, resolveChange } from './Preview'
import { ACCENTS, FAMILIES, TEMPLATES, defaultDesign, templatePatch } from './templates'
import type { Design, ResumeData, ResumeFull } from './types'
import { newId } from './types'

const STEPS = ['Job', 'Design', 'Review'] as const

export default function NewResumeWizard() {
  const nav = useNavigate()
  const qc = useQueryClient()
  const profile = useQuery({ queryKey: ['resume-profile'], queryFn: resumeApi.profile })
  const [step, setStep] = useState(0)
  const [jd, setJd] = useState('')
  const [general, setGeneral] = useState(false)
  const [name, setName] = useState('')
  const [design, setDesign] = useState<Design>(() => ({ ...defaultDesign(), ...templatePatch('clean') }))
  const [family, setFamily] = useState<string>('All')
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<ResumeFull | null>(null)
  const [data, setData] = useState<ResumeData | null>(null)

  const sample = profile.data?.data
  const jdOk = general || jd.trim().length >= 80

  const create = async () => {
    setBusy(true)
    try {
      const r = await resumeApi.create({ name: name.trim() || (general ? 'General resume' : ''), jd_text: general ? '' : jd, design })
      qc.invalidateQueries({ queryKey: ['resumes'] })
      if (general) { nav(`/resume/${r.id}`, { replace: true }); return }
      const t = await resumeApi.tailor(r.id)
      setRes(t); setData(t.data); setStep(2)
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link to="/resume" className="grid size-9 place-items-center rounded-xl text-fg-muted hover:bg-surface-2 hover:text-fg" aria-label="Back"><ArrowLeft className="size-4" /></Link>
        <h1 className="text-xl font-semibold tracking-tight">New resume</h1>
        <ol className="ml-auto flex items-center gap-1.5 sm:gap-3">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-1.5 sm:gap-3">
              {i > 0 && <span className={cn('h-px w-5 sm:w-10', i <= step ? 'bg-brand' : 'bg-line-strong')} />}
              <span className={cn('flex items-center gap-2 text-[13px] font-medium', i === step ? 'text-fg' : i < step ? 'text-brand dark:text-violet-300' : 'text-fg-subtle')}>
                <span className={cn('grid size-6 place-items-center rounded-full text-[11.5px] tabular-nums',
                  i < step ? 'bg-brand text-white' : i === step ? 'bg-fg text-bg' : 'bg-surface-3 text-fg-subtle')}>{i < step ? <Check className="size-3.5" /> : i + 1}</span>
                <span className="hidden sm:inline">{s}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      {busy ? <Working /> : step === 0 ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-3xl">
          <h2 className="text-2xl font-semibold tracking-tight">Which job is this for?</h2>
          <p className="mt-1 text-[14px] text-fg-muted">Paste the job description. We'll pull out what they're looking for and fit your details to it.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[{ g: false, icon: <Briefcase />, t: 'A specific job', d: 'Tailored to one job description' }, { g: true, icon: <FileText />, t: 'General resume', d: 'Your best all-round version' }].map((o) => (
              <button key={o.t} type="button" onClick={() => setGeneral(o.g)}
                className={cn('flex items-center gap-3 rounded-2xl border p-4 text-left transition-all', general === o.g ? 'border-brand bg-brand/[0.05] ring-2 ring-brand/25' : 'border-line bg-surface hover:border-line-strong')}>
                <span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand dark:text-violet-300 [&_svg]:size-[18px]">{o.icon}</span>
                <span><span className="block text-[14px] font-semibold">{o.t}</span><span className="text-[12.5px] text-fg-muted">{o.d}</span></span>
              </button>
            ))}
          </div>
          {!general && (
            <Textarea rows={12} value={jd} onChange={(e) => setJd(e.target.value)} autoFocus placeholder="Paste the full job posting: title, company, responsibilities and requirements…"
              className="mt-4 text-[13.5px] leading-relaxed" />
          )}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex-1"><span className="mb-1 block text-[12px] font-medium text-fg-subtle">Name (optional)</span>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={general ? 'General resume' : 'Defaults to company and role'} /></label>
            <Button variant="primary" size="lg" disabled={!jdOk} onClick={() => setStep(1)}>Choose a design<ArrowRight /></Button>
          </div>
          {!general && jd.trim().length > 0 && jd.trim().length < 80 && <p className="mt-2 text-xs text-fg-subtle">Paste a bit more of the posting so the match is meaningful.</p>}
          {sample && !sample.experience.length && (
            <p className="mt-6 rounded-xl bg-warning/10 px-4 py-3 text-[13px] text-warning">Your details have no experience yet. <Link to="/resume/profile" className="font-medium underline">Add it first</Link> for a good result.</p>
          )}
        </motion.div>
      ) : step === 1 ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-wrap items-end gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-semibold tracking-tight">Pick a design</h2>
              <p className="mt-1 text-[14px] text-fg-muted">Shown with your own details. You can switch any time.</p>
            </div>
            <div className="flex flex-wrap gap-1.5">{['All', ...FAMILIES].map((f) => <Chip key={f} active={family === f} onClick={() => setFamily(f)}>{f}</Chip>)}</div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {TEMPLATES.filter((t) => family === 'All' || t.family === family).map((t) => {
              const on = design.template === t.id
              const d = on ? design : { ...design, ...templatePatch(t.id) }
              return (
                <button key={t.id} type="button" onClick={() => setDesign({ ...design, ...templatePatch(t.id) })}
                  className={cn('group overflow-hidden rounded-2xl border text-left transition-all', on ? 'border-brand ring-2 ring-brand/30' : 'border-line hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop')}>
                  <div className="bg-surface-2 p-3 dark:bg-surface-3/50">
                    <div className="overflow-hidden rounded shadow-[0_4px_18px_rgba(0,0,0,0.12)] ring-1 ring-black/5" style={{ aspectRatio: '210 / 240' }}>
                      {sample ? <FitThumb data={sample} design={d} /> : <Skeleton className="h-full" />}
                    </div>
                  </div>
                  <div className="flex items-start gap-2 p-3">
                    <div className="min-w-0 flex-1"><div className="text-[14px] font-semibold">{t.label}</div><div className="text-[11.5px] text-fg-muted">{t.blurb}</div></div>
                    {on && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-white"><Check className="size-3" /></span>}
                  </div>
                </button>
              )
            })}
          </div>
          <Card className="sticky bottom-20 z-10 mt-6 flex flex-wrap items-center gap-3 p-3.5 shadow-pop lg:bottom-4">
            <span className="text-[13px] font-medium">Colour</span>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENTS.map((c) => <button key={c} type="button" aria-label={c} onClick={() => setDesign({ ...design, accent: c })}
                className={cn('size-7 rounded-full ring-offset-2 ring-offset-surface transition-all', design.accent === c && 'ring-2 ring-fg')} style={{ background: c }} />)}
            </div>
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" onClick={() => setStep(0)}><ArrowLeft />Back</Button>
              <Button variant="primary" onClick={create}>{general ? <>Create resume<ArrowRight /></> : <><Sparkles />Tailor to this job</>}</Button>
            </div>
          </Card>
        </motion.div>
      ) : res && data ? (
        <Review res={res} data={data} setData={setData} onDone={() => nav(`/resume/${res.id}`, { replace: true })} />
      ) : null}
    </div>
  )
}

function Working() {
  const lines = ['Reading the job description', 'Finding what they care about most', 'Matching your experience', 'Rewording bullets in their language', 'Choosing your strongest projects']
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI((x) => Math.min(x + 1, lines.length - 1)), 2600); return () => clearInterval(t) }, [lines.length])
  return (
    <Card className="mx-auto mt-6 max-w-md p-8 text-center">
      <Loader2 className="mx-auto size-8 animate-spin text-brand" />
      <div className="mt-4 text-lg font-semibold">Tailoring your resume</div>
      <ul className="mx-auto mt-4 max-w-xs space-y-1.5 text-left text-[13px]">
        {lines.map((l, j) => (
          <li key={l} className={cn('flex items-center gap-2 transition-opacity', j > i && 'opacity-35')}>
            {j < i ? <Check className="size-3.5 text-success" /> : j === i ? <Loader2 className="size-3.5 animate-spin text-brand" /> : <span className="size-3.5" />}{l}
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs text-fg-subtle">Nothing is invented: employers, numbers and skills come only from your details.</p>
    </Card>
  )
}

function Review({ res, data, setData, onDone }: { res: ResumeFull; data: ResumeData; setData: (d: ResumeData) => void; onDone: () => void }) {
  const [pdf, setPdf] = useState(false)
  const [missing, setMissing] = useState(res.suggestions.missing_skills ?? [])
  const [match, setMatch] = useState(res.match)
  const saving = useRef<Promise<unknown>>(Promise.resolve())
  const save = (d: ResumeData) => {
    setData(d)
    saving.current = resumeApi.update(res.id, { data: d }).then((r) => setMatch(r.match)).catch((e) => toast.error((e as Error).message))
  }
  const changes = useMemo(() => listChanges(data), [data])
  const before = res.suggestions.score_before
  const after = match?.score
  const download = async () => {
    setPdf(true)
    try { await saving.current; await downloadPdf(res.id) } catch (e) { toast.error((e as Error).message) } finally { setPdf(false) }
  }
  const all = (accept: boolean) => save(changes.reduce((d, c) => resolveChange(d, c, accept), data))
  const addSkill = (s: string) => {
    const skills = data.skills.length ? data.skills.map((g, i) => (i === 0 ? { ...g, items: [...g.items, s] } : g)) : [{ id: newId(), group: 'Skills', items: [s] }]
    save({ ...data, skills })
    const ms = missing.filter((x) => x !== s)
    setMissing(ms)
    void resumeApi.update(res.id, { suggestions: { ...res.suggestions, missing_skills: ms } })
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <div className="min-w-0 space-y-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Review the changes</h2>
          <p className="mt-1 text-[14px] text-fg-muted">{res.role || res.analysis?.role ? <>Tailored for <b className="text-fg">{[res.role || res.analysis?.role, res.company || res.analysis?.company].filter(Boolean).join(' at ')}</b>. </> : null}Accept what sounds like you; reject the rest.</p>
        </div>

        {after != null && (
          <Card className="flex items-center gap-5 p-4">
            <div className="flex items-baseline gap-2 tabular-nums">
              {before != null && before !== after && <><span className="text-2xl font-semibold text-fg-subtle">{before}</span><ArrowRight className="size-4 self-center text-fg-subtle" /></>}
              <span className={cn('text-3xl font-semibold', after >= 70 ? 'text-success' : after >= 45 ? 'text-warning' : 'text-danger')}>{after}</span>
              <span className="text-sm text-fg-subtle">%</span>
            </div>
            <div className="min-w-0 text-[13px]"><div className="font-semibold">Keyword match</div><div className="text-fg-muted">How much of the job's language now appears on your resume.</div></div>
          </Card>
        )}

        <div className="flex items-center justify-between">
          <div className="text-[14px] font-semibold">{changes.length ? `${changes.length} change${changes.length === 1 ? '' : 's'} to review` : 'Changes'}</div>
          {changes.length > 1 && <div className="flex gap-1"><Button size="xs" variant="subtle" onClick={() => all(true)}><Check />Accept all</Button><Button size="xs" variant="ghost" onClick={() => all(false)}>Reject all</Button></div>}
        </div>
        <ReviewChanges data={data} onChange={save} />

        {missing.length > 0 && (
          <Card className="p-4">
            <div className="text-[14px] font-semibold">Skills they want that aren't in your details</div>
            <p className="mt-0.5 text-[12.5px] text-fg-muted">Kept off your resume. Add one only if it's true.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{missing.map((s) => <Button key={s} size="xs" variant="secondary" onClick={() => addSkill(s)}>+ {s}</Button>)}</div>
          </Card>
        )}
        {res.fit_notes.length > 0 && (
          <Card className="p-4">
            <div className="text-[14px] font-semibold">Notes on your fit</div>
            <ul className="mt-2 space-y-1.5 text-[13px] text-fg-muted">{res.fit_notes.map((n, i) => <li key={i} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-fg-subtle" />{n}</li>)}</ul>
          </Card>
        )}

        <div className="sticky bottom-20 z-10 flex gap-2 rounded-2xl border border-line bg-surface/95 p-3 shadow-pop backdrop-blur lg:bottom-4">
          <Button variant="primary" className="flex-1" loading={pdf} onClick={download}><Download />Download PDF</Button>
          <Button onClick={async () => { await saving.current; onDone() }}><PenLine />Fine-tune</Button>
        </div>
      </div>
      <div className="min-w-0"><div className="lg:sticky lg:top-20"><ResumePreview data={data} design={res.design} /></div></div>
    </motion.div>
  )
}
