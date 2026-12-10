import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowDownAZ, ArrowUp, Trash2 } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import { useTask } from '@/hooks/useTask'
import { takeHandoff } from '@/lib/handoff'
import { pdfBlob, runPdf } from '@/lib/pdf/client'
import type { ImagePageInput, Orientation, PageSize } from '@/lib/pdf/ops'
import { readJpegOrientation } from '@/lib/image/exif'
import { detectFileType } from '@/lib/filetype'
import { baseName } from '@/lib/download'
import { formatBytes, pluralize } from '@/lib/format'
import { FileDropzone } from '@/components/tool/FileDropzone'
import { Results, type OutputFile } from '@/components/tool/Results'
import { RunBar } from '@/components/tool/RunBar'
import { Segmented } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'

interface Img {
  id: number
  file: File
  url: string
}

let nextId = 1

/** Converts an image the PDF writer can't embed directly (or a rotated JPEG) to PNG/JPEG via canvas. */
async function reencode(file: Blob, type: 'image/png' | 'image/jpeg'): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions).catch(() => {
    throw new Error('One of the images could not be opened. It may be damaged or in an unsupported format.')
  })
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')!
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.92))
  canvas.width = 0
  if (!blob) throw new Error('Not enough memory to convert one of the images.')
  return new Uint8Array(await blob.arrayBuffer())
}

export async function prepareImage(file: File): Promise<ImagePageInput> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = (await detectFileType(file))?.mime
  if (type === 'image/jpeg') {
    const o = readJpegOrientation(bytes)
    // JPEGs are embedded byte-for-byte unless they rely on an EXIF rotation flag (PDF ignores it).
    if (o === null || o === 1) return { bytes, kind: 'jpg' }
    return { bytes: await reencode(file, 'image/jpeg'), kind: 'jpg' }
  }
  if (type === 'image/png') return { bytes, kind: 'png' }
  return { bytes: await reencode(file, 'image/png'), kind: 'png' }
}

export default function ImageToPdf({ tool }: ToolProps) {
  const [images, setImages] = useState<Img[]>([])
  const [pageSize, setPageSize] = useState<PageSize>('a4')
  const [orientation, setOrientation] = useState<Orientation>('auto')
  const [margin, setMargin] = useState<'0' | '18' | '36'>('18')
  const [output, setOutput] = useState<OutputFile[] | null>(null)
  const task = useTask()
  const ref = useRef(images)
  ref.current = images

  const add = useCallback((files: File[]) => {
    setImages((prev) => [...prev, ...files.map((file) => ({ id: nextId++, file, url: URL.createObjectURL(file) }))])
  }, [])

  useEffect(() => {
    const handed = takeHandoff(tool.id)
    if (handed) add(handed)
  }, [tool.id, add])

  useEffect(() => () => ref.current.forEach((i) => URL.revokeObjectURL(i.url)), [])

  function move(from: number, to: number) {
    if (to < 0 || to >= images.length) return
    setImages((prev) => {
      const next = [...prev]
      const [it] = next.splice(from, 1)
      next.splice(to, 0, it!)
      return next
    })
  }

  function remove(id: number) {
    setImages((prev) => {
      const it = prev.find((p) => p.id === id)
      if (it) URL.revokeObjectURL(it.url)
      return prev.filter((p) => p.id !== id)
    })
  }

  function reset() {
    images.forEach((i) => URL.revokeObjectURL(i.url))
    setImages([])
    setOutput(null)
  }

  async function create() {
    const result = await task.run('Preparing images…', async ({ signal, progress }) => {
      const prepared: ImagePageInput[] = []
      for (let i = 0; i < images.length; i++) {
        if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
        progress((i / images.length) * 0.5, `Preparing image ${i + 1} of ${images.length}`)
        prepared.push(await prepareImage(images[i]!.file))
      }
      return runPdf(
        { op: 'images', images: prepared, layout: { pageSize, orientation, margin: Number(margin) } },
        { signal, onProgress: (d, t) => progress(0.5 + (d / t) * 0.5, `Adding page ${d} of ${t}`) },
      )
    })
    if (result) {
      const name = images.length === 1 ? `${baseName(images[0]!.file.name)}.pdf` : 'images.pdf'
      setOutput([{ name, blob: pdfBlob(result), note: pluralize(images.length, 'page') }])
    }
  }

  if (output) {
    return (
      <div className="p-4 sm:p-6">
        <Results outputs={output} toolId={tool.id} zipName="images-pdf.zip" onReset={reset} resetLabel="Create another PDF" />
      </div>
    )
  }

  const accept = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/avif', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp']
  if (images.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <FileDropzone accept={accept} multiple signature="image" maxSize={256 * 1024 ** 2} allowPaste onFiles={add} title="Choose images" hint="JPG, PNG, WebP, GIF or BMP — each becomes a page." />
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4 border-border p-4 sm:p-6 lg:border-r">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted">{pluralize(images.length, 'page')} · use the arrows to reorder</p>
          <Button size="sm" variant="ghost" onClick={() => setImages((p) => [...p].sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true })))}>
            <ArrowDownAZ className="h-4 w-4" aria-hidden /> Sort by name
          </Button>
        </div>
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" aria-label="Pages in order">
          {images.map((img, i) => (
            <li key={img.id} className="rounded-xl border border-border bg-surface p-2">
              <div className="checker flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg">
                <img src={img.url} alt={img.file.name} className="max-h-full max-w-full object-contain" />
              </div>
              <p className="mt-1.5 truncate text-xs font-medium" title={img.file.name}>
                {i + 1}. {img.file.name}
              </p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-xs text-muted">{formatBytes(img.file.size)}</span>
                <span className="flex">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-30" aria-label={`Move ${img.file.name} earlier`}>
                    <ArrowUp className="h-4 w-4 -rotate-90 sm:rotate-0" aria-hidden />
                  </button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === images.length - 1} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface-2 disabled:opacity-30" aria-label={`Move ${img.file.name} later`}>
                    <ArrowDown className="h-4 w-4 -rotate-90 sm:rotate-0" aria-hidden />
                  </button>
                  <button type="button" onClick={() => remove(img.id)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle hover:bg-surface-2 hover:text-danger" aria-label={`Remove ${img.file.name}`}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ol>
        <FileDropzone compact accept={accept} multiple signature="image" maxSize={256 * 1024 ** 2} allowPaste onFiles={add} title="Add more images" />
      </div>
      <aside className="space-y-5 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="Page settings">
        <Segmented<PageSize>
          label="Page size"
          value={pageSize}
          onChange={setPageSize}
          options={[
            { value: 'a4', label: 'A4' },
            { value: 'letter', label: 'Letter' },
            { value: 'fit', label: 'Fit image' },
          ]}
        />
        {pageSize !== 'fit' && (
          <Segmented<Orientation>
            label="Orientation"
            value={orientation}
            onChange={setOrientation}
            options={[
              { value: 'auto', label: 'Auto' },
              { value: 'portrait', label: 'Portrait' },
              { value: 'landscape', label: 'Landscape' },
            ]}
          />
        )}
        <Segmented
          label="Margin"
          value={margin}
          onChange={setMargin}
          options={[
            { value: '0', label: 'None' },
            { value: '18', label: 'Small' },
            { value: '36', label: 'Large' },
          ]}
        />
        <RunBar task={task} onRun={() => void create()} onCancel={task.cancel} label="Create PDF" disabled={images.length === 0} />
      </aside>
    </div>
  )
}
