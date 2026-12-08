import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, FileUp, Loader2, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { PageHeader } from '@/components/app/PageHeader'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/misc'
import { resumeApi } from './api'
import { ContentEditor } from './ContentEditor'
import { ImportDialog } from './ImportDialog'
import type { ResumeData } from './types'

export default function ProfileEditor() {
  const qc = useQueryClient()
  const nav = useNavigate()
  const q = useQuery({ queryKey: ['resume-profile'], queryFn: resumeApi.profile })
  const [data, setData] = useState<ResumeData | null>(null)
  const [state, setState] = useState<'saved' | 'dirty' | 'saving'>('saved')
  const [importOpen, setImportOpen] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => { if (q.data && !data) setData(q.data.data) }, [q.data, data])

  const save = async (d: ResumeData) => {
    setState('saving')
    try { await resumeApi.saveProfile(d); setState('saved'); qc.invalidateQueries({ queryKey: ['resume-profile'] }) }
    catch (e) { setState('dirty'); toast.error((e as Error).message) }
  }
  const change = (d: ResumeData) => {
    setData(d); setState('dirty')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => save(d), 900)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/resume" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-fg-muted hover:text-fg"><ArrowLeft className="size-3.5" />Resumes</Link>
      <PageHeader eyebrow="Resume builder" title="Your details"
        description="Everything you've done, in one place. Each new resume starts from here and keeps what fits the job. Saved automatically."
        actions={<>
          <span className="flex items-center gap-1.5 text-xs text-fg-subtle">
            {state === 'saving' ? <><Loader2 className="size-3.5 animate-spin" />Saving</> : state === 'saved' ? <><Check className="size-3.5" />Saved</> : 'Unsaved changes'}
          </span>
          <Button onClick={() => setImportOpen(true)}><FileUp />Import resume</Button>
          {data && (data.experience.length > 0 || data.projects.length > 0) && <Button variant="primary" onClick={() => nav('/resume/new')}><Plus />New resume</Button>}
        </>} />
      {!data ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div> : <ContentEditor data={data} onChange={change} />}
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} onImported={(d) => { change(d) }} />
    </div>
  )
}
