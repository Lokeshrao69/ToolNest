import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * Keeps a long list of pages (or files) to a fixed height with its own scrollbar, so a 200-page PDF doesn't push
 * the tool's settings and Run button far down the page, which happens when the window is too narrow for the
 * side-by-side layout. Focusable so keyboard users can scroll it.
 */
export function PageScroller({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        '-mx-1 max-h-[min(60vh,36rem)] overflow-y-auto rounded-lg px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        className,
      )}
    >
      {children}
    </div>
  )
}
