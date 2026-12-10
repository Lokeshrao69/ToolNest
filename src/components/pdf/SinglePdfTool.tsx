import { useEffect, useState, type ReactNode } from 'react'
import { Trash2 } from 'lucide-react'
import type { ToolMeta } from '@/registry/types'
import { usePdfFiles, type LoadedPdf } from '@/hooks/usePdfFile'
import { useTask } from '@/hooks/useTask'
import { takeHandoff } from '@/lib/handoff'
import { pdfBlob, readBytes, runPdf, type PdfRequest } from '@/lib/pdf/client'
import type { PdfInput } from '@/lib/pdf/ops'
import { baseName } from '@/lib/download'
import { formatBytes, pluralize } from '@/lib/format'
import { FileDropzone } from '@/components/tool/FileDropzone'
import { Results, type OutputFile } from '@/components/tool/Results'
import { RunBar } from '@/components/tool/RunBar'
import { PasswordForm } from '@/components/pdf/PasswordForm'
import { PdfNotices } from '@/components/pdf/PdfNotices'
import { Notice } from '@/components/ui/Notice'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Progress'

export type ReadyPdf = LoadedPdf & { status: 'ready'; info: NonNullable<LoadedPdf['info']> }

/**
 * Shared frame for tools that take one PDF and produce one PDF: drop zone, password prompt,
 * file header, settings sidebar, run button and results. Each tool supplies the preview, the
 * settings and the worker request.
 */
export function SinglePdfTool({
  tool,
  dropTitle,
  runLabel,
  busyLabel,
  suffix,
  request,
  canRun = true,
  preview,
  settings,
  onReset,
  notices = 'edit',
}: {
  tool: ToolMeta
  dropTitle: string
  runLabel: string
  busyLabel: string
  /** Appended to the file name, e.g. "rotated" → report-rotated.pdf. */
  suffix: string
  request: (input: PdfInput, pdf: ReadyPdf) => Exclude<PdfRequest, { op: 'info' | 'split' }>
  canRun?: boolean
  preview?: (pdf: ReadyPdf) => ReactNode
  settings: (pdf: ReadyPdf) => ReactNode
  onReset?: () => void
  /** Which warnings apply: 'split' when pages are copied into a new file, 'edit' when changed in place. */
  notices?: 'split' | 'edit' | 'protect'
}) {
  const { files, add, unlock, clear } = usePdfFiles()
  const task = useTask()
  const [output, setOutput] = useState<OutputFile[] | null>(null)
  const pdf = files[0]

  useEffect(() => {
    const handed = takeHandoff(tool.id)
    if (handed?.[0]) add([handed[0]])
  }, [tool.id, add])

  function reset() {
    setOutput(null)
    clear()
    onReset?.()
  }

  async function run(ready: ReadyPdf) {
    const result = await task.run(busyLabel, async ({ signal, progress }) => {
      const bytes = await readBytes(ready.file)
      return runPdf(request({ bytes, password: ready.password }, ready), { signal, onProgress: (d, t) => progress(d / t) })
    })
    if (result) {
      const name = `${baseName(ready.file.name)}-${suffix}.pdf`
      setOutput([{ name, blob: pdfBlob(result as Uint8Array), originalSize: ready.file.size }])
    }
  }

  if (output) {
    return (
      <div className="p-4 sm:p-6">
        <Results outputs={output} toolId={tool.id} zipName={`${suffix}.zip`} onReset={reset} resetLabel="Start again with another PDF" />
      </div>
    )
  }

  if (!pdf) {
    return (
      <div className="p-4 sm:p-6">
        <FileDropzone accept={['application/pdf', '.pdf']} signature="pdf" maxSize={1024 ** 3} onFiles={(f) => add(f.slice(0, 1))} title={dropTitle} hint="It stays on your device." />
      </div>
    )
  }

  const ready = pdf.status === 'ready' && pdf.info ? (pdf as ReadyPdf) : null

  return (
    <div className="grid lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4 border-border p-4 sm:p-6 lg:border-r">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm">
            <span className="font-medium">{pdf.file.name}</span>{' '}
            <span className="text-muted">
              · {formatBytes(pdf.file.size)}
              {pdf.info && <> · {pluralize(pdf.info.pageCount, 'page')}</>}
            </span>
          </p>
          <Button size="sm" variant="ghost" onClick={reset}>
            <Trash2 className="h-4 w-4" aria-hidden /> Remove
          </Button>
        </div>
        {pdf.status === 'loading' && (
          <p className="flex items-center gap-2 text-sm text-muted" role="status">
            <Spinner /> Reading PDF…
          </p>
        )}
        {pdf.status === 'error' && (
          <Notice tone="danger" title="This PDF can’t be opened" role="alert">
            {pdf.error}
          </Notice>
        )}
        {pdf.status === 'password' && <PasswordForm fileName={pdf.file.name} wrong={pdf.wrongPassword} onSubmit={(p) => unlock(pdf.id, p)} />}
        {ready && preview?.(ready)}
      </div>
      <aside className="space-y-5 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="Settings">
        {ready ? settings(ready) : <p className="text-sm text-muted">Settings appear once the PDF is open.</p>}
        <PdfNotices infos={[pdf.info]} operation={notices} />
        <RunBar task={task} onRun={() => ready && void run(ready)} onCancel={task.cancel} label={runLabel} disabled={!ready || !canRun} />
      </aside>
    </div>
  )
}
