import { Select as S } from 'radix-ui'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Option = { value: string; label: string; hint?: string }

export function Select({ value, onChange, options, placeholder, className, size = 'md' }: {
  value: string; onChange: (v: string) => void; options: Option[]; placeholder?: string; className?: string; size?: 'sm' | 'md'
}) {
  return (
    <S.Root value={value || undefined} onValueChange={onChange}>
      <S.Trigger
        className={cn(
          'inline-flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-3 text-sm text-fg transition-colors hover:border-line-strong focus:outline-none focus:ring-4 focus:ring-brand/10 data-[placeholder]:text-fg-subtle',
          size === 'sm' ? 'h-8 text-[13px]' : 'h-10',
          className,
        )}
      >
        <S.Value placeholder={placeholder} />
        <S.Icon><ChevronDown className="size-4 text-fg-subtle" /></S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content position="popper" sideOffset={6} className="z-50 max-h-80 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-pop animate-fade-in">
          <S.Viewport>
            {options.map((o) => (
              <S.Item key={o.value} value={o.value} className="relative flex cursor-pointer select-none items-center rounded-lg py-2 pl-8 pr-3 text-sm outline-none data-[highlighted]:bg-surface-3">
                <S.ItemIndicator className="absolute left-2.5"><Check className="size-3.5 text-brand" /></S.ItemIndicator>
                <S.ItemText>{o.label}</S.ItemText>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  )
}
