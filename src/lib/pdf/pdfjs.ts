import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'

/**
 * Lazily loads pdf.js (legacy build, for wider browser support). Worker, fonts, character
 * maps and WebAssembly decoders are all served from this site — never from a CDN.
 */
type PdfJs = typeof import('pdfjs-dist/legacy/build/pdf.mjs')
let loading: Promise<PdfJs> | undefined

export function loadPdfJs(): Promise<PdfJs> {
  loading ??= (async () => {
    const [lib, worker] = await Promise.all([
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
    ])
    lib.GlobalWorkerOptions.workerSrc = worker.default
    return lib
  })()
  loading.catch(() => {
    loading = undefined
  })
  return loading
}

export type { PDFDocumentProxy }

export async function openWithPdfJs(bytes: Uint8Array, password?: string): Promise<PDFDocumentProxy> {
  const lib = await loadPdfJs()
  const task = lib.getDocument({
    // pdf.js takes ownership of (detaches) the buffer, so give it a copy.
    data: bytes.slice(),
    password,
    cMapUrl: '/vendor/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/vendor/pdfjs/standard_fonts/',
    wasmUrl: '/vendor/pdfjs/wasm/',
    iccUrl: '/vendor/pdfjs/iccs/',
    enableXfa: false,
  })
  try {
    return await task.promise
  } catch (err) {
    const name = (err as Error)?.name
    if (name === 'PasswordException') {
      const { PasswordRequiredError } = await import('./client')
      throw new PasswordRequiredError(password !== undefined)
    }
    throw new Error('This PDF could not be opened. It may be damaged or use features this browser engine can’t read.', { cause: err })
  }
}

export interface RenderedPage {
  canvas: HTMLCanvasElement
  /** Page size in PDF points, after applying the page's rotation. */
  widthPt: number
  heightPt: number
}

/** Renders a page at `scale` (1 = 72 DPI) onto a fresh canvas with a white background. */
export async function renderPage(doc: PDFDocumentProxy, pageNumber: number, scale: number): Promise<RenderedPage> {
  const page = await doc.getPage(pageNumber)
  const base = page.getViewport({ scale: 1 })
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.floor(viewport.width))
  canvas.height = Math.max(1, Math.floor(viewport.height))
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('Not enough memory to render this page.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  await page.render({ canvas, canvasContext: ctx, viewport, background: 'rgb(255,255,255)' }).promise
  page.cleanup()
  return { canvas, widthPt: base.width, heightPt: base.height }
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Not enough memory to encode this page.'))), type, quality),
  )
}

export function releaseCanvas(canvas: HTMLCanvasElement) {
  canvas.width = 0
  canvas.height = 0
}
