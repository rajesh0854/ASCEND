import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, ChevronDown, Cpu, Database, Download, KeyRound, Loader2, Mic, Monitor, Moon, RefreshCw, SlidersHorizontal, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/app/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { Progress, Segmented } from '@/components/ui/misc'
import { Select } from '@/components/ui/select'
import { api } from '@/lib/api'
import { useStatus } from '@/lib/hooks'
import { useTheme } from '@/lib/theme'

function Section({ icon, title, description, children }: { icon: React.ReactNode; title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-fg-muted [&_svg]:size-4">{icon}</span>
        <div><div className="font-semibold">{title}</div>{description && <div className="text-sm text-fg-muted">{description}</div>}</div>
      </div>
      {children}
    </Card>
  )
}

function Models() {
  const qc = useQueryClient()
  const { data: status } = useStatus()
  const llm = status?.llm
  const models = useQuery({ queryKey: ['models'], queryFn: () => api.get<{ models: { name: string; display_name: string; input_token_limit: number | null }[]; quality_model: string | null; fast_model: string | null }>('/api/system/models'), enabled: !!llm?.live })
  const [quality, setQuality] = useState('')
  const [fast, setFast] = useState('')
  useEffect(() => { if (models.data) { setQuality(models.data.quality_model ?? ''); setFast(models.data.fast_model ?? '') } }, [models.data])
  const save = useMutation({
    mutationFn: () => api.put('/api/system/llm', { quality_model: quality, fast_model: fast }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['status'] }); toast.success('Models updated') },
    onError: (e) => toast.error((e as Error).message),
  })
  const reload = useMutation({
    mutationFn: () => api.post('/api/system/llm/reload'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['status'] }); qc.invalidateQueries({ queryKey: ['models'] }) },
  })
  const opts = (models.data?.models ?? []).map((m) => ({ value: m.name, label: `${m.display_name}${m.display_name !== m.name ? ` (${m.name})` : ''}` }))
  return (
    <Section icon={<Bot />} title="AI models (Gemini)" description="Tutor, grading and resume tailoring run on Gemini. Pick which models power each tier.">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {llm?.live ? <Badge tone="success">Connected</Badge> : llm?.key_present ? <Badge tone="danger">Key present, not connected</Badge> : <Badge tone="warning">Offline mode</Badge>}
        <Button size="xs" variant="ghost" onClick={() => reload.mutate()} loading={reload.isPending}><RefreshCw />Reconnect</Button>
      </div>
      {llm?.error && <p className="mt-2 text-xs text-danger">{llm.error}</p>}
      {!llm?.key_present && (
        <div className="mt-3 rounded-xl border border-line bg-surface-2/60 p-4 text-[13px] text-fg-muted">
          Add your key to <code className="rounded bg-surface-3 px-1">backend/.env</code> as <code className="rounded bg-surface-3 px-1">GEMINI_API_KEY=…</code>, then click Reconnect (or restart the server). Until then the app runs with a built-in offline provider so you can explore everything.
        </div>
      )}
      {llm?.live && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Quality model" hint="Grading, reports, resume tailoring"><Select value={quality} onChange={setQuality} options={opts} placeholder={models.isLoading ? 'Loading…' : 'Choose a model'} /></Field>
          <Field label="Fast model" hint="Titles, prompts and quick tasks"><Select value={fast} onChange={setFast} options={opts} placeholder={models.isLoading ? 'Loading…' : 'Choose a model'} /></Field>
          <div className="flex justify-end sm:col-span-2"><Button variant="primary" onClick={() => save.mutate()} loading={save.isPending} disabled={!quality || !fast}>Save models</Button></div>
        </div>
      )}
    </Section>
  )
}

function Speech() {
  const qc = useQueryClient()
  const { data: status } = useStatus()
  const stt = status?.stt
  const load = useMutation({ mutationFn: () => api.post('/api/system/stt/load'), onSuccess: () => qc.invalidateQueries({ queryKey: ['status'] }) })
  return (
    <Section icon={<Mic />} title="Speech recognition" description="Runs entirely on this computer — your voice never leaves the machine.">
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-surface-2 p-3"><div className="text-[11px] text-fg-subtle">Engine</div><div className="font-medium">{stt?.engine ?? '—'}</div><div className="truncate text-xs text-fg-subtle">{stt?.model}</div></div>
        <div className="rounded-xl bg-surface-2 p-3"><div className="text-[11px] text-fg-subtle">Status</div>
          <div className="flex items-center gap-2 font-medium capitalize">{stt?.state === 'loading' && <Loader2 className="size-3.5 animate-spin" />}{stt?.state ?? '—'}</div>
          <div className="text-xs text-fg-subtle">{stt?.realtime_factor ? `${stt.realtime_factor}× faster than real time` : stt?.load_seconds ? `loaded in ${stt.load_seconds}s` : ''}</div>
        </div>
      </div>
      {stt?.error && <p className="mt-2 text-xs text-danger">{stt.error}</p>}
      {(stt?.state === 'idle' || stt?.state === 'error') && <Button className="mt-4" onClick={() => load.mutate()} loading={load.isPending}><Cpu />Load speech model</Button>}
    </Section>
  )
}

function Enrichment() {
  const qc = useQueryClient()
  const { data: status } = useStatus()
  const e = status?.enrichment
  const run = useMutation({ mutationFn: () => api.post('/api/system/enrich'), onSuccess: () => qc.invalidateQueries({ queryKey: ['status'] }), onError: (err) => toast.error((err as Error).message) })
  return (
    <Section icon={<Database />} title="Question bank tagging" description="Uses Gemini to classify every real question by type, difficulty and topic (≈60 calls). Until then a keyword heuristic is used.">
      {e && (
        <>
          <div className="flex justify-between text-sm"><span className="text-fg-muted">AI-tagged</span><span className="tabular-nums">{e.bank_enriched} / {e.bank_total}</span></div>
          <Progress value={e.bank_total ? (100 * e.bank_enriched) / e.bank_total : 0} className="mt-1.5" />
          {e.running && <p className="mt-2 flex items-center gap-2 text-xs text-fg-subtle"><Loader2 className="size-3 animate-spin" />Batch {e.done} of {e.total}…</p>}
          {e.error && <p className="mt-2 text-xs text-danger">{e.error}</p>}
        </>
      )}
      <Button className="mt-4" onClick={() => run.mutate()} loading={run.isPending} disabled={e?.running || !status?.llm.live}>{e?.bank_enriched ? 'Tag remaining questions' : 'Tag question bank'}</Button>
      {!status?.llm.live && <p className="mt-2 text-xs text-fg-subtle">Requires a connected Gemini key.</p>}
    </Section>
  )
}

function Password() {
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const save = useMutation({
    mutationFn: () => api.post('/api/me/password', { current: cur, new: next }),
    onSuccess: () => { setCur(''); setNext(''); toast.success('Password changed') }, onError: (e) => toast.error((e as Error).message),
  })
  return (
    <Section icon={<KeyRound />} title="Password">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Current password"><Input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
        <Field label="New password" hint="At least 4 characters"><Input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
      </div>
      <div className="mt-4 flex justify-end"><Button onClick={() => save.mutate()} loading={save.isPending} disabled={!cur || next.length < 4}>Change password</Button></div>
    </Section>
  )
}

function Advanced() {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between rounded-2xl border border-line bg-surface px-5 py-4 text-left shadow-card transition-colors hover:border-line-strong" aria-expanded={open}>
        <span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-surface-2 text-fg-muted"><SlidersHorizontal className="size-4" /></span><span><span className="block font-semibold">Advanced</span><span className="block text-sm text-fg-muted">AI models, speech engine, question tagging</span></span></span>
        <ChevronDown className={`size-4 text-fg-subtle transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="mt-4 space-y-5"><Models /><Speech /><Enrichment /></div>}
    </div>
  )
}

export default function Settings() {
  const { theme, setTheme } = useTheme()
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader eyebrow="Settings" title="Your preferences" />
      <div className="space-y-5">
        <Section icon={<Monitor />} title="Appearance">
          <Segmented value={theme} onChange={setTheme} options={[{ value: 'dark', label: <><Moon />Dark</> }, { value: 'light', label: <><Sun />Light</> }, { value: 'system', label: <><Monitor />System</> }]} />
        </Section>
        <Section icon={<Download />} title="Your data" description="Download your attempts, evaluations, notes and resumes as JSON.">
          <a href="/api/system/export" download><Button><Download />Export JSON</Button></a>
        </Section>
        <Password />
        <Advanced />
      </div>
    </div>
  )
}
