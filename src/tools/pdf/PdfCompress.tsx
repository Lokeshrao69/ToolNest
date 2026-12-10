import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import { usePdfFiles, type LoadedPdf } from '@/hooks/usePdfFile'
import { useTask } from '@/hooks/useTask'
import { takeHandoff } from '@/lib/handoff'
import { pdfBlob, readBytes, runPdf } from '@/lib/pdf/client'
import { canvasToBlob, releaseCanvas, renderPage } from '@/lib/pdf/pdfjs'
import type { RasterPage } from '@/lib/pdf/ops'
import { baseName } from '@/lib/download'
import { formatBytes, pluralize } from '@/lib/format'
import { FileDropzone } from '@/components/tool/FileDropzone'
import { Results, type OutputFile } from '@/components/tool/Results'
import { RunBar } from '@/components/tool/RunBar'
import { PasswordForm } from '@/components/pdf/PasswordForm'
import { PdfNotices } from '@/components/pdf/PdfNotices'
import { Segmented, SelectField, Slider } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { Spinner } from '@/components/ui/Progress'

type Method = 'optimize' | 'raster'

async function rasterize(f: LoadedPdf, dpi: number, quality: number, signal: AbortSignal, onPage: (done: number, total: number) => void): Promise<RasterPage[]> {
  if (!f.doc) throw new Error(`“${f.file.name}” can’t be rendered by the PDF engine, so it can’t be strongly compressed. Try “Optimise structure”.`)
  const pages: RasterPage[] = []
  const total = f.doc.numPages
  for (let p = 1; p <= total; p++) {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
    const { canvas, widthPt, heightPt } = await renderPage(f.doc, p, dpi / 72)
    const blob = await canvasToBlob(canvas, 'image/jpeg', quality)
    releaseCanvas(canvas)
    pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), width: widthPt, height: heightPt })
    onPage(p, total)
  }
  return pages
}

export default function PdfCompress({ tool }: ToolProps) {
  const { files, add, unlock, remove, clear } = usePdfFiles()
  const task = useTask()
  const [method, setMethod] = useState<Method>('optimize')
  const [dpi, setDpi] = useState(110)
  const [quality, setQuality] = useState(0.65)
  const [output, setOutput] = useState<OutputFile[] | null>(null)

  useEffect(() => {
    const handed = takeHandoff(tool.id)
    if (handed) add(handed)
  }, [tool.id, add])

  const ready = files.filter((f) => f.status === 'ready')
  const blocked = files.some((f) => f.status === 'loading' || f.status === 'password')

  async function compress() {
    const result = await task.run('Compressing…', async ({ signal, progress }) => {
      const outs: OutputFile[] = []
      for (let i = 0; i < ready.length; i++) {
        const f = ready[i]!
        const label = ready.length > 1 ? ` (${i + 1}/${ready.length})` : ''
        let bytes: Uint8Array
        if (method === 'optimize') {
          progress(i / ready.length, `Optimising${label}`)
          bytes = await runPdf({ op: 'optimize', input: { bytes: await readBytes(f.file), password: f.password } }, { signal })
        } else {
          const pages = await rasterize(f, dpi, quality, signal, (d, t) => progress((i + (d / t) * 0.95) / ready.length, `Rendering page ${d} of ${t}${label}`))
          bytes = await runPdf({ op: 'jpegPages', pages, title: baseName(f.file.name) }, { signal })
        }
        const blob = pdfBlob(bytes)
        const larger = blob.size >= f.file.size
        outs.push({
          name: `${baseName(f.file.name)}-compressed.pdf`,
          blob,
          originalSize: f.file.size,
          note: larger ? 'the original is smaller — keep the original' : undefined,
        })
        progress((i + 1) / ready.length)
      }
      return outs
    })
    if (result) setOutput(result)
  }

  function reset() {
    setOutput(null)
    clear()
  }

  if (output) {
    const allLarger = output.every((o) => o.originalSize !== undefined && o.blob.size >= o.originalSize)
    return (
      <div className="space-y-4 p-4 sm:p-6">
        {allLarger && (
          <Notice tone="info" title="These PDFs are already well compressed">
            {method === 'optimize'
              ? 'Lossless optimisation couldn’t make them smaller. If size matters more than selectable text, try “Strong compression”.'
              : 'Rasterising made them larger, which happens with text-based PDFs. Keep your originals.'}
          </Notice>
        )}
        <Results outputs={output} toolId={tool.id} zipName="compressed-pdfs.zip" onReset={reset} resetLabel="Compress other files" />
      </div>
    )
  }

  if (files.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <FileDropzone accept={['application/pdf', '.pdf']} multiple signature="pdf" maxSize={1024 ** 3} onFiles={add} title="Choose PDFs to compress" hint="One or many. They stay on your device." />
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4 border-border p-4 sm:p-6 lg:border-r">
        <ul className="divide-y divide-border rounded-xl border border-border" aria-label="PDF files">
          {files.map((f) => (
            <li key={f.id} className="p-3">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{f.file.name}</p>
                  <p className="text-xs text-muted">
                    {formatBytes(f.file.size)}
                    {f.info && <> · {pluralize(f.info.pageCount, 'page')}</>}
                    {f.status === 'error' && <span className="text-danger"> · {f.error}</span>}
                  </p>
                </div>
                {f.status === 'loading' && <Spinner className="text-muted" />}
                <button type="button" onClick={() => remove(f.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle hover:bg-surface-2 hover:text-danger" aria-label={`Remove ${f.file.name}`}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
              {f.status === 'password' && (
                <div className="mt-2">
                  <PasswordForm fileName={f.file.name} wrong={f.wrongPassword} onSubmit={(p) => unlock(f.id, p)} onCancel={() => remove(f.id)} />
                </div>
              )}
            </li>
          ))}
        </ul>
        <FileDropzone compact accept={['application/pdf', '.pdf']} multiple signature="pdf" maxSize={1024 ** 3} onFiles={add} title="Add more PDFs" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border p-4">
            <h3 className="text-sm font-medium">Optimise structure — lossless</h3>
            <p className="mt-1 text-sm leading-6 text-muted">
              Rewrites the file compactly. Text, images, links and forms are untouched. Savings are usually small, and some files can’t be shrunk this way.
            </p>
          </div>
          <div className="rounded-xl border border-border p-4">
            <h3 className="text-sm font-medium">Strong compression — lossy</h3>
            <p className="mt-1 text-sm leading-6 text-muted">
              Turns every page into a JPEG image. Great for scans and image-heavy PDFs, but text is no longer selectable or searchable.
            </p>
          </div>
        </div>
      </div>
      <aside className="space-y-5 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="Compression settings">
        <Segmented<Method>
          label="Method"
          value={method}
          onChange={setMethod}
          options={[
            { value: 'optimize', label: 'Lossless' },
            { value: 'raster', label: 'Strong' },
          ]}
        />
        {method === 'raster' && (
          <>
            <SelectField label="Resolution" value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
              <option value={72}>72 DPI — smallest, screen only</option>
              <option value={110}>110 DPI — balanced</option>
              <option value={150}>150 DPI — good for reading</option>
              <option value={200}>200 DPI — near print quality</option>
            </SelectField>
            <Slider label="Image quality" min={0.3} max={0.95} step={0.05} value={quality} onChange={setQuality} format={(v) => `${Math.round(v * 100)}%`} />
          </>
        )}
        <PdfNotices infos={ready.map((f) => f.info)} operation={method === 'raster' ? 'raster' : 'compress'} />
        <RunBar
          task={task}
          onRun={() => void compress()}
          onCancel={task.cancel}
          label={ready.length > 1 ? `Compress ${ready.length} PDFs` : 'Compress PDF'}
          disabled={ready.length === 0 || blocked}
          disabledReason={blocked ? 'Wait for files to load or unlock protected files.' : undefined}
        />
      </aside>
    </div>
  )
}
