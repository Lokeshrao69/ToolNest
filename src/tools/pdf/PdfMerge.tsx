import { useEffect, useState } from 'react'
import { ArrowDown, ArrowDownAZ, ArrowUp, GripVertical, Trash2 } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import { usePdfFiles } from '@/hooks/usePdfFile'
import { useTask } from '@/hooks/useTask'
import { takeHandoff } from '@/lib/handoff'
import { pdfBlob, readBytes, runPdf } from '@/lib/pdf/client'
import { formatBytes, pluralize } from '@/lib/format'
import { FileDropzone } from '@/components/tool/FileDropzone'
import { Results, type OutputFile } from '@/components/tool/Results'
import { RunBar } from '@/components/tool/RunBar'
import { PdfThumbnail } from '@/components/pdf/PdfThumbnail'
import { PageScroller } from '@/components/pdf/PageScroller'
import { PasswordForm } from '@/components/pdf/PasswordForm'
import { PdfNotices } from '@/components/pdf/PdfNotices'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Progress'
import { cn } from '@/lib/cn'

const MAX = 1024 ** 3

export default function PdfMerge({ tool }: ToolProps) {
  const { files, setFiles, add, unlock, remove, clear } = usePdfFiles()
  const task = useTask()
  const [output, setOutput] = useState<OutputFile[] | null>(null)
  const [dragId, setDragId] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')

  useEffect(() => {
    const handed = takeHandoff(tool.id)
    if (handed) add(handed)
  }, [tool.id, add])

  function move(from: number, to: number) {
    if (to < 0 || to >= files.length) return
    setFiles((prev) => {
      const next = [...prev]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item!)
      return next
    })
    setAnnounce(`${files[from]?.file.name} moved to position ${to + 1} of ${files.length}.`)
  }

  const ready = files.filter((f) => f.status === 'ready')
  const blocked = files.some((f) => f.status !== 'ready')
  const totalPages = ready.reduce((s, f) => s + (f.info?.pageCount ?? 0), 0)

  async function merge() {
    const result = await task.run('Merging…', async ({ signal, progress }) => {
      const inputs = []
      for (const f of ready) inputs.push({ bytes: await readBytes(f.file), password: f.password })
      const bytes = await runPdf({ op: 'merge', inputs }, { signal, onProgress: (d, t) => progress(d / t, `Merging file ${d} of ${t}`) })
      return bytes
    })
    if (result) {
      const name = ready.length ? `${ready[0]!.file.name.replace(/\.pdf$/i, '')}-merged.pdf` : 'merged.pdf'
      setOutput([{ name, blob: pdfBlob(result), note: pluralize(totalPages, 'page') }])
    }
  }

  function reset() {
    setOutput(null)
    clear()
  }

  if (output) {
    return (
      <div className="p-4 sm:p-6">
        <Results outputs={output} toolId={tool.id} zipName="merged.zip" onReset={reset} resetLabel="Merge other files" />
      </div>
    )
  }

  if (files.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <FileDropzone
          accept={['application/pdf', '.pdf']}
          multiple
          signature="pdf"
          maxSize={MAX}
          onFiles={add}
          title="Choose PDF files to merge"
          hint="Add two or more PDFs. They stay on your device."
        />
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4 border-border p-4 sm:p-6 lg:border-r">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted">
            {pluralize(files.length, 'file')} · {pluralize(totalPages, 'page')} · drag to reorder
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setFiles((prev) => [...prev].sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true })))}
          >
            <ArrowDownAZ className="h-4 w-4" aria-hidden /> Sort by name
          </Button>
        </div>
        <PageScroller label="File list">
          <ol className="space-y-2" aria-label="Files to merge, in order">
            {files.map((f, i) => (
              <li
                key={f.id}
                draggable={f.status === 'ready'}
                onDragStart={(e) => {
                  setDragId(f.id)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onDragEnd={() => setDragId(null)}
                onDragOver={(e) => {
                  e.preventDefault()
                  if (dragId === null || dragId === f.id) return
                  const from = files.findIndex((x) => x.id === dragId)
                  if (from !== -1 && from !== i) move(from, i)
                }}
                className={cn(
                  'rounded-xl border border-border bg-surface p-2.5 transition-shadow',
                  dragId === f.id && 'opacity-60 shadow-pop',
                )}
              >
                <div className="flex items-center gap-3">
                  <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-subtle" aria-hidden />
                  <span className="w-5 text-center text-xs text-muted tabular-nums">{i + 1}</span>
                  <div className="w-11 shrink-0">
                    {f.doc ? (
                      <PdfThumbnail doc={f.doc} page={1} width={44} />
                    ) : (
                      <div className="flex aspect-[1/1.414] items-center justify-center rounded-md border border-border bg-surface-2">
                        {f.status === 'loading' && <Spinner className="h-3 w-3 text-subtle" />}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" title={f.file.name}>
                      {f.file.name}
                    </p>
                    <p className="text-xs text-muted">
                      {formatBytes(f.file.size)}
                      {f.info && <> · {pluralize(f.info.pageCount, 'page')}</>}
                      {f.status === 'loading' && ' · reading…'}
                      {f.status === 'error' && <span className="text-danger"> · {f.error}</span>}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-30" aria-label={`Move ${f.file.name} up`}>
                      <ArrowUp className="h-4 w-4" aria-hidden />
                    </button>
                    <button type="button" onClick={() => move(i, i + 1)} disabled={i === files.length - 1} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-30" aria-label={`Move ${f.file.name} down`}>
                      <ArrowDown className="h-4 w-4" aria-hidden />
                    </button>
                    <button type="button" onClick={() => remove(f.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle hover:bg-surface-2 hover:text-danger" aria-label={`Remove ${f.file.name}`}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </div>
                {f.status === 'password' && (
                  <div className="mt-2.5">
                    <PasswordForm fileName={f.file.name} wrong={f.wrongPassword} onSubmit={(p) => unlock(f.id, p)} onCancel={() => remove(f.id)} />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </PageScroller>
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
        <FileDropzone compact accept={['application/pdf', '.pdf']} multiple signature="pdf" maxSize={MAX} onFiles={add} title="Add more PDFs" hint="They’ll be added at the end" />
      </div>
      <aside className="space-y-4 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="Merge">
        <PdfNotices infos={ready.map((f) => f.info)} operation="merge" />
        <RunBar
          task={task}
          onRun={() => void merge()}
          onCancel={task.cancel}
          label={`Merge ${ready.length > 1 ? ready.length + ' ' : ''}PDFs`}
          disabled={ready.length < 2 || blocked}
          disabledReason={
            blocked ? 'Wait for all files to load, unlock protected files, or remove ones that failed.' : ready.length < 2 ? 'Add at least two PDFs.' : undefined
          }
        />
        <Button variant="ghost" size="sm" onClick={clear} className="w-full text-muted">
          Clear all
        </Button>
      </aside>
    </div>
  )
}
