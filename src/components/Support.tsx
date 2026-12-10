import { useEffect, useRef, useState } from 'react'
import { Coffee, X } from 'lucide-react'
import { site } from '@/config/site'
import { cn } from '@/lib/cn'
import { claimSupportPrompt, onWorkDone } from '@/lib/support'

const linkProps = { href: site.supportUrl, target: '_blank', rel: 'noopener noreferrer' } as const

/** Header button. Compact (icon only) on small screens. */
export function SupportButton({ className }: { className?: string }) {
  if (!site.supportUrl) return null
  return (
    <a
      {...linkProps}
      aria-label="Buy me a coffee (opens buymeacoffee.com)"
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-lg bg-coffee px-2.5 text-sm font-medium text-coffee-fg shadow-soft transition-[filter] hover:brightness-95',
        className,
      )}
    >
      <Coffee className="h-4 w-4" aria-hidden />
      <span className="hidden lg:inline">Buy me a coffee</span>
    </a>
  )
}

/**
 * A small, dismissible thank-you card shown after the first download of a browser session.
 * It never takes focus, closes itself after 12 s (unless in use) and is shown once per session.
 */
export function SupportPrompt() {
  const [open, setOpen] = useState(false)
  const [held, setHeld] = useState(false) // pointer over it or focus inside it
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!site.supportUrl) return
    const off = onWorkDone(() => {
      if (!claimSupportPrompt()) return
      // Let the browser's own download UI appear first.
      timer.current = window.setTimeout(() => setOpen(true), 900)
    })
    return () => {
      off()
      window.clearTimeout(timer.current)
    }
  }, [])

  // Closes by itself so it never sits on top of other buttons for long, except while in use.
  useEffect(() => {
    if (!open || held) return
    const t = window.setTimeout(() => setOpen(false), 12_000)
    return () => window.clearTimeout(t)
  }, [open, held])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null
  return (
    <aside
      aria-label="Support EverythingTool"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
      className="fixed inset-x-3 bottom-3 z-50 animate-pop-in rounded-xl border border-border bg-surface p-4 shadow-pop sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[22rem]"
    >
      <div role="status" className="flex gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-coffee text-coffee-fg">
          <Coffee className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 pr-6">
          <p className="font-medium">Done! Glad it helped.</p>
          <p className="mt-1 text-sm leading-6 text-muted">
            EverythingTool is free, with no ads and no sign-up. If it saved you some time, you can support it with a coffee.
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-lg px-3 text-sm text-muted hover:bg-surface-2 hover:text-fg">
          Maybe later
        </button>
        <a
          {...linkProps}
          onClick={() => setOpen(false)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-coffee px-3 text-sm font-medium text-coffee-fg transition-[filter] hover:brightness-95"
        >
          <Coffee className="h-4 w-4" aria-hidden />
          Buy me a coffee
        </a>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="Close"
        className="absolute top-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </aside>
  )
}
