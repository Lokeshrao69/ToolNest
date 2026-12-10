import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowRight, FolderOpen } from 'lucide-react'
import { toolPath, toolsAccepting } from '@/registry'
import type { ToolMeta } from '@/registry/types'
import { detectFileType, type DetectedType } from '@/lib/filetype'
import { handOff } from '@/lib/handoff'
import { formatBytes } from '@/lib/format'
import { IconTile } from './ToolIcon'
import { cn } from '@/lib/cn'

/**
 * "Quick actions": the user picks or drops a file, we detect its real format from its bytes
 * and suggest compatible tools. Choosing one opens the tool with the file already loaded.
 * The file is read locally (first 512 bytes) and never uploaded.
 */
export function FileSuggest() {
  const [file, setFile] = useState<File | null>(null)
  const [detected, setDetected] = useState<DetectedType | null>(null)
  const [suggestions, setSuggestions] = useState<ToolMeta[]>([])
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  async function inspect(f: File) {
    const type = await detectFileType(f)
    setFile(f)
    setDetected(type)
    setSuggestions(toolsAccepting({ type: type?.mime ?? f.type, name: f.name }).slice(0, 6))
  }

  function open(tool: ToolMeta) {
    if (!file) return
    handOff(tool.id, [file])
    navigate(toolPath(tool))
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        const f = e.dataTransfer.files[0]
        if (f) void inspect(f)
      }}
      className={cn(
        'rounded-xl border border-dashed px-4 py-3 transition-colors',
        dragging ? 'border-accent bg-accent-soft' : 'border-border-strong',
      )}
    >
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void inspect(f)
          e.target.value = ''
        }}
      />
      {!file ? (
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted">
          <span>Not sure which tool you need?</span>
          <button type="button" onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-1.5 font-medium text-fg underline-offset-2 hover:underline">
            <FolderOpen className="h-4 w-4" aria-hidden /> Choose or drop a file
          </button>
          <span>and we’ll suggest what you can do with it.</span>
        </p>
      ) : (
        <div aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="min-w-0 truncate">
              <span className="font-medium">{file.name}</span>{' '}
              <span className="text-muted">
                · {detected?.label ?? 'Unknown format'} · {formatBytes(file.size)}
              </span>
            </p>
            <button type="button" className="text-muted hover:text-fg" onClick={() => setFile(null)}>
              Choose another
            </button>
          </div>
          {suggestions.length > 0 ? (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {suggestions.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => open(t)}
                    className="group flex w-full items-center gap-3 rounded-lg border border-border bg-surface p-2.5 text-left hover:border-border-strong"
                  >
                    <IconTile name={t.icon} category={t.category} size="sm" />
                    <span className="flex-1 text-sm font-medium">{t.name}</span>
                    <ArrowRight className="h-4 w-4 text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">No tool for this kind of file yet. You can still put it in a ZIP with the ZIP Creator.</p>
          )}
        </div>
      )}
    </div>
  )
}
