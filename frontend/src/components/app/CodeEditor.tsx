import Editor, { loader } from '@monaco-editor/react'
import { Loader2, Play, RotateCcw, Terminal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { runPython, warmupPython, type RunResult } from '@/lib/pyRunner'
import { useIsDark } from '@/lib/theme'
import { cn } from '@/lib/utils'

loader.config({ paths: { vs: '/vendor/monaco/vs' } })

export const PY_STARTER = `def solve():\n    # Write your solution here\n    pass\n\n\nif __name__ == "__main__":\n    print(solve())\n`

export default function CodeEditor({ value, onChange, height = 360, className }: { value: string; onChange: (v: string) => void; height?: number | string; className?: string }) {
  const dark = useIsDark()
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<RunResult | null>(null)
  const [pyReady, setPyReady] = useState(false)

  useEffect(() => { warmupPython().then(() => setPyReady(true)) }, [])

  const run = async () => {
    setRunning(true)
    setResult(null)
    setResult(await runPython(value))
    setRunning(false)
  }

  return (
    <div className={cn('overflow-hidden rounded-2xl border border-line bg-surface', className)}>
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <div className="flex items-center gap-2 text-xs text-fg-muted">
          <span className="rounded-md bg-surface-3 px-2 py-0.5 font-mono">main.py</span>
          <span className="hidden sm:inline">Python 3 · runs in your browser</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="xs" variant="ghost" onClick={() => { onChange(PY_STARTER); setResult(null) }}><RotateCcw />Reset</Button>
          <Button size="xs" variant="primary" onClick={run} loading={running} disabled={!pyReady && !running}>
            {!pyReady ? <Loader2 className="animate-spin" /> : !running && <Play />}{pyReady ? 'Run' : 'Loading Python'}
          </Button>
        </div>
      </div>
      <Editor
        height={height}
        language="python"
        theme={dark ? 'vs-dark' : 'light'}
        value={value}
        onChange={(v) => onChange(v ?? '')}
        loading={<Loader2 className="size-5 animate-spin text-fg-subtle" />}
        options={{
          fontSize: 13.5, fontFamily: 'Geist Mono Variable, ui-monospace, monospace', minimap: { enabled: false },
          scrollBeyondLastLine: false, padding: { top: 12 }, tabSize: 4, renderLineHighlight: 'gutter', automaticLayout: true,
        }}
      />
      {result && (
        <div className="border-t border-line bg-surface-2">
          <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-fg-subtle">
            <Terminal className="size-3.5" />Output
            {result.ms != null && <span className="ml-auto tabular-nums">{result.ms} ms</span>}
          </div>
          <pre className={cn('max-h-48 overflow-auto px-4 pb-3 font-mono text-[12.5px] whitespace-pre-wrap', !result.ok && 'text-danger')}>
            {result.output}{result.error ? `${result.output ? '\n' : ''}${result.error}` : ''}{!result.output && !result.error ? '(no output)' : ''}
          </pre>
        </div>
      )}
    </div>
  )
}
