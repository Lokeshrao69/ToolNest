import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { CornerDownLeft, Search } from 'lucide-react'
import type { ToolMeta } from '@/registry/types'
import { getCategory, toolPath } from '@/registry'
import { useToolSearch } from '@/hooks/useToolSearch'
import { IconTile } from './ToolIcon'
import { cn } from '@/lib/cn'
import { trackEvent } from '@/lib/analytics'

/**
 * Accessible combobox (WAI-ARIA 1.2 pattern) listing matching tools.
 * Used both inline on the homepage and inside the command palette.
 */
export function SearchCombobox({
  placeholder,
  autoFocus,
  size = 'md',
  emptyState,
  idleItems,
  onNavigate,
  inline = false,
}: {
  placeholder: string
  autoFocus?: boolean
  size?: 'md' | 'lg'
  emptyState?: ReactNode
  /** Items shown when the query is empty (e.g. recent tools). */
  idleItems?: { heading: string; tools: ToolMeta[] }
  onNavigate?: () => void
  /** Inline mode shows the results in a floating panel only while focused. */
  inline?: boolean
}) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(!inline)
  const results = useToolSearch(query, inline ? 6 : 10).map((r) => r.tool)
  const listId = useId()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  const items = query.trim() ? results : (idleItems?.tools ?? [])
  const showPanel = open && (query.trim() !== '' || items.length > 0)

  useEffect(() => setActive(0), [query])

  useEffect(() => {
    if (!inline) return
    const onDoc = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDoc)
    return () => document.removeEventListener('pointerdown', onDoc)
  }, [inline])

  function go(tool: ToolMeta) {
    if (query.trim()) trackEvent({ name: 'search', query, results: items.length, picked: tool.id })
    onNavigate?.()
    setOpen(!inline)
    setQuery('')
    navigate(toolPath(tool))
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => (items.length ? (i + 1) % items.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (items.length ? (i - 1 + items.length) % items.length : 0))
    } else if (e.key === 'Enter') {
      const t = items[active]
      if (t) {
        e.preventDefault()
        go(t)
      } else if (query.trim()) {
        e.preventDefault()
        trackEvent({ name: 'search', query, results: 0 })
        onNavigate?.()
        navigate(`/tools?q=${encodeURIComponent(query.trim())}`)
      }
    } else if (e.key === 'Escape' && inline) {
      if (query) setQuery('')
      else setOpen(false)
    } else if (e.key === 'Home' && e.ctrlKey) {
      setActive(0)
    }
  }

  const activeId = items[active] ? `${listId}-${items[active].id}` : undefined

  return (
    <div ref={rootRef} className="relative">
      <div className="relative">
        <Search
          aria-hidden
          className={cn('pointer-events-none absolute top-1/2 -translate-y-1/2 text-subtle', size === 'lg' ? 'left-4 h-5 w-5' : 'left-3.5 h-4 w-4')}
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search tools"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showPanel ? activeId : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={cn(
            'w-full bg-transparent text-fg placeholder:text-subtle focus:outline-none [&::-webkit-search-cancel-button]:hidden',
            size === 'lg'
              ? 'h-14 rounded-xl border border-border-strong bg-surface pr-4 pl-12 text-base shadow-soft transition-shadow focus:border-accent focus:ring-4 focus:ring-ring/40'
              : 'h-12 pr-3 pl-10 text-[15px]',
          )}
        />
      </div>
      <div
        className={cn(
          inline ? 'absolute inset-x-0 top-full z-30 mt-2 animate-pop-in rounded-xl border border-border bg-surface p-1.5 shadow-pop' : 'border-t border-border p-1.5',
          !showPanel && 'hidden',
        )}
      >
        {!query.trim() && idleItems && items.length > 0 && (
          <p className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-subtle">{idleItems.heading}</p>
        )}
        <ul id={listId} role="listbox" aria-label="Matching tools" className="max-h-[min(60vh,26rem)] overflow-y-auto">
          {items.map((t, i) => (
            <li
              key={t.id}
              id={`${listId}-${t.id}`}
              role="option"
              aria-selected={i === active}
              onPointerMove={() => setActive(i)}
              onClick={() => go(t)}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left',
                i === active ? 'bg-surface-2' : '',
              )}
            >
              <IconTile name={t.icon} category={t.category} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{t.name}</span>
                <span className="block truncate text-xs text-muted">{t.description}</span>
              </span>
              <span className="hidden shrink-0 text-xs text-subtle sm:block">{getCategory(t.category)?.short}</span>
              {i === active && <CornerDownLeft aria-hidden className="h-3.5 w-3.5 shrink-0 text-subtle" />}
            </li>
          ))}
        </ul>
        {query.trim() && items.length === 0 && (
          <div className="px-3 py-6 text-center text-sm text-muted" role="status">
            {emptyState ?? <>No tools match “{query}”.</>}
          </div>
        )}
      </div>
    </div>
  )
}
