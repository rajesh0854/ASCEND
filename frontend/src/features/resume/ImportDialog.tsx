import { FileUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/input'
import { Segmented } from '@/components/ui/misc'
import { resumeApi } from './api'
import type { ResumeData } from './types'

export function ImportDialog({ open, onOpenChange, onImported, initialMode = 'pdf' }: { open: boolean; onOpenChange: (o: boolean) => void; onImported: (d: ResumeData) => void; initialMode?: 'pdf' | 'text' }) {
  const [mode, setMode] = useState<'pdf' | 'text'>(initialMode)
  useEffect(() => { if (open) setMode(initialMode) }, [open, initialMode])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const done = (d: ResumeData) => { onImported(d); onOpenChange(false); setText(''); toast.success('Imported. Give it a quick check.') }
  const run = async (fn: () => Promise<{ data: ResumeData }>) => {
    setBusy(true)
    try { done((await fn()).data) } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Import your existing resume"
      description="We read it into your details. Nothing is made up; give the result a quick check.">
      <Segmented value={mode} onChange={setMode} options={[{ value: 'pdf', label: 'Upload PDF' }, { value: 'text', label: 'Paste text' }]} />
      {mode === 'pdf' ? (
        <div className="mt-4">
          <input ref={file} type="file" accept="application/pdf" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) run(() => resumeApi.importPdf(f)) }} />
          <button type="button" disabled={busy} onClick={() => file.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-line-strong px-6 py-10 text-center transition-colors hover:border-brand/50 hover:bg-brand/[0.03] disabled:opacity-60">
            <FileUp className="size-6 text-brand dark:text-violet-300" />
            <span className="text-sm font-medium">{busy ? 'Reading your resume…' : 'Choose a PDF'}</span>
            <span className="text-xs text-fg-subtle">Text-based PDFs up to 8 MB. Scanned images won't work.</span>
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <Textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the full text of your resume…" className="text-[13px]" />
          <div className="flex justify-end"><Button variant="primary" loading={busy} disabled={text.trim().length < 30} onClick={() => run(() => resumeApi.importText(text))}>Import</Button></div>
        </div>
      )}
    </Dialog>
  )
}
