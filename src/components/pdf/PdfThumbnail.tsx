import { useEffect, useRef, useState } from 'react'
import { canvasToBlob, releaseCanvas, renderPage, type PDFDocumentProxy } from '@/lib/pdf/pdfjs'
import { cn } from '@/lib/cn'

const cache = new WeakMap<PDFDocumentProxy, Map<number, Promise<string>>>()

function thumbUrl(doc: PDFDocumentProxy, page: number, width: number): Promise<string> {
  let perDoc = cache.get(doc)
  if (!perDoc) {
    perDoc = new Map()
    cache.set(doc, perDoc)
  }
  let p = perDoc.get(page)
  if (!p) {
    p = (async () => {
      const first = await doc.getPage(page)
      const vp = first.getViewport({ scale: 1 })
      const scale = Math.min(2, (width * Math.min(2, window.devicePixelRatio || 1)) / vp.width)
      const { canvas } = await renderPage(doc, page, scale)
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.8)
      releaseCanvas(canvas)
      return URL.createObjectURL(blob)
    })()
    perDoc.set(page, p)
  }
  return p
}

/** Frees cached thumbnails for a document (call when the document is discarded). */
export async function releaseThumbnails(doc: PDFDocumentProxy) {
  const perDoc = cache.get(doc)
  if (!perDoc) return
  cache.delete(doc)
  for (const p of perDoc.values()) {
    try {
      URL.revokeObjectURL(await p)
    } catch {
      /* rendering failed; nothing to free */
    }
  }
  void doc.loadingTask.destroy()
}

/** Lazily rendered page thumbnail: only renders once scrolled into view. */
export function PdfThumbnail({ doc, page, width = 140, className }: { doc: PDFDocumentProxy; page: number; width?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [url, setUrl] = useState<string>()
  const [failed, setFailed] = useState(false)
  const [ratio, setRatio] = useState(1.414)

  useEffect(() => {
    let alive = true
    const el = ref.current
    if (!el) return
    void doc.getPage(page).then((p) => {
      const vp = p.getViewport({ scale: 1 })
      if (alive) setRatio(vp.height / vp.width)
    }).catch(() => undefined)
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect()
          thumbUrl(doc, page, width)
            .then((u) => alive && setUrl(u))
            .catch(() => alive && setFailed(true))
        }
      },
      { rootMargin: '200px' },
    )
    io.observe(el)
    return () => {
      alive = false
      io.disconnect()
    }
  }, [doc, page, width])

  return (
    <div
      ref={ref}
      className={cn('relative overflow-hidden rounded-md border border-border bg-white', className)}
      style={{ aspectRatio: `1 / ${ratio}` }}
    >
      {url ? (
        <img src={url} alt={`Page ${page}`} className="h-full w-full object-contain" draggable={false} />
      ) : (
        <div className={cn('absolute inset-0', failed ? 'bg-danger-soft' : 'animate-pulse bg-surface-2')} aria-hidden />
      )}
    </div>
  )
}
