import { useQueryClient } from '@tanstack/react-query'
import {
  Flame, LogOut, Menu, Monitor, Moon, MoreHorizontal, Search, Settings as SettingsIcon, Sun, X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { DropdownContent, DropdownItem, DropdownLabel, DropdownMenu, DropdownSeparator, DropdownTrigger } from '@/components/ui/dropdown'
import { Kbd, Tooltip } from '@/components/ui/misc'
import { api } from '@/lib/api'
import { useMe, useStatus } from '@/lib/hooks'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { CommandPalette } from './CommandPalette'
import { Logo, LogoMark } from './Logo'
import { NAV_BY_PATH, NAV_GROUPS, SETTINGS_ITEM, type NavItem } from './nav'

function NavRow({ item, onClick }: { item: NavItem; onClick?: () => void }) {
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-xl px-3 py-[9px] text-[13.5px] font-medium transition-colors',
          isActive ? 'text-fg' : 'text-fg-muted hover:bg-surface-2/70 hover:text-fg',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-xl border border-line bg-surface shadow-card" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
          <item.icon className={cn('relative size-[18px] transition-colors', isActive ? 'text-brand dark:text-violet-300' : 'text-fg-subtle group-hover:text-fg-muted')} />
          <span className="relative">{item.label}</span>
        </>
      )}
    </NavLink>
  )
}

function UserMenu({ compact }: { compact?: boolean }) {
  const { data: me } = useMe()
  const { theme, setTheme } = useTheme()
  const qc = useQueryClient()
  const nav = useNavigate()
  const initials = (me?.name || me?.email || '?').split(/\s+/).map((s) => s[0]).join('').slice(0, 2).toUpperCase()
  return (
    <DropdownMenu>
      <DropdownTrigger asChild>
        <button className={cn('flex items-center gap-2.5 rounded-xl text-left transition-colors hover:bg-surface-2', compact ? 'p-1' : 'w-full p-2')}>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-gradient text-xs font-semibold text-white">{initials}</span>
          {!compact && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">{me?.name}</span>
              <span className="block truncate text-[11px] text-fg-subtle">{me?.email}</span>
            </span>
          )}
        </button>
      </DropdownTrigger>
      <DropdownContent align={compact ? 'end' : 'start'} className="w-56">
        <DropdownLabel>Theme</DropdownLabel>
        <div className="mb-1 grid grid-cols-3 gap-1 px-1">
          {([['light', Sun], ['dark', Moon], ['system', Monitor]] as const).map(([t, Icon]) => (
            <button key={t} onClick={() => setTheme(t)} className={cn('flex flex-col items-center gap-1 rounded-lg py-2 text-[11px] capitalize', theme === t ? 'bg-surface-3 text-fg' : 'text-fg-muted hover:bg-surface-2')}>
              <Icon className="size-4" />{t}
            </button>
          ))}
        </div>
        <DropdownSeparator />
        <DropdownItem onSelect={() => nav('/settings')}><SettingsIcon />Settings</DropdownItem>
        <DropdownItem
          onSelect={async () => {
            await api.post('/api/auth/logout')
            qc.clear()
            nav('/login')
          }}
        >
          <LogOut />Sign out
        </DropdownItem>
      </DropdownContent>
    </DropdownMenu>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-5 pt-6"><Logo /></div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 scrollbar-thin">
        {NAV_GROUPS.map((g, i) => (
          <div key={g.label || i}>
            {g.label && <div className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-fg-subtle/80">{g.label}</div>}
            <div className="space-y-0.5">{g.items.map((i) => <NavRow key={i.to} item={i} onClick={onNavigate} />)}</div>
          </div>
        ))}
      </nav>
      <div className="space-y-1 border-t border-line p-3">
        <NavRow item={SETTINGS_ITEM} onClick={onNavigate} />
        <UserMenu />
      </div>
    </div>
  )
}

const MOBILE_TABS = ['/', '/interview', '/tutor', '/questions'].map((p) => NAV_BY_PATH[p])

export function AppShell() {
  const [cmdOpen, setCmdOpen] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const loc = useLocation()
  const { data: status } = useStatus()

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  useEffect(() => { setDrawer(false); window.scrollTo({ top: 0 }) }, [loc.pathname])

  return (
    <div className="relative min-h-dvh">
      <div className="app-glow pointer-events-none fixed inset-0 -z-10" />
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-bg-subtle/70 backdrop-blur-xl lg:block">
        <Sidebar />
      </aside>

      {/* mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-bg lg:hidden"
              initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            >
              <button className="absolute right-3 top-5 rounded-lg p-1.5 text-fg-subtle hover:bg-surface-2" onClick={() => setDrawer(false)} aria-label="Close menu"><X className="size-5" /></button>
              <Sidebar onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        {/* top bar */}
        <header className="sticky top-0 z-20 border-b border-line bg-bg/75 backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
            <button className="rounded-lg p-1.5 text-fg-muted hover:bg-surface-2 lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu className="size-5" /></button>
            <LogoMark className="size-7 lg:hidden" />
            <button
              onClick={() => setCmdOpen(true)}
              className="ml-auto flex h-9 w-full max-w-sm items-center gap-2 rounded-xl border border-line bg-surface-2/70 px-3 text-[13px] text-fg-subtle transition-colors hover:border-line-strong lg:ml-0"
            >
              <Search className="size-4" />
              <span className="flex-1 text-left">Search questions and pages…</span>
              <span className="hidden items-center gap-0.5 sm:flex"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
            </button>
            <div className="ml-auto hidden items-center gap-2 sm:flex">
              {status && !status.llm.live && (
                <Tooltip content="No Gemini key found, so AI features use simple offline stand-ins. Add GEMINI_API_KEY to backend/.env.">
                  <span><Badge tone="warning">Offline demo</Badge></span>
                </Tooltip>
              )}
              <StreakChip />
            </div>
            <div className="lg:hidden"><UserMenu compact /></div>
          </div>
        </header>

        <main className="mx-auto max-w-[1360px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-14 lg:pt-8">
          <motion.div key={loc.pathname.split('/').slice(0, 2).join('/')} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}>
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {MOBILE_TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.to === '/'} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-medium', isActive ? 'text-fg' : 'text-fg-subtle')}>
              {({ isActive }) => (
                <>
                  <t.icon className={cn('size-5', isActive && 'text-brand dark:text-violet-300')} />
                  {t.short ?? t.label}
                </>
              )}
            </NavLink>
          ))}
          <button onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 py-2.5 text-[10.5px] font-medium text-fg-subtle">
            <MoreHorizontal className="size-5" />More
          </button>
        </div>
      </nav>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  )
}

function StreakChip() {
  const qc = useQueryClient()
  const d = qc.getQueryData<{ streak: { current: number } }>(['dashboard'])
  const n = d?.streak.current ?? 0
  return (
    <Tooltip content={`${n}-day streak — keep it alive with any activity today`}>
      <span className="flex h-8 items-center gap-1.5 rounded-xl border border-line bg-surface-2/70 px-2.5 text-[13px] font-semibold tabular-nums">
        <Flame className={cn('size-4', n ? 'text-orange-500' : 'text-fg-subtle')} />{n}
      </span>
    </Tooltip>
  )
}
