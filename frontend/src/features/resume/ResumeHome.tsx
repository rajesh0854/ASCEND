import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ClipboardPaste, Copy, FilePlus2, FileUp, MoreHorizontal, PenLine, Plus, Trash2, UserRound } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/app/PageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DropdownContent, DropdownItem, DropdownMenu, DropdownSeparator, DropdownTrigger } from '@/components/ui/dropdown'
import { Skeleton } from '@/components/ui/misc'
import { ScorePill } from '@/components/ui/score'
import { relTime } from '@/lib/utils'
import { resumeApi } from './api'
import { ImportDialog } from './ImportDialog'
import { FitThumb } from './Preview'
import { TEMPLATE, completeness } from './templates'
import type { ResumeData } from './types'

export default function ResumeHome() {
  const nav = useNavigate()
  const qc = useQueryClient()
  const list = useQuery({ queryKey: ['resumes', 'gallery'], queryFn: resumeApi.gallery })
  const profile = useQuery({ queryKey: ['resume-profile'], queryFn: resumeApi.profile })
  const [importMode, setImportMode] = useState<'pdf' | 'text' | null>(null)
  const dup = useMutation({ mutationFn: resumeApi.duplicate, onSuccess: () => qc.invalidateQueries({ queryKey: ['resumes'] }) })
  const del = useMutation({ mutationFn: resumeApi.remove, onSuccess: () => { qc.invalidateQueries({ queryKey: ['resumes'] }); toast.success('Resume deleted') } })
  const imported = async (d: ResumeData) => {
    await resumeApi.saveProfile(d)
    await qc.invalidateQueries({ queryKey: ['resume-profile'] })
    nav('/resume/new')
  }

  if (profile.isLoading || list.isLoading) return <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-80" />)}</div>
  const pct = completeness(profile.data?.data)
  const fresh = pct < 25 && !list.data?.length

  if (fresh) {
    return (
      <div className="mx-auto max-w-3xl py-4 sm:py-10">
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-gradient text-white shadow-glow"><FilePlus2 className="size-6" /></span>
          <h1 className="mt-5 text-[28px] font-semibold tracking-tight sm:text-[34px]">A resume that fits every job</h1>
          <p className="mx-auto mt-2 max-w-xl text-[15px] text-fg-muted">Add your details once. Then, for each job, paste the description and get a tailored, ATS-friendly PDF in a design you're proud of. Nothing is invented.</p>
        </div>
        <div className="mt-9 grid gap-3 sm:grid-cols-3">
          {([
            { icon: <FileUp />, title: 'Import a PDF', body: 'Upload your current resume and we read it in.', on: () => setImportMode('pdf'), primary: true },
            { icon: <ClipboardPaste />, title: 'Paste text', body: 'Copy the text from a doc or LinkedIn.', on: () => setImportMode('text') },
            { icon: <PenLine />, title: 'Fill it in', body: 'Start from a blank, guided form.', on: () => nav('/resume/profile') },
          ]).map((o) => (
            <button key={o.title} type="button" onClick={o.on}
              className={`group rounded-2xl border p-5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-pop ${o.primary ? 'border-brand/40 bg-brand/[0.04]' : 'border-line bg-surface hover:border-line-strong'}`}>
              <span className="grid size-10 place-items-center rounded-xl bg-brand/10 text-brand dark:text-violet-300 [&_svg]:size-[18px]">{o.icon}</span>
              <div className="mt-4 font-semibold">{o.title}</div>
              <div className="mt-0.5 text-[13px] text-fg-muted">{o.body}</div>
            </button>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-fg-subtle">Eight professional templates · one-page fitting · real, selectable PDF text</p>
        <ImportDialog open={!!importMode} initialMode={importMode ?? 'pdf'} onOpenChange={(o) => !o && setImportMode(null)} onImported={imported} />
      </div>
    )
  }

  const name = profile.data?.data.header.name
  return (
    <div>
      <PageHeader eyebrow="Career" title="Resumes"
        description="One set of details, a tailored resume for every job."
        actions={<>
          <Button onClick={() => nav('/resume/profile')}><UserRound />Your details</Button>
          <Button variant="primary" onClick={() => nav('/resume/new')}><Plus />New resume</Button>
        </>} />

      {pct < 60 && (
        <Card className="mb-6 flex flex-wrap items-center gap-3 border-warning/30 bg-warning/[0.05] p-4 text-[13px]">
          <span className="min-w-0 flex-1"><b>Your details are {pct}% complete.</b> <span className="text-fg-muted">Add experience, projects and skills so tailoring has more to work with.</span></span>
          <Button size="sm" onClick={() => nav('/resume/profile')}>Complete details</Button>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
        <button type="button" onClick={() => nav('/resume/new')}
          className="group flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line-strong p-6 text-center transition-colors hover:border-brand/50 hover:bg-brand/[0.03]">
          <span className="grid size-12 place-items-center rounded-2xl bg-brand/10 text-brand transition-transform group-hover:scale-105 dark:text-violet-300"><Plus className="size-5" /></span>
          <span className="font-semibold">New resume</span>
          <span className="text-[12.5px] text-fg-muted">Tailor {name ? 'your details' : 'it'} to a job in three steps</span>
        </button>
        {list.data?.map((r, i) => (
          <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
            <Link to={`/resume/${r.id}`} className="group block overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-pop">
              <div className="relative flex justify-center overflow-hidden bg-surface-2 px-5 pt-5 dark:bg-surface-3/50">
                <div className="w-full overflow-hidden rounded-t-md shadow-[0_4px_20px_rgba(0,0,0,0.12)] ring-1 ring-black/5" style={{ aspectRatio: '210 / 200' }}>
                  <FitThumb data={r.data} design={r.design} />
                </div>
                {r.match_score != null && <ScorePill score={r.match_score} className="absolute right-3 top-3 shadow-card" />}
              </div>
              <div className="flex items-start gap-2 border-t border-line p-3.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold">{r.name}</div>
                  <div className="mt-0.5 truncate text-[12px] text-fg-muted">{[r.role, r.company].filter(Boolean).join(' · ') || 'General resume'}</div>
                  <div className="mt-1.5 text-[11px] text-fg-subtle">{TEMPLATE[r.template]?.label ?? 'Clean'} · {relTime(r.updated_at)}</div>
                </div>
                <div onClick={(e) => e.preventDefault()}>
                  <DropdownMenu>
                    <DropdownTrigger asChild><button type="button" className="grid size-8 place-items-center rounded-lg text-fg-subtle hover:bg-surface-2" aria-label="More"><MoreHorizontal className="size-4" /></button></DropdownTrigger>
                    <DropdownContent>
                      <DropdownItem onSelect={() => dup.mutate(r.id)}><Copy className="size-4" />Duplicate</DropdownItem>
                      <DropdownSeparator />
                      <DropdownItem danger onSelect={() => { if (confirm(`Delete “${r.name}”? This can't be undone.`)) del.mutate(r.id) }}><Trash2 className="size-4" />Delete</DropdownItem>
                    </DropdownContent>
                  </DropdownMenu>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
