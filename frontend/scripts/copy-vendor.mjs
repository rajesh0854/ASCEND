// Copies self-hosted runtime assets (Monaco editor, Pyodide) into public/vendor so the
// coding lab works without a CDN.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public', 'vendor')
const jobs = [
  [join(root, 'node_modules/monaco-editor/min/vs'), join(out, 'monaco/vs')],
  [join(root, 'node_modules/pyodide'), join(out, 'pyodide')],
]
for (const [src, dst] of jobs) {
  if (!existsSync(src)) { console.warn('[vendor] missing', src); continue }
  if (existsSync(dst)) continue
  mkdirSync(dirname(dst), { recursive: true })
  cpSync(src, dst, { recursive: true, filter: (p) => !p.endsWith('.map') && !p.endsWith('.d.ts') && !p.endsWith('.html') })
  console.log('[vendor] copied', dst.replace(root + '/', ''))
}
if (process.argv.includes('--clean')) rmSync(out, { recursive: true, force: true })
