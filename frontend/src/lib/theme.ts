import { useEffect, useState } from 'react'

export type Theme = 'dark' | 'light' | 'system'
const KEY = 'ascend-theme'

export function applyTheme(t: Theme) {
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#07080c' : '#f6f6fa')
  window.dispatchEvent(new CustomEvent('ascend-theme', { detail: dark }))
}

export function getTheme(): Theme {
  try { return (localStorage.getItem(KEY) as Theme) || 'dark' } catch { return 'dark' }
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(getTheme)
  const setTheme = (t: Theme) => {
    try { localStorage.setItem(KEY, t) } catch { /* ignore */ }
    setThemeState(t)
    applyTheme(t)
  }
  useEffect(() => {
    if (theme !== 'system') return
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = () => applyTheme('system')
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [theme])
  return { theme, setTheme }
}

export function useIsDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const on = (e: Event) => setDark((e as CustomEvent).detail)
    window.addEventListener('ascend-theme', on)
    return () => window.removeEventListener('ascend-theme', on)
  }, [])
  return dark
}
