import Editor, { loader, type Monaco, type OnMount } from '@monaco-editor/react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, Bold, CheckSquare, Code, Columns2, Download, Eye, Heading1, Heading2, Italic, Link2, List, ListTree, Loader2,
  Maximize2, Minimize2, Minus, NotebookPen, Palette, Pencil, Pin, PinOff, Plus, Search, Settings2, Sparkles, SquareCode, Table, Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { Markdown } from '@/components/app/Markdown'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { DropdownContent, DropdownItem, DropdownLabel, DropdownMenu, DropdownSeparator, DropdownTrigger } from '@/components/ui/dropdown'
import { Input } from '@/components/ui/input'
import { Chip, EmptyState, Segmented, Switch, Tooltip } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { useIsDark } from '@/lib/theme'
import type { Note } from '@/lib/types'
import { cn, relTime } from '@/lib/utils'

loader.config({ paths: { vs: '/vendor/monaco/vs' } })

// ---------------------------------------------------------------- themes & preferences

type ThemeId = 'default' | 'gray' | 'lightgray' | 'paper' | 'sepia' | 'graphite' | 'midnight'
type Palette = { label: string; dark: boolean; bg: string; fg: string; muted: string; line: string; surface2: string; accent: string }
const THEMES: Record<Exclude<ThemeId, 'default'>, Palette> = {
  gray: { label: 'Gray', dark: false, bg: '#e4e6ea', fg: '#1f2329', muted: '#5d6470', line: '#cdd1d8', surface2: '#d8dbe1', accent: '#4f46e5' },
  lightgray: { label: 'Light gray', dark: false, bg: '#f3f4f6', fg: '#1f2329', muted: '#6b7280', line: '#e1e4e8', surface2: '#e9ebee', accent: '#4f46e5' },
  paper: { label: 'Paper', dark: false, bg: '#ffffff', fg: '#16181d', muted: '#6b7280', line: '#e8e8ec', surface2: '#f4f4f6', accent: '#4f46e5' },
  sepia: { label: 'Sepia', dark: false, bg: '#f4ecd8', fg: '#3b3125', muted: '#7a6a55', line: '#e2d6bb', surface2: '#ebe1c8', accent: '#9a5b13' },
  graphite: { label: 'Graphite', dark: true, bg: '#26282c', fg: '#e6e7ea', muted: '#9a9ea8', line: '#363940', surface2: '#2f3237', accent: '#a78bfa' },
  midnight: { label: 'Midnight', dark: true, bg: '#0f1626', fg: '#dfe6f3', muted: '#8a97b0', line: '#1e2a40', surface2: '#162036', accent: '#7aa2ff' },
}
const FONTS = {
  sans: { label: 'Sans', css: "'Geist Variable', ui-sans-serif, system-ui, sans-serif" },
  serif: { label: 'Serif', css: "'Source Serif 4 Variable', Georgia, serif" },
  mono: { label: 'Mono', css: "'Geist Mono Variable', ui-monospace, monospace" },
} as const
type Prefs = { theme: ThemeId; font: keyof typeof FONTS; size: number; lineNumbers: boolean; view: 'write' | 'split' | 'preview' }
const DEFAULT_PREFS: Prefs = { theme: 'default', font: 'sans', size: 15, lineNumbers: true, view: 'split' }

function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(() => {
    try { return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem('ascend.notes.prefs') ?? '{}') } } catch { return DEFAULT_PREFS }
  })
  const update = (p: Partial<Prefs>) => setPrefs((old) => { const n = { ...old, ...p }; localStorage.setItem('ascend.notes.prefs', JSON.stringify(n)); return n })
  return [prefs, update] as const
}

function defineThemes(monaco: Monaco) {
  for (const [id, t] of Object.entries(THEMES)) {
    monaco.editor.defineTheme(`note-${id}`, {
      base: t.dark ? 'vs-dark' : 'vs', inherit: true,
      rules: [{ token: 'keyword', foreground: t.accent.slice(1) }, { token: 'strong', fontStyle: 'bold' }, { token: 'emphasis', fontStyle: 'italic' }],
      colors: {
        'editor.background': t.bg, 'editor.foreground': t.fg, 'editorLineNumber.foreground': t.muted + '99',
        'editorLineNumber.activeForeground': t.fg, 'editor.lineHighlightBackground': t.surface2 + '80', 'editor.lineHighlightBorder': '#00000000',
        'editorGutter.background': t.bg, 'editor.selectionBackground': t.accent + '33', 'editorCursor.foreground': t.accent,
        'scrollbarSlider.background': t.muted + '33',
      },
    })
  }
  monaco.editor.defineTheme('note-app-dark', { base: 'vs-dark', inherit: true, rules: [], colors: { 'editor.background': '#00000000', 'editorGutter.background': '#00000000', 'editor.lineHighlightBackground': '#ffffff08', 'editor.lineHighlightBorder': '#00000000' } })
  monaco.editor.defineTheme('note-app-light', { base: 'vs', inherit: true, rules: [], colors: { 'editor.background': '#00000000', 'editorGutter.background': '#00000000', 'editor.lineHighlightBackground': '#0000000a', 'editor.lineHighlightBorder': '#00000000' } })
}

// ---------------------------------------------------------------- toolbar actions

type Ed = Parameters<OnMount>[0]
function wrap(ed: Ed, before: string, after = before, placeholder = 'text') {
  const sel = ed.getSelection(); const model = ed.getModel()
  if (!sel || !model) return
  const text = model.getValueInRange(sel) || placeholder
  ed.executeEdits('toolbar', [{ range: sel, text: before + text + after, forceMoveMarkers: true }])
  ed.focus()
}
function prefixLines(ed: Ed, prefix: string) {
  const sel = ed.getSelection(); const model = ed.getModel()
  if (!sel || !model) return
  const edits = []
  for (let ln = sel.startLineNumber; ln <= sel.endLineNumber; ln++) {
    edits.push({ range: { startLineNumber: ln, startColumn: 1, endLineNumber: ln, endColumn: 1 }, text: prefix })
  }
  ed.executeEdits('toolbar', edits); ed.focus()
}
function insertBlock(ed: Ed, block: string) {
  const sel = ed.getSelection()
  if (!sel) return
  ed.executeEdits('toolbar', [{ range: sel, text: `\n${block}\n`, forceMoveMarkers: true }]); ed.focus()
}

function ToolBtn({ tip, onClick, children }: { tip: string; onClick: () => void; children: ReactNode }) {
  return (
    <Tooltip content={tip}>
      <button type="button" onClick={onClick} aria-label={tip}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-[var(--n-muted)] transition-colors hover:bg-[var(--n-surface2)] hover:text-[var(--n-fg)] [&_svg]:size-4">{children}</button>
    </Tooltip>
  )
}

// ---------------------------------------------------------------- editor

function headingsOf(md: string) {
  const out: { level: number; text: string; idx: number }[] = []
  let inCode = false, idx = 0
  for (const line of md.split('\n')) {
    if (/^\s*```/.test(line)) inCode = !inCode
    const m = !inCode && /^(#{1,3})\s+(.+)/.exec(line)
    if (m) out.push({ level: m[1].length, text: m[2].replace(/[*_`]/g, ''), idx: idx++ })
  }
  return out
}

function NoteEditor({ note, onDeleted }: { note: Note; onDeleted: () => void }) {
  const qc = useQueryClient()
  const appDark = useIsDark()
  const [prefs, setPrefs] = usePrefs()
  const [title, setTitle] = useState(note.title)
  const [body, setBody] = useState(note.content_md)
  const [tags, setTags] = useState(note.tags.join(', '))
  const [saved, setSaved] = useState(true)
  const [summary, setSummary] = useState<string | null>(null)
  const [focus, setFocus] = useState(false)
  const [outline, setOutline] = useState(false)
  const edRef = useRef<Ed | null>(null)
  const [ed, setEd] = useState<Ed | null>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  const view = prefs.view

  useEffect(() => {
    if (first.current) { first.current = false; return }
    setSaved(false)
    const t = setTimeout(async () => {
      await api.patch(`/api/notes/${note.id}`, { title: title || 'Untitled', content_md: body, tags: tags.split(',').map((s) => s.trim()).filter(Boolean) })
      setSaved(true)
      qc.invalidateQueries({ queryKey: ['notes'] })
    }, 700)
    return () => clearTimeout(t)
  }, [title, body, tags, note.id, qc])
  useEffect(() => {
    if (!focus) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setFocus(false) }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [focus])

  const summarize = useMutation({
    mutationFn: () => api.post<{ summary_md: string }>(`/api/notes/${note.id}/summarize`),
    onSuccess: (r) => setSummary(r.summary_md), onError: (e) => toast.error((e as Error).message),
  })
  const pin = async () => { await api.patch(`/api/notes/${note.id}`, { pinned: !note.pinned }); qc.invalidateQueries({ queryKey: ['notes'] }); qc.invalidateQueries({ queryKey: ['note', note.id] }) }
  const exportMd = () => {
    const url = URL.createObjectURL(new Blob([`# ${title || 'Untitled'}\n\n${body}`], { type: 'text/markdown' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `${(title || 'note').replace(/[^\w-]+/g, '_')}.md` })
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  const toggleTask = useCallback((i: number) => {
    let n = -1
    setBody((b) => b.replace(/^(\s*[-*+]\s+\[)( |x|X)(\])/gm, (m, a, c, z) => (++n === i ? `${a}${c === ' ' ? 'x' : ' '}${z}` : m)))
  }, [])

  const palette = prefs.theme === 'default' ? null : THEMES[prefs.theme]
  const dark = palette ? palette.dark : appDark
  const vars = (palette
    ? { '--n-bg': palette.bg, '--n-fg': palette.fg, '--n-muted': palette.muted, '--n-line': palette.line, '--n-surface2': palette.surface2,
        '--surface': palette.bg, '--surface-2': palette.surface2, '--surface-3': palette.line, '--fg': palette.fg, '--fg-muted': palette.muted,
        '--fg-subtle': palette.muted, '--line': palette.line, '--line-strong': palette.line, colorScheme: palette.dark ? "dark" : "light" } as Record<string, string>
    : { '--n-bg': 'var(--bg)', '--n-fg': 'var(--fg)', '--n-muted': 'var(--fg-muted)', '--n-line': 'var(--line)', '--n-surface2': 'var(--surface-2)' } as Record<string, string>) as CSSProperties
  const monacoTheme = palette ? `note-${prefs.theme}` : appDark ? 'note-app-dark' : 'note-app-light'
  const words = (body.match(/[A-Za-z0-9'’]+/g) ?? []).length
  const heads = useMemo(() => headingsOf(body), [body])
  const jump = (idx: number) => {
    const el = previewRef.current?.querySelectorAll('h1, h2, h3')[idx] as HTMLElement | undefined
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const ed = edRef.current
    if (ed && view !== 'preview') {
      let n = -1, inCode = false
      const line = body.split('\n').findIndex((l) => { if (/^\s*```/.test(l)) inCode = !inCode; return !inCode && /^#{1,3}\s/.test(l) && ++n === idx })
      if (line >= 0) { ed.revealLineNearTop(line + 1); ed.setPosition({ lineNumber: line + 1, column: 1 }) }
    }
  }

  const tools = ed && view !== 'preview' && (
    <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-none">
      <ToolBtn tip="Heading 1" onClick={() => prefixLines(ed, '# ')}><Heading1 /></ToolBtn>
      <ToolBtn tip="Heading 2" onClick={() => prefixLines(ed, '## ')}><Heading2 /></ToolBtn>
      <ToolBtn tip="Bold (Ctrl+B)" onClick={() => wrap(ed, '**')}><Bold /></ToolBtn>
      <ToolBtn tip="Italic (Ctrl+I)" onClick={() => wrap(ed, '_')}><Italic /></ToolBtn>
      <ToolBtn tip="Inline code" onClick={() => wrap(ed, '`', '`', 'code')}><Code /></ToolBtn>
      <ToolBtn tip="Code block" onClick={() => wrap(ed, '\n```python\n', '\n```\n', '# code')}><SquareCode /></ToolBtn>
      <span className="mx-1 h-5 w-px shrink-0 bg-[var(--n-line)]" />
      <ToolBtn tip="Bullet list" onClick={() => prefixLines(ed, '- ')}><List /></ToolBtn>
      <ToolBtn tip="Checklist" onClick={() => prefixLines(ed, '- [ ] ')}><CheckSquare /></ToolBtn>
      <ToolBtn tip="Link" onClick={() => wrap(ed, '[', '](https://)', 'link text')}><Link2 /></ToolBtn>
      <ToolBtn tip="Table" onClick={() => insertBlock(ed, '| Column | Column |\n| --- | --- |\n| Cell | Cell |')}><Table /></ToolBtn>
      <ToolBtn tip="Divider" onClick={() => insertBlock(ed, '---')}><Minus /></ToolBtn>
    </div>
  )

  const editor = (
    <Editor
      language="markdown" theme={monacoTheme} value={body} onChange={(v) => setBody(v ?? '')}
      beforeMount={defineThemes}
      onMount={(e, monaco) => {
        edRef.current = e
        setEd(e)
        e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyB, () => wrap(e, '**'))
        e.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyI, () => wrap(e, '_'))
        e.onDidScrollChange((ev) => {
          const p = previewRef.current
          if (!p || !ev.scrollTopChanged) return
          const max = e.getScrollHeight() - e.getLayoutInfo().height
          p.scrollTop = max > 0 ? (ev.scrollTop / max) * (p.scrollHeight - p.clientHeight) : 0
        })
        if (!note.content_md) e.focus()
      }}
      loading={<Loader2 className="size-5 animate-spin text-fg-subtle" />}
      options={{
        fontFamily: FONTS[prefs.font].css, fontSize: prefs.size, lineHeight: Math.round(prefs.size * 1.7), wordWrap: 'on',
        lineNumbers: prefs.lineNumbers ? 'on' : 'off', minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true,
        padding: { top: 16, bottom: 40 }, renderLineHighlight: 'line', folding: true, glyphMargin: false, lineDecorationsWidth: 12,
        lineNumbersMinChars: 3, overviewRulerLanes: 0, hideCursorInOverviewRuler: true, scrollbar: { verticalScrollbarSize: 8 },
        quickSuggestions: false, wordBasedSuggestions: 'off', unicodeHighlight: { ambiguousCharacters: false }, renderWhitespace: 'none',
      }}
    />
  )
  const preview = (
    <div ref={previewRef} className="h-full overflow-y-auto px-6 py-5 scrollbar-thin sm:px-10" style={{ fontFamily: prefs.font === 'mono' ? undefined : FONTS[prefs.font].css }}>
      {body.trim() ? <Markdown expandCode onToggleTask={toggleTask} className={cn(prefs.size >= 16 && 'text-[16px]')}>{body}</Markdown>
        : <p className="text-sm text-[var(--n-muted)]">Nothing here yet. Start writing on the left.</p>}
    </div>
  )

  return (
    <div className={cn('flex min-h-0 flex-col bg-[var(--n-bg)] text-[var(--n-fg)]', focus ? 'fixed inset-0 z-50' : 'h-full', dark && palette && 'dark')} style={vars}>
      {/* top bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--n-line)] px-3 py-2">
        <Segmented size="sm" value={view} onChange={(v) => setPrefs({ view: v })}
          options={[{ value: 'write', label: <><Pencil />Write</> }, { value: 'split', label: <><Columns2 /><span className="hidden sm:inline">Split</span></> }, { value: 'preview', label: <><Eye />Preview</> }]} />
        <div className="ml-auto flex items-center gap-0.5">
          <Tooltip content="AI revision summary"><Button size="sm" variant="ghost" onClick={() => summarize.mutate()} loading={summarize.isPending}><Sparkles /><span className="hidden md:inline">Summarize</span></Button></Tooltip>
          <Tooltip content="Outline"><Button size="icon-sm" variant="ghost" onClick={() => setOutline((o) => !o)} aria-label="Outline" className={cn(outline && 'bg-[var(--n-surface2)]')}><ListTree /></Button></Tooltip>
          <DropdownMenu>
            <Tooltip content="Theme"><DropdownTrigger asChild><Button size="icon-sm" variant="ghost" aria-label="Theme"><Palette /></Button></DropdownTrigger></Tooltip>
            <DropdownContent>
              <DropdownLabel>Note theme</DropdownLabel>
              <DropdownItem onSelect={() => setPrefs({ theme: 'default' })}><span className="size-4 rounded-full border border-line bg-gradient-to-br from-surface to-surface-3" />Match app{prefs.theme === 'default' && ' ✓'}</DropdownItem>
              {Object.entries(THEMES).map(([id, t]) => (
                <DropdownItem key={id} onSelect={() => setPrefs({ theme: id as ThemeId })}>
                  <span className="size-4 rounded-full border border-black/10" style={{ background: t.bg }} />{t.label}{prefs.theme === id && ' ✓'}
                </DropdownItem>
              ))}
            </DropdownContent>
          </DropdownMenu>
          <DropdownMenu>
            <Tooltip content="Editor options"><DropdownTrigger asChild><Button size="icon-sm" variant="ghost" aria-label="Editor options"><Settings2 /></Button></DropdownTrigger></Tooltip>
            <DropdownContent className="w-60">
              <DropdownLabel>Font</DropdownLabel>
              <div className="px-2 pb-2"><Segmented size="sm" value={prefs.font} onChange={(v) => setPrefs({ font: v })} options={Object.entries(FONTS).map(([k, f]) => ({ value: k as Prefs['font'], label: f.label }))} /></div>
              <DropdownLabel>Size · {prefs.size}px</DropdownLabel>
              <div className="px-3 pb-2"><input type="range" min={12} max={20} value={prefs.size} onChange={(e) => setPrefs({ size: Number(e.target.value) })} className="w-full accent-[var(--brand)]" /></div>
              <DropdownSeparator />
              <label className="flex items-center justify-between px-3 py-2 text-[13px]">Line numbers<Switch checked={prefs.lineNumbers} onChange={(v) => setPrefs({ lineNumbers: v })} /></label>
              <DropdownSeparator />
              <DropdownItem onSelect={exportMd}><Download className="size-4" />Download .md</DropdownItem>
              <DropdownItem onSelect={pin}>{note.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}{note.pinned ? 'Unpin' : 'Pin to top'}</DropdownItem>
              <DropdownItem danger onSelect={async () => { if (!confirm('Delete this note?')) return; await api.del(`/api/notes/${note.id}`); qc.invalidateQueries({ queryKey: ['notes'] }); onDeleted() }}><Trash2 className="size-4" />Delete note</DropdownItem>
            </DropdownContent>
          </DropdownMenu>
          <Tooltip content={focus ? 'Exit focus (Esc)' : 'Focus mode'}><Button size="icon-sm" variant="ghost" onClick={() => setFocus((f) => !f)} aria-label="Focus mode">{focus ? <Minimize2 /> : <Maximize2 />}</Button></Tooltip>
        </div>
      </div>

      {/* title */}
      <div className="border-b border-[var(--n-line)] px-5 pb-3 pt-4 sm:px-8">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Untitled"
          className="w-full bg-transparent text-[26px] font-semibold tracking-tight outline-none placeholder:text-[var(--n-muted)]" />
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Add tags, comma separated"
            className="min-w-0 flex-1 bg-transparent text-xs text-[var(--n-muted)] outline-none placeholder:text-[var(--n-muted)]/70" />
          {tools}
        </div>
      </div>

      {/* body */}
      <div className="flex min-h-0 flex-1">
        {view !== 'preview' && <div className={cn('min-w-0', view === 'split' ? 'hidden w-1/2 border-r border-[var(--n-line)] md:block' : 'flex-1')}>{editor}</div>}
        {view === 'split' && <div className="min-w-0 flex-1 md:hidden">{editor}</div>}
        {view !== 'write' && <div className={cn('min-w-0 flex-1', view === 'split' && 'hidden md:block')}>{preview}</div>}
        {outline && (
          <aside className="hidden w-56 shrink-0 overflow-y-auto border-l border-[var(--n-line)] p-3 lg:block">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--n-muted)]">Outline</div>
            {heads.length === 0 && <p className="text-xs text-[var(--n-muted)]">Add # headings to build an outline.</p>}
            {heads.map((h) => (
              <button key={h.idx} onClick={() => jump(h.idx)} style={{ paddingLeft: (h.level - 1) * 12 + 8 }}
                className="block w-full truncate rounded-md py-1 pr-2 text-left text-[12.5px] text-[var(--n-muted)] hover:bg-[var(--n-surface2)] hover:text-[var(--n-fg)]">{h.text}</button>
            ))}
          </aside>
        )}
      </div>

      {/* footer */}
      <div className="flex items-center gap-4 border-t border-[var(--n-line)] px-4 py-1.5 text-[11.5px] text-[var(--n-muted)]">
        <span>{words.toLocaleString()} words</span><span>{Math.max(1, Math.round(words / 220))} min read</span>
        <span>{body.split('\n').length} lines</span>
        <span className="ml-auto">{saved ? 'Saved' : 'Saving…'}</span>
      </div>

      <Dialog open={!!summary} onOpenChange={(o) => !o && setSummary(null)} title="Revision summary" className="max-w-2xl"
        footer={<><Button variant="ghost" onClick={() => setSummary(null)}>Close</Button><Button variant="primary" onClick={() => { setBody((b) => `${b}\n\n## Summary\n\n${summary}`); setSummary(null) }}>Append to note</Button></>}>
        {summary && <Markdown>{summary}</Markdown>}
      </Dialog>
    </div>
  )
}

// ---------------------------------------------------------------- page

export default function Notes() {
  const { noteId } = useParams()
  const nav = useNavigate()
  const qc = useQueryClient()
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('')
  const { data } = useQuery({ queryKey: ['notes', q, tag], queryFn: () => api.get<{ items: Note[]; tags: string[] }>(`/api/notes?q=${encodeURIComponent(q)}&tag=${encodeURIComponent(tag)}`) })
  const id = noteId ? Number(noteId) : null
  const active = useQuery({ queryKey: ['note', id], queryFn: () => api.get<Note>(`/api/notes/${id}`), enabled: !!id })
  const create = async () => {
    const n = await api.post<Note>('/api/notes', { title: 'Untitled', content_md: '' })
    qc.invalidateQueries({ queryKey: ['notes'] })
    nav(`/notes/${n.id}`)
  }

  return (
    <div className="-mx-4 -mb-28 -mt-6 flex h-[calc(100dvh-3.5rem-4.5rem)] sm:-mx-6 lg:-mb-12 lg:h-[calc(100dvh-3.5rem)]">
      <aside className={cn('w-full shrink-0 flex-col border-r border-line bg-surface/40 md:flex md:w-72', id ? 'hidden' : 'flex')}>
        <div className="space-y-3 p-3">
          <div className="flex gap-2">
            <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" className="h-9 pl-9 text-[13px]" /></div>
            <Button variant="primary" size="icon" onClick={create} aria-label="New note"><Plus /></Button>
          </div>
          {(data?.tags.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <Chip active={!tag} onClick={() => setTag('')}>All</Chip>
              {data!.tags.map((t) => <Chip key={t} active={tag === t} onClick={() => setTag(tag === t ? '' : t)}>#{t}</Chip>)}
            </div>
          )}
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-3 scrollbar-thin">
          {data?.items.length === 0 && <EmptyState className="mx-1 py-10" icon={<NotebookPen />} title="No notes" description="Save tutor answers or write your own revision notes." />}
          {data?.items.map((n) => (
            <button key={n.id} onClick={() => nav(`/notes/${n.id}`)} className={cn('block w-full rounded-xl px-3 py-2.5 text-left transition-colors', id === n.id ? 'bg-surface-3' : 'hover:bg-surface-2')}>
              <div className="flex items-center gap-1.5"><span className="truncate text-[13.5px] font-medium">{n.title || 'Untitled'}</span>{n.pinned && <Pin className="size-3 shrink-0 text-brand" />}</div>
              <div className="mt-0.5 line-clamp-2 text-xs text-fg-subtle">{n.content_md.replace(/[#*`>|_-]/g, '').slice(0, 140) || 'Empty note'}</div>
              <div className="mt-1 text-[10px] text-fg-subtle">{relTime(n.updated_at)}{n.tags.length ? ` · ${n.tags.map((t) => '#' + t).join(' ')}` : ''}</div>
            </button>
          ))}
        </div>
      </aside>
      <section className={cn('min-w-0 flex-1 flex-col', id ? 'flex' : 'hidden md:flex')}>
        {id && <button onClick={() => nav('/notes')} className="flex items-center gap-1.5 border-b border-line px-4 py-2 text-sm text-fg-muted md:hidden"><ArrowLeft className="size-4" />All notes</button>}
        {id && active.data ? (
          <NoteEditor key={active.data.id} note={active.data} onDeleted={() => nav('/notes')} />
        ) : (
          <div className="grid flex-1 place-items-center p-6">
            <Card className="max-w-sm p-8 text-center">
              <NotebookPen className="mx-auto size-8 text-brand" />
              <div className="mt-3 font-semibold">Your revision notebook</div>
              <p className="mt-1.5 text-sm text-fg-muted">Markdown notes with a proper editor: line numbers, themes, split preview, checklists, code, math and diagrams.</p>
              <Button variant="primary" className="mt-5" onClick={create}><Plus />New note</Button>
            </Card>
          </div>
        )}
      </section>
    </div>
  )
}
