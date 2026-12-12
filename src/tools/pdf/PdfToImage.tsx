import { useEffect, useState } from 'react'
import { Check, Trash2 } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import { usePdfFiles } from '@/hooks/usePdfFile'
import { useTask } from '@/hooks/useTask'
import { takeHandoff } from '@/lib/handoff'
import { canvasToBlob, releaseCanvas, renderPage } from '@/lib/pdf/pdfjs'
import { parsePageRanges } from '@/lib/pdf/ranges'
import { baseName } from '@/lib/download'
import { formatBytes, pluralize } from '@/lib/format'
import { FileDropzone } from '@/components/tool/FileDropzone'
import { Results, type OutputFile } from '@/components/tool/Results'
import { RunBar } from '@/components/tool/RunBar'
import { PdfThumbnail } from '@/components/pdf/PdfThumbnail'
import { PageScroller } from '@/components/pdf/PageScroller'
import { PasswordForm } from '@/components/pdf/PasswordForm'
import { Segmented, SelectField, Slider, TextField } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Progress'
import { cn } from '@/lib/cn'

type Format = 'jpeg' | 'png'
/** Above this many megapixels per page, rendering is likely to fail on phones. */
const MAX_MEGAPIXELS = 40

export default function PdfToImage({ tool, preset }: ToolProps) {
  const { files, add, unlock, clear } = usePdfFiles()
  const task = useTask()
  const [format, setFormat] = useState<Format>(preset.format === 'png' ? 'png' : 'jpeg')
  const [dpi, setDpi] = useState(150)
  const [quality, setQuality] = useState(0.9)
  const [pages, setPages] = useState('')
  const [output, setOutput] = useState<OutputFile[] | null>(null)
  const pdf = files[0]
  const count = pdf?.info?.pageCount ?? 0

  useEffect(() => {
    const handed = takeHandoff(tool.id)
    if (handed?.[0]) add([handed[0]])
  }, [tool.id, add])

  useEffect(() => {
    if (count) setPages((prev) => prev || (count === 1 ? '1' : `1-${count}`))
  }, [count])

  const parsed = count ? parsePageRanges(pages, count) : { groups: [] as number[][] }
  const selected = [...new Set(parsed.groups.flat())].sort((a, b) => a - b)
  const selectedSet = new Set(selected)

  async function convert() {
    if (!pdf?.doc) return
    const doc = pdf.doc
    const ext = format === 'jpeg' ? 'jpg' : 'png'
    const base = baseName(pdf.file.name)
    const result = await task.run('Converting…', async ({ signal, progress }) => {
      const outs: OutputFile[] = []
      for (let i = 0; i < selected.length; i++) {
        if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
        const n = selected[i]! + 1
        progress(i / selected.length, `Rendering page ${n} (${i + 1} of ${selected.length})`)
        const page = await doc.getPage(n)
        const vp = page.getViewport({ scale: dpi / 72 })
        const scale = (vp.width * vp.height) / 1e6 > MAX_MEGAPIXELS ? Math.sqrt((MAX_MEGAPIXELS * 1e6) / (vp.width * vp.height)) * (dpi / 72) : dpi / 72
        const { canvas } = await renderPage(doc, n, scale)
        const blob = await canvasToBlob(canvas, `image/${format}`, format === 'jpeg' ? quality : undefined)
        const note = `${canvas.width}×${canvas.height}${scale < dpi / 72 ? ' (reduced to fit memory)' : ''}`
        releaseCanvas(canvas)
        outs.push({ name: `${base}-page-${n}.${ext}`, blob, note })
      }
      progress(1)
      return outs
    })
    if (result) setOutput(result)
  }

  function reset() {
    setOutput(null)
    setPages('')
    clear()
  }

  if (output) {
    return (
      <div className="p-4 sm:p-6">
        <Results outputs={output} toolId={tool.id} zipName={`${pdf ? baseName(pdf.file.name) : 'pages'}-images.zip`} onReset={reset} resetLabel="Convert another PDF" />
      </div>
    )
  }

  if (!pdf) {
    return (
      <div className="p-4 sm:p-6">
        <FileDropzone accept={['application/pdf', '.pdf']} signature="pdf" maxSize={1024 ** 3} onFiles={add} title="Choose a PDF" hint="It stays on your device." />
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4 border-border p-4 sm:p-6 lg:border-r">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm">
            <span className="font-medium">{pdf.file.name}</span>{' '}
            <span className="text-muted">
              · {formatBytes(pdf.file.size)}
              {count > 0 && <> · {pluralize(count, 'page')}</>}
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
        {pdf.status === 'error' && <Notice tone="danger" title="This PDF can’t be opened" role="alert">{pdf.error}</Notice>}
        {pdf.status === 'password' && <PasswordForm fileName={pdf.file.name} wrong={pdf.wrongPassword} onSubmit={(p) => unlock(pdf.id, p)} />}
        {pdf.status === 'ready' && !pdf.doc && (
          <Notice tone="danger" title="This PDF can’t be rendered">The file is readable but the rendering engine couldn’t draw its pages.</Notice>
        )}
        {pdf.status === 'ready' && pdf.doc && (
          <PageScroller label={`All ${pluralize(count, 'page')}`}>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5" aria-label="Pages (selected pages are highlighted)">
              {Array.from({ length: count }, (_, i) => (
                <li key={i} className={cn(!selectedSet.has(i) && 'opacity-40')}>
                  <PdfThumbnail doc={pdf.doc!} page={i + 1} width={120} className={cn(selectedSet.has(i) && 'ring-2 ring-accent/70')} />
                  <span className="mt-1 flex items-center justify-center gap-1 text-xs text-muted tabular-nums">
                    {selectedSet.has(i) && <Check className="h-3 w-3 text-accent" aria-hidden />}
                    {i + 1}
                  </span>
                </li>
              ))}
            </ul>
          </PageScroller>
        )}
      </div>
      <aside className="space-y-5 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="Conversion settings">
        <Segmented<Format>
          label="Image format"
          value={format}
          onChange={setFormat}
          options={[
            { value: 'jpeg', label: 'JPG' },
            { value: 'png', label: 'PNG' },
          ]}
        />
        <SelectField label="Resolution" value={dpi} onChange={(e) => setDpi(Number(e.target.value))}>
          <option value={72}>72 DPI — thumbnails</option>
          <option value={96}>96 DPI — screen</option>
          <option value={150}>150 DPI — reading</option>
          <option value={300}>300 DPI — print</option>
        </SelectField>
        {format === 'jpeg' && (
          <Slider label="JPG quality" min={0.5} max={1} step={0.05} value={quality} onChange={setQuality} format={(v) => `${Math.round(v * 100)}%`} />
        )}
        <TextField label="Pages" hint={count ? `${selected.length} of ${count}` : undefined} value={pages} onChange={(e) => setPages(e.target.value)} placeholder="e.g. 1-3, 5" error={parsed.error} />
        <RunBar
          task={task}
          onRun={() => void convert()}
          onCancel={task.cancel}
          label={selected.length > 1 ? `Convert ${selected.length} pages` : 'Convert page'}
          disabled={pdf.status !== 'ready' || !pdf.doc || selected.length === 0 || !!parsed.error}
        />
      </aside>
    </div>
  )
}
