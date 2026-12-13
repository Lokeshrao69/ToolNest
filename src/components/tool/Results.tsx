import { cn } from '@/lib/cn'
import { useMemo, useState } from 'react'
import { CircleCheck, Download, FileText, RotateCcw } from 'lucide-react'
import { downloadBlob, uniqueName } from '@/lib/download'
import { formatBytes, formatPercent, savedRatio } from '@/lib/format'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Progress'
import { ContinueWith } from './ContinueWith'

export interface OutputFile {
  name: string
  blob: Blob
  /** Size of the corresponding input, to show savings. */
  originalSize?: number
  note?: string
  /** Show the note as a warning. */
  warn?: boolean
}

/** Shows finished output files with sizes, downloads, ZIP-all and "continue with" chaining. */
export function Results({
  outputs: given,
  toolId,
  zipName,
  onReset,
  resetLabel = 'Start over',
  summary,
}: {
  outputs: OutputFile[]
  toolId: string
  zipName: string
  onReset: () => void
  resetLabel?: string
  summary?: string
}) {
  const [zipping, setZipping] = useState(false)
  // Two outputs can share a name (the same range typed twice in Split, or two inputs called
  // "scan.pdf"). Inside a ZIP the second would silently replace the first, so number them.
  const outputs = useMemo(() => {
    const taken = new Set<string>()
    return given.map((o) => ({ ...o, name: uniqueName(o.name, taken) }))
  }, [given])
  const files = useMemo(() => outputs.map((o) => new File([o.blob], o.name, { type: o.blob.type })), [outputs])

  async function downloadAll() {
    setZipping(true)
    try {
      const { createZip } = await import('@/lib/zip')
      const zip = await createZip(outputs.map((o) => ({ path: o.name, data: o.blob })), 0)
      downloadBlob(zip, zipName)
    } finally {
      setZipping(false)
    }
  }

  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-sm font-medium text-success">
        <CircleCheck className="h-4 w-4" aria-hidden />
        {summary ?? (outputs.length === 1 ? 'Your file is ready.' : `${outputs.length} files are ready.`)}
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {outputs.map((o, i) => {
          const ratio = o.originalSize ? savedRatio(o.originalSize, o.blob.size) : null
          return (
            <li key={i} className="flex items-center gap-3 p-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-muted">
                <FileText className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium" title={o.name}>
                  {o.name}
                </p>
                <p className="text-xs text-muted tabular-nums">
                  {o.originalSize !== undefined && <>{formatBytes(o.originalSize)} → </>}
                  <span className="text-fg">{formatBytes(o.blob.size)}</span>
                  {ratio !== null &&
                    (ratio > 0.001 ? (
                      <span className="ml-1.5 font-medium text-success">−{formatPercent(ratio)}</span>
                    ) : ratio < -0.001 ? (
                      <span className="ml-1.5 font-medium text-warning">+{formatPercent(-ratio)} larger</span>
                    ) : (
                      <span className="ml-1.5">no change</span>
                    ))}
                  {o.note && <span className={cn('ml-1.5', o.warn && 'font-medium text-warning')}>· {o.note}</span>}
                </p>
              </div>
              <Button size="sm" variant={outputs.length === 1 ? 'primary' : 'secondary'} onClick={() => downloadBlob(o.blob, o.name)} aria-label={`Download ${o.name}`}>
                <Download className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Download</span>
              </Button>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {outputs.length > 1 && (
          <Button variant="primary" onClick={() => void downloadAll()} disabled={zipping}>
            {zipping ? <Spinner /> : <Download className="h-4 w-4" aria-hidden />} Download all as ZIP
          </Button>
        )}
        <ContinueWith files={files} fromToolId={toolId} />
        <Button variant="ghost" onClick={onReset} className="ml-auto">
          <RotateCcw className="h-4 w-4" aria-hidden /> {resetLabel}
        </Button>
      </div>
    </div>
  )
}
