import type { ReactNode } from 'react'
import { CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/cn'

type Tone = 'info' | 'warning' | 'danger' | 'success'

const tones: Record<Tone, string> = {
  info: 'bg-surface-2 text-fg border-border',
  warning: 'bg-warning-soft border-warning/30 text-fg',
  danger: 'bg-danger-soft border-danger/30 text-fg',
  success: 'bg-success-soft border-success/30 text-fg',
}
const iconTone: Record<Tone, string> = {
  info: 'text-muted',
  warning: 'text-warning',
  danger: 'text-danger',
  success: 'text-success',
}

export function Notice({
  tone = 'info',
  title,
  children,
  className,
  role,
}: {
  tone?: Tone
  title?: ReactNode
  children?: ReactNode
  className?: string
  role?: 'alert' | 'status'
}) {
  const Icon = tone === 'success' ? CircleCheck : tone === 'info' ? Info : TriangleAlert
  return (
    <div role={role} className={cn('flex gap-3 rounded-lg border px-3.5 py-3 text-sm', tones[tone], className)}>
      <Icon aria-hidden className={cn('mt-0.5 h-4 w-4 shrink-0', iconTone[tone])} />
      <div className="min-w-0 leading-5">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cn(title ? 'mt-0.5 text-muted' : '')}>{children}</div>}
      </div>
    </div>
  )
}
