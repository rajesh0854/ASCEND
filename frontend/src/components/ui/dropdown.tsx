import { DropdownMenu as M } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const DropdownMenu = M.Root
export const DropdownTrigger = M.Trigger

export function DropdownContent({ children, align = 'end', className }: { children: ReactNode; align?: 'start' | 'end' | 'center'; className?: string }) {
  return (
    <M.Portal>
      <M.Content align={align} sideOffset={8} className={cn('z-50 min-w-48 rounded-xl border border-line bg-surface p-1 shadow-pop animate-fade-in', className)}>
        {children}
      </M.Content>
    </M.Portal>
  )
}

export function DropdownItem({ children, onSelect, danger, className }: { children: ReactNode; onSelect?: () => void; danger?: boolean; className?: string }) {
  return (
    <M.Item
      onSelect={onSelect}
      className={cn(
        'flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-surface-3 [&_svg]:size-4 [&_svg]:text-fg-subtle',
        danger && 'text-danger [&_svg]:text-danger',
        className,
      )}
    >
      {children}
    </M.Item>
  )
}

export function DropdownSeparator() {
  return <M.Separator className="my-1 h-px bg-line" />
}

export function DropdownLabel({ children }: { children: ReactNode }) {
  return <M.Label className="px-2.5 py-1.5 text-xs text-fg-subtle">{children}</M.Label>
}
