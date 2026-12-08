import { ArrowDown, ArrowUp, Check, ChevronDown, Eye, EyeOff, Lock, Plus, Sparkles, Trash2, Undo2, Unlock, Wand2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DropdownContent, DropdownItem, DropdownMenu, DropdownTrigger } from '@/components/ui/dropdown'
import { Input, Textarea } from '@/components/ui/input'
import { Tooltip } from '@/components/ui/misc'
import { cn } from '@/lib/utils'
import type { Bullet, ResumeData } from './types'
import { newId } from './types'

export type BulletAction = 'rewrite' | 'stronger' | 'shorten' | 'metric'
export type EditorTools = { bullet?: (text: string, action: BulletAction, context: string) => Promise<string> }

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir
  if (j < 0 || j >= arr.length) return arr
  const a = [...arr]
  ;[a[i], a[j]] = [a[j], a[i]]
  return a
}

function Section({ title, count, children, onAdd, addLabel, defaultOpen = false }: {
  title: string; count?: number; children: ReactNode; onAdd?: () => void; addLabel?: string; defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-2xl border border-line bg-surface shadow-card">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-4 py-3 text-left">
        <span className="flex-1 text-[14px] font-semibold">{title}</span>
        {count != null && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] tabular-nums text-fg-muted">{count}</span>}
        <ChevronDown className={cn('size-4 text-fg-subtle transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-3 border-t border-line p-4">
          {children}
          {onAdd && <Button size="sm" variant="ghost" onClick={onAdd}><Plus />{addLabel ?? 'Add'}</Button>}
        </div>
      )}
    </div>
  )
}

function Mini({ label, value, onChange, placeholder, className }: { label: string; value?: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1 block text-[11px] font-medium text-fg-subtle">{label}</span>
      <Input value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-9 text-[13px]" />
    </label>
  )
}

function IconBtn({ tip, onClick, children, active, disabled }: { tip: string; onClick: () => void; children: ReactNode; active?: boolean; disabled?: boolean }) {
  return (
    <Tooltip content={tip}>
      <button type="button" onClick={onClick} disabled={disabled} aria-label={tip}
        className={cn('grid size-7 place-items-center rounded-lg text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg disabled:opacity-30 [&_svg]:size-3.5',
          active && 'text-brand dark:text-violet-300')}>{children}</button>
    </Tooltip>
  )
}

function ItemBar({ i, n, onMove, onDelete, locked, onLock, hidden, onHide }: {
  i: number; n: number; onMove: (d: -1 | 1) => void; onDelete: () => void; locked?: boolean; onLock?: () => void; hidden?: boolean; onHide?: () => void
}) {
  return (
    <div className="flex items-center gap-0.5">
      {onHide && <IconBtn tip={hidden ? 'Hidden on this resume. Click to show' : 'Hide on this resume'} onClick={onHide}>{hidden ? <EyeOff /> : <Eye />}</IconBtn>}
      {onLock && <IconBtn tip={locked ? 'Locked: AI won’t change it' : 'Lock so the AI won’t change it'} onClick={onLock} active={locked}>{locked ? <Lock /> : <Unlock />}</IconBtn>}
      <IconBtn tip="Move up" onClick={() => onMove(-1)} disabled={i === 0}><ArrowUp /></IconBtn>
      <IconBtn tip="Move down" onClick={() => onMove(1)} disabled={i === n - 1}><ArrowDown /></IconBtn>
      <IconBtn tip="Remove" onClick={onDelete}><Trash2 /></IconBtn>
    </div>
  )
}

const ACTIONS: { id: BulletAction; label: string }[] = [
  { id: 'rewrite', label: 'Rewrite for this job' }, { id: 'stronger', label: 'Make it stronger' },
  { id: 'shorten', label: 'Shorten' }, { id: 'metric', label: 'Suggest a metric' },
]

function BulletRow({ b, onChange, onDelete, onMove, i, n, context, tools, parentLocked }: {
  b: Bullet; onChange: (b: Bullet) => void; onDelete: () => void; onMove: (d: -1 | 1) => void; i: number; n: number
  context: string; tools?: EditorTools; parentLocked?: boolean
}) {
  const [busy, setBusy] = useState(false)
  const run = async (a: BulletAction) => {
    if (!tools?.bullet || !b.text.trim()) return
    setBusy(true)
    try {
      const text = await tools.bullet(b.text, a, context)
      if (text === b.text) toast('No change suggested')
      else onChange({ ...b, text, ai: true, original: b.original ?? b.text })
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  const locked = b.locked || parentLocked
  return (
    <div className={cn('rounded-xl border p-2', b.ai && b.original ? 'border-brand/40 bg-brand/[0.04]' : 'border-line bg-surface-2/40')}>
      <div className="flex gap-2">
        <Textarea value={b.text} rows={2} onChange={(e) => onChange({ ...b, text: e.target.value })} placeholder="Start with an action verb: Built, Led, Reduced…"
          className="min-h-0 flex-1 resize-y border-0 bg-transparent p-1 text-[13px] leading-relaxed shadow-none focus-visible:ring-0" />
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          <div className="flex">
            {tools?.bullet && (
              <DropdownMenu>
                <DropdownTrigger asChild>
                  <button type="button" disabled={busy || locked} aria-label="AI actions"
                    className="grid size-7 place-items-center rounded-lg text-brand hover:bg-brand/10 disabled:opacity-30 dark:text-violet-300 [&_svg]:size-3.5">
                    {busy ? <Sparkles className="animate-pulse" /> : <Wand2 />}
                  </button>
                </DropdownTrigger>
                <DropdownContent>{ACTIONS.map((a) => <DropdownItem key={a.id} onSelect={() => run(a.id)}>{a.label}</DropdownItem>)}</DropdownContent>
              </DropdownMenu>
            )}
            <IconBtn tip={b.locked ? 'Locked' : 'Lock this bullet'} onClick={() => onChange({ ...b, locked: !b.locked })} active={b.locked}>{b.locked ? <Lock /> : <Unlock />}</IconBtn>
          </div>
          <div className="flex">
            <IconBtn tip="Up" onClick={() => onMove(-1)} disabled={i === 0}><ArrowUp /></IconBtn>
            <IconBtn tip="Down" onClick={() => onMove(1)} disabled={i === n - 1}><ArrowDown /></IconBtn>
            <IconBtn tip="Remove" onClick={onDelete}><Trash2 /></IconBtn>
          </div>
        </div>
      </div>
      {b.ai && b.original && b.original !== b.text && (
        <div className="mt-1.5 flex flex-wrap items-start gap-2 rounded-lg bg-surface px-2.5 py-2 text-[12px]">
          <span className="min-w-0 flex-1 text-fg-muted"><b className="text-fg-subtle">Was: </b><span className="line-through decoration-fg-subtle/50">{b.original}</span></span>
          <span className="flex gap-1">
            <Button size="xs" variant="subtle" onClick={() => onChange({ id: b.id, text: b.text, locked: b.locked })}><Check />Keep</Button>
            <Button size="xs" variant="ghost" onClick={() => onChange({ id: b.id, text: b.original!, locked: b.locked })}><Undo2 />Revert</Button>
          </span>
        </div>
      )}
    </div>
  )
}

function Bullets({ bullets, onChange, context, tools, parentLocked }: { bullets: Bullet[]; onChange: (b: Bullet[]) => void; context: string; tools?: EditorTools; parentLocked?: boolean }) {
  return (
    <div className="space-y-2">
      <div className="text-[11px] font-medium text-fg-subtle">Bullet points</div>
      {bullets.map((b, i) => (
        <BulletRow key={b.id} b={b} i={i} n={bullets.length} context={context} tools={tools} parentLocked={parentLocked}
          onChange={(nb) => onChange(bullets.map((x) => (x.id === b.id ? nb : x)))}
          onDelete={() => onChange(bullets.filter((x) => x.id !== b.id))}
          onMove={(d) => onChange(move(bullets, i, d))} />
      ))}
      <Button size="xs" variant="ghost" onClick={() => onChange([...bullets, { id: newId(), text: '' }])}><Plus />Add bullet</Button>
    </div>
  )
}

/** Count and resolve the AI's pending edits (bullets that still carry an `original`). */
export function pendingChanges(d: ResumeData) {
  let n = d.summary_ai && d.summary_original != null && d.summary_original !== d.summary ? 1 : 0
  for (const e of [...d.experience, ...d.projects]) n += e.bullets.filter((b) => b.ai && b.original && b.original !== b.text).length
  return n
}
export function resolveAll(d: ResumeData, keep: boolean): ResumeData {
  const fix = (b: Bullet): Bullet => (b.ai && b.original != null ? { id: b.id, text: keep ? b.text : b.original, locked: b.locked } : b)
  const n = structuredClone(d)
  if (n.summary_ai && n.summary_original != null) { if (!keep) n.summary = n.summary_original }
  delete n.summary_ai; delete n.summary_original
  n.experience = n.experience.map((e) => ({ ...e, bullets: e.bullets.map(fix) }))
  n.projects = n.projects.map((p) => ({ ...p, bullets: p.bullets.map(fix) }))
  return n
}

export function ContentEditor({ data, onChange, tools, tailored }: { data: ResumeData; onChange: (d: ResumeData) => void; tools?: EditorTools; tailored?: boolean }) {
  const set = <K extends keyof ResumeData>(k: K, v: ResumeData[K]) => onChange({ ...data, [k]: v })
  const h = data.header
  const setH = (k: keyof typeof h, v: string) => set('header', { ...h, [k]: v })
  const upd = <T extends { id: string }>(k: keyof ResumeData, arr: T[], id: string, patch: Partial<T>) =>
    set(k, arr.map((x) => (x.id === id ? { ...x, ...patch } : x)) as never)

  return (
    <div className="space-y-3">
      <Section title="Header" defaultOpen>
        <div className="grid gap-3 sm:grid-cols-2">
          <Mini label="Full name" value={h.name} onChange={(v) => setH('name', v)} />
          <Mini label="Headline" value={h.headline} onChange={(v) => setH('headline', v)} placeholder="Senior ML Engineer" />
          <Mini label="Email" value={h.email} onChange={(v) => setH('email', v)} />
          <Mini label="Phone" value={h.phone} onChange={(v) => setH('phone', v)} />
          <Mini label="Location" value={h.location} onChange={(v) => setH('location', v)} placeholder="Bengaluru, India" />
        </div>
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-fg-subtle">Links (LinkedIn, GitHub, portfolio)</div>
          {h.links.map((l, i) => (
            <div key={l.id} className="flex items-end gap-2">
              <Mini className="w-28" label="Label" value={l.label} onChange={(v) => set('header', { ...h, links: h.links.map((x) => (x.id === l.id ? { ...x, label: v } : x)) })} />
              <Mini className="flex-1" label="URL" value={l.url} onChange={(v) => set('header', { ...h, links: h.links.map((x) => (x.id === l.id ? { ...x, url: v } : x)) })} />
              <ItemBar i={i} n={h.links.length} onMove={(d) => set('header', { ...h, links: move(h.links, i, d) })} onDelete={() => set('header', { ...h, links: h.links.filter((x) => x.id !== l.id) })} />
            </div>
          ))}
          <Button size="xs" variant="ghost" onClick={() => set('header', { ...h, links: [...h.links, { id: newId(), label: '', url: '' }] })}><Plus />Add link</Button>
        </div>
      </Section>

      <Section title="Summary" defaultOpen={tailored}>
        <Textarea rows={4} value={data.summary} onChange={(e) => onChange({ ...data, summary: e.target.value })} className="text-[13px] leading-relaxed"
          placeholder="Two or three sentences: who you are, what you're great at, what you're looking for." />
        {data.summary_ai && data.summary_original != null && data.summary_original !== data.summary && (
          <div className="flex flex-wrap items-start gap-2 rounded-lg border border-brand/30 bg-brand/[0.04] px-3 py-2 text-[12px]">
            <span className="min-w-0 flex-1 text-fg-muted"><b className="text-fg-subtle">Was: </b>{data.summary_original}</span>
            <span className="flex gap-1">
              <Button size="xs" variant="subtle" onClick={() => { const n = { ...data }; delete n.summary_ai; delete n.summary_original; onChange(n) }}><Check />Keep</Button>
              <Button size="xs" variant="ghost" onClick={() => { const n = { ...data, summary: data.summary_original! }; delete n.summary_ai; delete n.summary_original; onChange(n) }}><Undo2 />Revert</Button>
            </span>
          </div>
        )}
      </Section>

      <Section title="Experience" count={data.experience.length} defaultOpen={tailored} addLabel="Add job"
        onAdd={() => set('experience', [...data.experience, { id: newId(), company: '', role: '', start: '', end: '', bullets: [{ id: newId(), text: '' }] }])}>
        {data.experience.map((e, i) => (
          <div key={e.id} className="rounded-xl border border-line p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="truncate text-[13px] font-semibold">{e.role || 'New role'}{e.company && <span className="font-normal text-fg-muted"> · {e.company}</span>}</div>
              <ItemBar i={i} n={data.experience.length} onMove={(d) => set('experience', move(data.experience, i, d))}
                onDelete={() => set('experience', data.experience.filter((x) => x.id !== e.id))}
                locked={e.locked} onLock={() => upd('experience', data.experience, e.id, { locked: !e.locked })} />
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Mini label="Role" value={e.role} onChange={(v) => upd('experience', data.experience, e.id, { role: v })} />
              <Mini label="Company" value={e.company} onChange={(v) => upd('experience', data.experience, e.id, { company: v })} />
              <Mini label="Location" value={e.location} onChange={(v) => upd('experience', data.experience, e.id, { location: v })} />
              <div className="grid grid-cols-2 gap-2">
                <Mini label="Start (YYYY-MM)" value={e.start} onChange={(v) => upd('experience', data.experience, e.id, { start: v })} placeholder="2022-01" />
                <Mini label="End (blank = now)" value={e.end} onChange={(v) => upd('experience', data.experience, e.id, { end: v })} placeholder="Present" />
              </div>
            </div>
            <div className="mt-3">
              <Bullets bullets={e.bullets} tools={tools} parentLocked={e.locked} context={`${e.role} at ${e.company}`}
                onChange={(b) => upd('experience', data.experience, e.id, { bullets: b })} />
            </div>
          </div>
        ))}
      </Section>

      <Section title="Projects" count={data.projects.length} defaultOpen={tailored} addLabel="Add project"
        onAdd={() => set('projects', [...data.projects, { id: newId(), name: '', tech: '', bullets: [] }])}>
        {data.projects.map((p, i) => (
          <div key={p.id} className={cn('rounded-xl border border-line p-3', p.hidden && 'opacity-60')}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="truncate text-[13px] font-semibold">{p.name || 'New project'}{p.hidden && <span className="ml-2 text-[11px] font-normal text-fg-subtle">hidden on this resume</span>}</div>
              <ItemBar i={i} n={data.projects.length} onMove={(d) => set('projects', move(data.projects, i, d))}
                onDelete={() => set('projects', data.projects.filter((x) => x.id !== p.id))}
                locked={p.locked} onLock={() => upd('projects', data.projects, p.id, { locked: !p.locked })}
                hidden={p.hidden} onHide={() => upd('projects', data.projects, p.id, { hidden: !p.hidden })} />
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Mini label="Name" value={p.name} onChange={(v) => upd('projects', data.projects, p.id, { name: v })} />
              <Mini label="Tech stack" value={p.tech} onChange={(v) => upd('projects', data.projects, p.id, { tech: v })} placeholder="Python, LangChain, FAISS" />
              <Mini label="Link" value={p.link} onChange={(v) => upd('projects', data.projects, p.id, { link: v })} className="sm:col-span-2" />
            </div>
            <label className="mt-2.5 block">
              <span className="mb-1 block text-[11px] font-medium text-fg-subtle">Description (optional)</span>
              <Textarea rows={2} value={p.description ?? ''} onChange={(ev) => upd('projects', data.projects, p.id, { description: ev.target.value })} className="text-[13px]" />
            </label>
            <div className="mt-3">
              <Bullets bullets={p.bullets} tools={tools} parentLocked={p.locked} context={`Project ${p.name} (${p.tech ?? ''})`}
                onChange={(b) => upd('projects', data.projects, p.id, { bullets: b })} />
            </div>
          </div>
        ))}
      </Section>

      <Section title="Skills" count={data.skills.length} addLabel="Add skill group"
        onAdd={() => set('skills', [...data.skills, { id: newId(), group: '', items: [] }])}>
        {data.skills.map((g, i) => (
          <div key={g.id} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Mini className="sm:w-40" label="Group" value={g.group} onChange={(v) => upd('skills', data.skills, g.id, { group: v })} placeholder="Languages" />
            <SkillItems value={g.items} onChange={(items) => upd('skills', data.skills, g.id, { items })} />
            <ItemBar i={i} n={data.skills.length} onMove={(d) => set('skills', move(data.skills, i, d))} onDelete={() => set('skills', data.skills.filter((x) => x.id !== g.id))} />
          </div>
        ))}
      </Section>

      <Section title="Education" count={data.education.length} addLabel="Add education"
        onAdd={() => set('education', [...data.education, { id: newId(), school: '', degree: '' }])}>
        {data.education.map((e, i) => (
          <div key={e.id} className="rounded-xl border border-line p-3">
            <div className="mb-1 flex justify-end"><ItemBar i={i} n={data.education.length} onMove={(d) => set('education', move(data.education, i, d))} onDelete={() => set('education', data.education.filter((x) => x.id !== e.id))} /></div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Mini label="Degree" value={e.degree} onChange={(v) => upd('education', data.education, e.id, { degree: v })} />
              <Mini label="School" value={e.school} onChange={(v) => upd('education', data.education, e.id, { school: v })} />
              <Mini label="Location" value={e.location} onChange={(v) => upd('education', data.education, e.id, { location: v })} />
              <div className="grid grid-cols-2 gap-2">
                <Mini label="Start" value={e.start} onChange={(v) => upd('education', data.education, e.id, { start: v })} />
                <Mini label="End" value={e.end} onChange={(v) => upd('education', data.education, e.id, { end: v })} />
              </div>
              <Mini className="sm:col-span-2" label="Details (GPA, honours)" value={e.details} onChange={(v) => upd('education', data.education, e.id, { details: v })} />
            </div>
          </div>
        ))}
      </Section>

      <Section title="Certifications" count={data.certifications.length} addLabel="Add certification"
        onAdd={() => set('certifications', [...data.certifications, { id: newId(), name: '' }])}>
        {data.certifications.map((c, i) => (
          <div key={c.id} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <Mini className="flex-1" label="Name" value={c.name} onChange={(v) => upd('certifications', data.certifications, c.id, { name: v })} />
            <Mini className="sm:w-36" label="Issuer" value={c.issuer} onChange={(v) => upd('certifications', data.certifications, c.id, { issuer: v })} />
            <Mini className="sm:w-28" label="Date" value={c.date} onChange={(v) => upd('certifications', data.certifications, c.id, { date: v })} />
            <ItemBar i={i} n={data.certifications.length} onMove={(d) => set('certifications', move(data.certifications, i, d))} onDelete={() => set('certifications', data.certifications.filter((x) => x.id !== c.id))} />
          </div>
        ))}
      </Section>

      <Section title="Achievements" count={data.achievements.length} addLabel="Add achievement"
        onAdd={() => set('achievements', [...data.achievements, { id: newId(), text: '' }])}>
        {data.achievements.map((a, i) => (
          <div key={a.id} className="flex items-start gap-2">
            <Textarea rows={1} value={a.text} onChange={(e) => upd('achievements', data.achievements, a.id, { text: e.target.value })} className="min-h-9 flex-1 text-[13px]" />
            <ItemBar i={i} n={data.achievements.length} onMove={(d) => set('achievements', move(data.achievements, i, d))} onDelete={() => set('achievements', data.achievements.filter((x) => x.id !== a.id))} />
          </div>
        ))}
      </Section>

      <Section title="Custom sections" count={data.custom.length} addLabel="Add section (Publications, Languages, Volunteering…)"
        onAdd={() => set('custom', [...data.custom, { id: newId(), title: '', items: [{ id: newId(), text: '' }] }])}>
        {data.custom.map((c, i) => (
          <div key={c.id} className="space-y-2 rounded-xl border border-line p-3">
            <div className="flex items-end gap-2">
              <Mini className="flex-1" label="Section title" value={c.title} onChange={(v) => upd('custom', data.custom, c.id, { title: v })} placeholder="Publications" />
              <ItemBar i={i} n={data.custom.length} onMove={(d) => set('custom', move(data.custom, i, d))} onDelete={() => set('custom', data.custom.filter((x) => x.id !== c.id))} />
            </div>
            {c.items.map((x) => (
              <div key={x.id} className="flex items-start gap-2">
                <Textarea rows={1} value={x.text} className="min-h-9 flex-1 text-[13px]"
                  onChange={(e) => upd('custom', data.custom, c.id, { items: c.items.map((y) => (y.id === x.id ? { ...y, text: e.target.value } : y)) })} />
                <IconBtn tip="Remove" onClick={() => upd('custom', data.custom, c.id, { items: c.items.filter((y) => y.id !== x.id) })}><Trash2 /></IconBtn>
              </div>
            ))}
            <Button size="xs" variant="ghost" onClick={() => upd('custom', data.custom, c.id, { items: [...c.items, { id: newId(), text: '' }] })}><Plus />Add line</Button>
          </div>
        ))}
      </Section>
    </div>
  )
}

/** Comma-separated skills, kept as text while typing so commas and spaces don't get eaten. */
function SkillItems({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState(value.join(', '))
  const [last, setLast] = useState(value)
  if (value !== last && value.join(', ') !== text.split(',').map((s) => s.trim()).filter(Boolean).join(', ')) {
    setLast(value); setText(value.join(', '))
  }
  return (
    <label className="block flex-1">
      <span className="mb-1 block text-[11px] font-medium text-fg-subtle">Skills, comma separated</span>
      <Input value={text} className="h-9 text-[13px]" placeholder="Python, PyTorch, SQL"
        onChange={(e) => { setText(e.target.value); const v = e.target.value.split(',').map((s) => s.trim()).filter(Boolean); setLast(v); onChange(v) }} />
    </label>
  )
}
