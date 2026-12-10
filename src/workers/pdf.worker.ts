/// <reference lib="webworker" />
import { getInfo, imagesToPdf, mergePdfs, optimizePdf, pdfFromJpegPages, splitPdf, PdfPasswordError } from '@/lib/pdf/ops'
import { cropPdf, numberPages, organizePdf, protectPdf, rotatePdf, unlockPdf, watermarkPdf } from '@/lib/pdf/edit'
import type { PdfRequest } from '@/lib/pdf/client'

const progress = (done: number, total: number) => self.postMessage({ type: 'progress', done, total })

self.onmessage = async (e: MessageEvent<PdfRequest>) => {
  const req = e.data
  try {
    let value: unknown
    let transfer: Transferable[] = []
    switch (req.op) {
      case 'info':
        value = await getInfo(req.input)
        break
      case 'merge': {
        const out = await mergePdfs(req.inputs, progress)
        value = out
        transfer = [out.buffer]
        break
      }
      case 'split': {
        const parts = await splitPdf(req.input, req.groups, progress)
        value = parts
        transfer = parts.map((p) => p.buffer)
        break
      }
      case 'optimize': {
        const out = await optimizePdf(req.input)
        value = out
        transfer = [out.buffer]
        break
      }
      case 'jpegPages': {
        const out = await pdfFromJpegPages(req.pages, req.title)
        value = out
        transfer = [out.buffer]
        break
      }
      case 'images': {
        const out = await imagesToPdf(req.images, req.layout, progress)
        value = out
        transfer = [out.buffer]
        break
      }
      default: {
        const out = await edit(req)
        value = out
        transfer = [out.buffer]
      }
    }
    self.postMessage({ type: 'done', value }, { transfer })
  } catch (err) {
    const e = err as Error
    self.postMessage({
      type: 'error',
      name: e?.name ?? 'Error',
      message: e?.message ?? String(err),
      wrongPassword: err instanceof PdfPasswordError ? err.wrongPassword : undefined,
    })
  }
}

type EditRequest = Exclude<PdfRequest, { op: 'info' | 'merge' | 'split' | 'optimize' | 'jpegPages' | 'images' }>

function edit(req: EditRequest): Promise<Uint8Array> {
  switch (req.op) {
    case 'organize':
      return organizePdf(req.input, req.plan)
    case 'rotate':
      return rotatePdf(req.input, req.rotations)
    case 'watermark':
      return watermarkPdf(req.input, req.options)
    case 'pageNumbers':
      return numberPages(req.input, req.options)
    case 'crop':
      return cropPdf(req.input, req.margins, req.pages)
    case 'protect':
      return protectPdf(req.input, req.options)
    case 'unlock':
      return unlockPdf(req.input)
  }
}
