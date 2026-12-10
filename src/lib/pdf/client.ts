import type { ImageLayout, ImagePageInput, PdfInfo, PdfInput, RasterPage } from './ops'
import type { Margins, PageNumberOptions, PagePlanItem, ProtectOptions, WatermarkOptions } from './edit'

export type PdfRequest =
  | { op: 'info'; input: PdfInput }
  | { op: 'merge'; inputs: PdfInput[] }
  | { op: 'split'; input: PdfInput; groups: number[][] }
  | { op: 'optimize'; input: PdfInput }
  | { op: 'jpegPages'; pages: RasterPage[]; title?: string }
  | { op: 'images'; images: ImagePageInput[]; layout: ImageLayout }
  | { op: 'organize'; input: PdfInput; plan: PagePlanItem[] }
  | { op: 'rotate'; input: PdfInput; rotations: number[] }
  | { op: 'watermark'; input: PdfInput; options: WatermarkOptions }
  | { op: 'pageNumbers'; input: PdfInput; options: PageNumberOptions }
  | { op: 'crop'; input: PdfInput; margins: Margins; pages?: number[] }
  | { op: 'protect'; input: PdfInput; options: ProtectOptions }
  | { op: 'unlock'; input: PdfInput }

type Result<R extends PdfRequest['op']> = R extends 'info' ? PdfInfo : R extends 'split' ? Uint8Array[] : Uint8Array

/** Error thrown when a PDF needs a (correct) password. */
export class PasswordRequiredError extends Error {
  constructor(readonly wrongPassword: boolean) {
    super(wrongPassword ? 'The password is incorrect.' : 'This PDF is password-protected.')
    this.name = 'PasswordRequiredError'
  }
}

/**
 * Runs a pdf-lib operation in a dedicated Web Worker so large documents never freeze the page.
 * Each call gets its own worker, which is terminated afterwards (or on cancel) to free memory.
 */
export function runPdf<R extends PdfRequest>(
  req: R,
  opts: { onProgress?: (done: number, total: number) => void; signal?: AbortSignal } = {},
): Promise<Result<R['op']>> {
  return new Promise((resolve, reject) => {
    if (opts.signal?.aborted) return reject(new DOMException('Cancelled', 'AbortError'))
    const worker = new Worker(new URL('../../workers/pdf.worker.ts', import.meta.url), { type: 'module' })
    const finish = () => {
      worker.terminate()
      opts.signal?.removeEventListener('abort', onAbort)
    }
    const onAbort = () => {
      finish()
      reject(new DOMException('Cancelled', 'AbortError'))
    }
    opts.signal?.addEventListener('abort', onAbort)
    worker.onmessage = (e: MessageEvent) => {
      const m = e.data as { type: string; done?: number; total?: number; value?: unknown; name?: string; message?: string; wrongPassword?: boolean }
      if (m.type === 'progress') opts.onProgress?.(m.done!, m.total!)
      else if (m.type === 'done') {
        finish()
        resolve(m.value as Result<R['op']>)
      } else if (m.type === 'error') {
        finish()
        if (m.name === 'PdfPasswordError') reject(new PasswordRequiredError(!!m.wrongPassword))
        else reject(Object.assign(new Error(m.message), { name: m.name ?? 'Error' }))
      }
    }
    worker.onerror = (e) => {
      finish()
      reject(new Error(e.message || 'The PDF engine stopped unexpectedly. The file may be too large for this device.'))
    }
    worker.postMessage(req)
  })
}

export async function readBytes(file: Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer())
}

export function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
}
