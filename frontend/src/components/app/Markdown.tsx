import { Check, ChevronDown, Code2, Copy, Maximize2, Workflow } from 'lucide-react'
import { createContext, memo, useContext, useEffect, useState, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { Dialog } from '@/components/ui/dialog'
import { useIsDark } from '@/lib/theme'
import { cn } from '@/lib/utils'

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (node && typeof node === 'object' && 'props' in node) return textOf((node as { props: { children?: ReactNode } }).props.children)
  return ''
}

type Opts = { ready: boolean; expandCode: boolean; onToggleTask?: (index: number) => void }
const OptsCtx = createContext<Opts>({ ready: true, expandCode: false })

function TaskBox(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { onToggleTask } = useContext(OptsCtx)
  if (props.type !== 'checkbox') return <input {...props} />
  return <input type="checkbox" checked={!!props.checked} disabled={!onToggleTask} readOnly={!onToggleTask} className="task-box"
    onChange={(e) => { const all = Array.from(e.currentTarget.closest('.prose-ascend')?.querySelectorAll('input.task-box') ?? []); onToggleTask?.(all.indexOf(e.currentTarget)) }} />
}

// ---------------------------------------------------------------- Mermaid
// mermaid.render() appends a temporary node (and, on failure, a red "Syntax error" SVG) to <body>.
// We parse first, suppress error rendering, cache results and always clean up stray nodes,
// so a bad diagram can never leak onto other pages or flash while re-rendering.

type MermaidApi = typeof import('mermaid').default
let mermaidPromise: Promise<MermaidApi> | null = null
let initTheme = ''
let seq = 0
const svgCache = new Map<string, string | null>() // null = known to fail
let queue: Promise<unknown> = Promise.resolve()

function cleanupStray() {
  document.querySelectorAll('body > [id^="dmmd"], body > [id^="mmd"]').forEach((n) => n.remove())
  document.querySelectorAll('svg[aria-roledescription="error"]').forEach((svg) => {
    const top = svg.closest('body > *')
    if (top && top.id !== 'root') top.remove()
  })
}

async function renderMermaid(code: string, dark: boolean): Promise<string | null> {
  const key = `${dark ? 'd' : 'l'}|${code}`
  if (svgCache.has(key)) return svgCache.get(key)!
  mermaidPromise ??= import('mermaid').then((m) => m.default)
  const mermaid = await mermaidPromise
  // serialise renders: mermaid keeps global state
  const job = queue.then(async () => {
    const theme = dark ? 'dark' : 'neutral'
    if (initTheme !== theme) {
      mermaid.initialize({
        startOnLoad: false, securityLevel: 'strict', theme, suppressErrorRendering: true,
        fontFamily: 'Geist Variable, ui-sans-serif', flowchart: { useMaxWidth: true, htmlLabels: true },
        themeVariables: dark ? { background: 'transparent', primaryColor: '#1a1d29', primaryBorderColor: '#8b6cff', lineColor: '#6b7190', primaryTextColor: '#ecedf3' } : {},
      })
      initTheme = theme
    }
    try {
      const ok = await mermaid.parse(code, { suppressErrors: true })
      if (!ok) return null
      const { svg } = await mermaid.render(`mmd${++seq}`, code)
      return svg.includes('aria-roledescription="error"') ? null : svg
    } catch {
      return null
    } finally {
      cleanupStray()
    }
  })
  queue = job.catch(() => undefined)
  const svg = await job
  svgCache.set(key, svg)
  return svg
}

function Mermaid({ code }: { code: string }) {
  const { ready } = useContext(OptsCtx)
  const dark = useIsDark()
  const key = `${dark ? 'd' : 'l'}|${code}`
  const [svg, setSvg] = useState<string | null | undefined>(() => svgCache.get(key))
  const [showSrc, setShowSrc] = useState(false)
  const [full, setFull] = useState(false)
  useEffect(() => {
    if (!ready) return
    let alive = true
    if (svgCache.has(key)) { setSvg(svgCache.get(key)); return }
    renderMermaid(code, dark).then((s) => alive && setSvg(s))
    return () => { alive = false }
  }, [code, dark, ready, key])

  if (svg === null) {
    return (
      <div className="my-4 rounded-xl border border-line bg-surface-2/50 px-4 py-3 text-[13px] text-fg-muted">
        <div className="flex items-center gap-2"><Workflow className="size-4 text-fg-subtle" />This diagram couldn't be drawn.
          <button onClick={() => setShowSrc((s) => !s)} className="ml-auto text-xs font-medium text-fg-subtle hover:text-fg">{showSrc ? 'Hide source' : 'Show source'}</button></div>
        {showSrc && <pre className="mt-3 overflow-x-auto rounded-lg bg-surface p-3 text-xs">{code}</pre>}
      </div>
    )
  }
  if (!svg) return <div className="my-4 h-40 animate-pulse rounded-xl border border-line bg-surface-2/50" />
  return (
    <>
      <div className="group relative my-4 rounded-xl border border-line bg-surface-2/40 p-4">
        <div className="mx-auto max-h-[460px] overflow-auto [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <button onClick={() => setFull(true)} aria-label="View full size"
          className="absolute right-2 top-2 grid size-7 place-items-center rounded-lg bg-surface text-fg-subtle opacity-0 shadow-card transition-opacity hover:text-fg group-hover:opacity-100"><Maximize2 className="size-3.5" /></button>
      </div>
      <Dialog open={full} onOpenChange={setFull} title="Diagram" className="max-w-5xl">
        <div className="overflow-auto [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-none" dangerouslySetInnerHTML={{ __html: svg }} />
      </Dialog>
    </>
  )
}

// ---------------------------------------------------------------- code

function CodeBlock({ lang, children }: { lang: string; children: ReactNode }) {
  const { expandCode } = useContext(OptsCtx)
  const [open, setOpen] = useState(expandCode)
  const [copied, setCopied] = useState(false)
  const raw = textOf(children).replace(/\n$/, '')
  const lines = raw.split('\n').length
  const label = lang ? lang[0].toUpperCase() + lang.slice(1) : 'Code'
  return (
    <div className="my-4 overflow-hidden rounded-xl border border-line bg-surface-2/70">
      <div className="flex items-center gap-2 px-3 py-2">
        <button onClick={() => setOpen((o) => !o)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-[12.5px] font-medium text-fg-muted hover:text-fg">
          <Code2 className="size-4 text-brand dark:text-violet-300" />
          <span>{label}</span><span className="text-fg-subtle">· {lines} line{lines === 1 ? '' : 's'}</span>
          <span className="ml-auto flex items-center gap-1 text-[11.5px] text-fg-subtle">{open ? 'Hide code' : 'Show code'}<ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} /></span>
        </button>
        <button onClick={() => { navigator.clipboard.writeText(raw); setCopied(true); setTimeout(() => setCopied(false), 1500) }}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-fg-subtle hover:bg-surface-3 hover:text-fg">
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}{copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {open && <pre className="!m-0 overflow-x-auto border-t border-line p-4 scrollbar-thin"><code className={`hljs language-${lang}`}>{children}</code></pre>}
    </div>
  )
}

export const Markdown = memo(function Markdown({ children, className, ready = true, expandCode = false, onToggleTask }: {
  children: string; className?: string; ready?: boolean; expandCode?: boolean; onToggleTask?: (index: number) => void
}) {
  return (
    <OptsCtx.Provider value={{ ready, expandCode, onToggleTask }}>
      <div className={cn('prose-ascend', className)}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[[rehypeHighlight, { detect: false, plainText: ['mermaid', 'text', 'txt'] }], rehypeKatex]}
          components={{
            pre: ({ children }) => <>{children}</>,
            code: ({ className, children }) => {
              const m = /language-([\w-]+)/.exec(className || '')
              const lang = m?.[1] ?? ''
              const isBlock = !!m || textOf(children).includes('\n')
              if (!isBlock) return <code>{children}</code>
              if (lang === 'mermaid') return <Mermaid code={textOf(children).trim()} />
              return <CodeBlock lang={lang}>{children}</CodeBlock>
            },
            input: (props) => <TaskBox {...(props as React.InputHTMLAttributes<HTMLInputElement>)} />,
            a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer noopener">{children}</a>,
          }}
        >
          {children}
        </ReactMarkdown>
      </div>
    </OptsCtx.Provider>
  )
})
