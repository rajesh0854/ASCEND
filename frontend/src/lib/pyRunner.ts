// Runs Python in a Web Worker with Pyodide (self-hosted under /vendor/pyodide). Infinite loops are
// stopped by terminating the worker after a timeout.
// Blob workers have no base URL, so asset paths must be absolute.
const workerSrc = (base: string) => `
import { loadPyodide } from '${base}/vendor/pyodide/pyodide.mjs';
let py = null;
async function ensure() {
  if (!py) {
    py = await loadPyodide({ indexURL: '${base}/vendor/pyodide/' });
  }
  return py;
}
self.onmessage = async (e) => {
  const { id, code } = e.data;
  if (code === '__warmup__') { await ensure(); self.postMessage({ id, ready: true }); return; }
  const out = [];
  try {
    const p = await ensure();
    p.setStdout({ batched: (s) => out.push(s) });
    p.setStderr({ batched: (s) => out.push(s) });
    const t = performance.now();
    await p.runPythonAsync(code);
    self.postMessage({ id, ok: true, output: out.join('\\n'), ms: Math.round(performance.now() - t) });
  } catch (err) {
    self.postMessage({ id, ok: false, output: out.join('\\n'), error: String(err && err.message || err) });
  }
};
`

export type RunResult = { ok: boolean; output: string; error?: string; ms?: number }

let worker: Worker | null = null
let seq = 0
const pending = new Map<number, (r: RunResult & { ready?: boolean }) => void>()

function getWorker() {
  if (!worker) {
    worker = new Worker(URL.createObjectURL(new Blob([workerSrc(location.origin)], { type: 'text/javascript' })), { type: 'module' })
    worker.onmessage = (e) => {
      const cb = pending.get(e.data.id)
      pending.delete(e.data.id)
      cb?.(e.data)
    }
    worker.onerror = (e) => {
      const msg = `Python runtime failed to load: ${e.message || 'unknown error'}`
      for (const cb of pending.values()) cb({ ok: false, output: '', error: msg })
      pending.clear()
      worker?.terminate()
      worker = null
    }
  }
  return worker
}

export function warmupPython() {
  const id = ++seq
  return new Promise<void>((res) => { pending.set(id, () => res()); getWorker().postMessage({ id, code: '__warmup__' }) })
}

export function runPython(code: string, timeoutMs = 10_000): Promise<RunResult> {
  const id = ++seq
  return new Promise((res) => {
    const timer = setTimeout(() => {
      pending.delete(id)
      worker?.terminate()
      worker = null
      res({ ok: false, output: '', error: `Stopped after ${timeoutMs / 1000}s (possible infinite loop).` })
    }, timeoutMs)
    pending.set(id, (r) => { clearTimeout(timer); res(r) })
    getWorker().postMessage({ id, code })
  })
}
