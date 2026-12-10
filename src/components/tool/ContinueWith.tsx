import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ChevronDown, Workflow } from 'lucide-react'
import { toolPath, toolsAccepting } from '@/registry'
import { handOff } from '@/lib/handoff'
import { IconTile } from '@/components/ToolIcon'

/**
 * Tool chaining: sends result files straight into another compatible tool, in memory,
 * without downloading and re-uploading.
 */
export function ContinueWith({ files, fromToolId, label = 'Continue with…' }: { files: File[]; fromToolId: string; label?: string }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const ref = useRef<HTMLDivElement>(null)
  const first = files[0]
  const options = first ? toolsAccepting(first, fromToolId).filter((t, i, arr) => arr.findIndex((x) => x.component === t.component && JSON.stringify(x.preset) === JSON.stringify(t.preset)) === i) : []

  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  if (options.length === 0) return null
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-border-strong bg-surface px-3.5 text-sm font-medium shadow-soft hover:bg-surface-2"
      >
        <Workflow className="h-4 w-4" aria-hidden />
        {label}
        <ChevronDown className="h-4 w-4 text-subtle" aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 bottom-full z-30 mb-2 w-72 animate-pop-in rounded-xl border border-border bg-surface p-1.5 shadow-pop sm:top-full sm:bottom-auto sm:mt-2 sm:mb-0">
          <p className="px-2.5 pt-1 pb-1.5 text-xs text-muted">
            Send {files.length === 1 ? 'the result' : `${files.length} results`} to another tool — no re-upload needed.
          </p>
          <ul>
            {options.slice(0, 8).map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => {
                    handOff(t.id, files)
                    navigate(toolPath(t))
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-surface-2"
                >
                  <IconTile name={t.icon} category={t.category} size="sm" />
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
