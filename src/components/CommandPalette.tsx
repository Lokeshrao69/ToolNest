import { useEffect, useRef, useState } from 'react'
import { getTool, popularTools } from '@/registry'
import { recentStore, useLocalStore } from '@/lib/store'
import { SearchCombobox } from './SearchCombobox'

const OPEN_EVENT = 'et:open-palette'

export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_EVENT))
}

/** Ctrl/⌘+K command palette built on the native <dialog> element (focus trapping and Esc for free). */
export function CommandPalette() {
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const recent = useLocalStore(recentStore)

  useEffect(() => {
    const show = () => setOpen(true)
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      } else if (e.key === '/' && !isTyping(e.target)) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener(OPEN_EVENT, show)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(OPEN_EVENT, show)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const recentTools = recent.map(getTool).filter((t) => t !== undefined)
  const idle = recentTools.length
    ? { heading: 'Recently used', tools: recentTools.slice(0, 6) }
    : { heading: 'Popular tools', tools: popularTools().slice(0, 6) }

  return (
    <dialog
      ref={ref}
      aria-label="Search tools"
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === ref.current) setOpen(false)
      }}
      className="m-0 mx-auto mt-[12vh] w-[min(40rem,calc(100vw-1.5rem))] max-w-none overflow-visible bg-transparent p-0 text-fg backdrop:animate-fade-in open:animate-pop-in"
    >
      {open && (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-pop">
          <div>
            <SearchCombobox
              autoFocus
              placeholder="Search for a tool…"
              idleItems={idle}
              onNavigate={() => setOpen(false)}
            />
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border bg-surface-2 px-4 py-2 text-xs text-muted">
            <span>
              <Kbd>↑</Kbd> <Kbd>↓</Kbd> to move · <Kbd>Enter</Kbd> to open
            </span>
            <span>
              <Kbd>Esc</Kbd> to close
            </span>
          </div>
        </div>
      )}
    </dialog>
  )
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex min-w-5 items-center justify-center rounded border border-border-strong bg-surface px-1 font-sans text-[11px] text-muted">
      {children}
    </kbd>
  )
}
