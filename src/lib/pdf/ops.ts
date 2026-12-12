import { EncryptedPDFError, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFSignature, type PDFPage } from '@cantoo/pdf-lib'

/**
 * Pure PDF operations built on pdf-lib (maintained @cantoo fork, which adds decryption).
 * These run inside a Web Worker in the app and directly in Node for unit tests.
 */

export class PdfPasswordError extends Error {
  constructor(readonly wrongPassword: boolean) {
    super(wrongPassword ? 'The password is incorrect.' : 'This PDF is password-protected.')
    this.name = 'PdfPasswordError'
  }
}

export class PdfOpenError extends Error {
  constructor(message = 'This file could not be read as a PDF. It may be damaged or incomplete.') {
    super(message)
    this.name = 'PdfOpenError'
  }
}

export interface PdfInput {
  bytes: Uint8Array
  password?: string
}

export interface PdfInfo {
  pageCount: number
  encrypted: boolean
  hasSignatures: boolean
  hasForm: boolean
  hasOutline: boolean
}

const PRODUCER = 'UsePDFTools (pdf-lib)'

export async function openPdf({ bytes, password }: PdfInput): Promise<PDFDocument> {
  let probe: PDFDocument
  try {
    probe = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false })
  } catch (err) {
    if (err instanceof EncryptedPDFError) throw new PdfPasswordError(false)
    throw new PdfOpenError()
  }
  if (!probe.isEncrypted) return ensurePages(probe)
  if (password === undefined) {
    // Some encrypted PDFs have an empty user password (they open without prompting).
    try {
      return decrypted(await PDFDocument.load(bytes, { password: '', updateMetadata: false }))
    } catch {
      throw new PdfPasswordError(false)
    }
  }
  let doc: PDFDocument
  try {
    doc = await PDFDocument.load(bytes, { password, updateMetadata: false })
  } catch {
    throw new PdfPasswordError(true)
  }
  return decrypted(doc)
}

/**
 * pdf-lib decrypts every object on load but keeps the trailer's /Encrypt entry, so saving would
 * produce a file that claims to be encrypted while its contents are not (unreadable). Drop it:
 * the in-memory document is plain, and `protectPdf` can encrypt it again explicitly.
 */
function decrypted(doc: PDFDocument): PDFDocument {
  const ctx = doc.context
  ctx.trailerInfo.Encrypt = undefined
  // The source's old cross-reference streams (which name /Encrypt) and its encryption dictionary
  // survive as ordinary objects; written out again they make readers treat the file as encrypted.
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFDict ? obj : obj instanceof PDFRawStream ? obj.dict : undefined
    if (!dict) continue
    const isXref = dict.get(PDFName.of('Type')) === PDFName.of('XRef')
    const isSecurity = dict.has(PDFName.of('O')) && dict.has(PDFName.of('U')) && dict.has(PDFName.of('Filter')) && dict.has(PDFName.of('P'))
    if (isXref || isSecurity) ctx.delete(ref)
  }
  return ensurePages(doc)
}

/** A truncated or broken file can parse into a document with no pages; treat that as unreadable. */
function ensurePages(doc: PDFDocument): PDFDocument {
  let count: number
  try {
    count = doc.getPageCount()
  } catch {
    throw new PdfOpenError()
  }
  if (count === 0) throw new PdfOpenError('This PDF has no readable pages. It may be damaged or incomplete.')
  return doc
}

export function inspect(doc: PDFDocument): PdfInfo {
  let hasSignatures = false
  let hasForm = false
  try {
    const fields = doc.getForm().getFields()
    hasForm = fields.length > 0
    hasSignatures = fields.some((f) => f instanceof PDFSignature)
  } catch {
    /* malformed AcroForm: treat as no form */
  }
  return {
    pageCount: doc.getPageCount(),
    encrypted: doc.isEncrypted,
    hasSignatures,
    hasForm,
    hasOutline: !!doc.catalog.get(PDFName.of('Outlines')),
  }
}

export async function getInfo(input: PdfInput): Promise<PdfInfo> {
  const doc = await openPdf(input)
  const info = inspect(doc)
  // `isEncrypted` on a decrypted document reflects the source file.
  return { ...info, encrypted: info.encrypted || input.password !== undefined }
}

export function stamp(doc: PDFDocument) {
  doc.setProducer(PRODUCER)
  doc.setCreator(PRODUCER)
  doc.setModificationDate(new Date())
}

export async function mergePdfs(inputs: PdfInput[], onProgress?: (done: number, total: number) => void): Promise<Uint8Array> {
  if (inputs.length === 0) throw new Error('Add at least one PDF.')
  const out = await PDFDocument.create()
  for (let i = 0; i < inputs.length; i++) {
    const src = await openPdf(inputs[i]!)
    const pages = await out.copyPages(src, src.getPageIndices())
    for (const p of pages) out.addPage(p)
    onProgress?.(i + 1, inputs.length)
  }
  stamp(out)
  return out.save({ useObjectStreams: true })
}

/** Creates one PDF per group of zero-based page indexes. */
export async function splitPdf(input: PdfInput, groups: number[][], onProgress?: (done: number, total: number) => void): Promise<Uint8Array[]> {
  const src = await openPdf(input)
  const count = src.getPageCount()
  const results: Uint8Array[] = []
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i]!
    if (group.length === 0) throw new Error('Empty page group.')
    if (group.some((p) => p < 0 || p >= count)) throw new Error(`Page out of range (the document has ${count} pages).`)
    const out = await PDFDocument.create()
    const pages = await out.copyPages(src, group)
    for (const p of pages) out.addPage(p)
    const title = src.getTitle()
    if (title) out.setTitle(title)
    stamp(out)
    results.push(await out.save({ useObjectStreams: true }))
    onProgress?.(i + 1, groups.length)
  }
  return results
}

/**
 * Lossless structural optimisation: rewrites the file with compressed object streams.
 * Content, text, links, forms and bookmarks are untouched.
 */
export async function optimizePdf(input: PdfInput): Promise<Uint8Array> {
  const doc = await openPdf(input)
  return doc.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false })
}

export interface RasterPage {
  jpeg: Uint8Array
  /** Page size in PDF points (1/72 inch). */
  width: number
  height: number
}

/** Builds a PDF where each page is a single JPEG image (used by strong compression). */
export async function pdfFromJpegPages(pages: RasterPage[], title?: string): Promise<Uint8Array> {
  const out = await PDFDocument.create()
  for (const p of pages) {
    const img = await out.embedJpg(p.jpeg)
    const page = out.addPage([p.width, p.height])
    page.drawImage(img, { x: 0, y: 0, width: p.width, height: p.height })
  }
  if (title) out.setTitle(title)
  stamp(out)
  return out.save({ useObjectStreams: true })
}

export type PageSize = 'fit' | 'a4' | 'letter'
export type Orientation = 'auto' | 'portrait' | 'landscape'

export interface ImagePageInput {
  bytes: Uint8Array
  kind: 'jpg' | 'png'
}

export interface ImageLayout {
  pageSize: PageSize
  orientation: Orientation
  /** Margin in points. */
  margin: number
}

const SIZES: Record<Exclude<PageSize, 'fit'>, [number, number]> = { a4: [595.28, 841.89], letter: [612, 792] }
/** Images are placed at 96 DPI on "fit" pages: 1 px = 0.75 pt. */
const PX_TO_PT = 0.75
const MAX_PT = 14400 // PDF page size limit (200 inches)

export function layoutImage(imgW: number, imgH: number, layout: ImageLayout) {
  let pageW: number
  let pageH: number
  if (layout.pageSize === 'fit') {
    const scaleDown = Math.min(1, MAX_PT / (imgW * PX_TO_PT + layout.margin * 2), MAX_PT / (imgH * PX_TO_PT + layout.margin * 2))
    const w = imgW * PX_TO_PT * scaleDown
    const h = imgH * PX_TO_PT * scaleDown
    return { pageW: w + layout.margin * 2, pageH: h + layout.margin * 2, x: layout.margin, y: layout.margin, w, h }
  }
  ;[pageW, pageH] = SIZES[layout.pageSize]
  const landscape = layout.orientation === 'landscape' || (layout.orientation === 'auto' && imgW > imgH)
  if (landscape) [pageW, pageH] = [pageH, pageW]
  const boxW = Math.max(1, pageW - layout.margin * 2)
  const boxH = Math.max(1, pageH - layout.margin * 2)
  const scale = Math.min(boxW / imgW, boxH / imgH)
  const w = imgW * scale
  const h = imgH * scale
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h }
}

export async function imagesToPdf(images: ImagePageInput[], layout: ImageLayout, onProgress?: (done: number, total: number) => void): Promise<Uint8Array> {
  if (images.length === 0) throw new Error('Add at least one image.')
  const out = await PDFDocument.create()
  for (let i = 0; i < images.length; i++) {
    const img = images[i]!
    const embedded = img.kind === 'jpg' ? await out.embedJpg(img.bytes) : await out.embedPng(img.bytes)
    const l = layoutImage(embedded.width, embedded.height, layout)
    const page: PDFPage = out.addPage([l.pageW, l.pageH])
    page.drawImage(embedded, { x: l.x, y: l.y, width: l.w, height: l.h })
    onProgress?.(i + 1, images.length)
  }
  stamp(out)
  return out.save({ useObjectStreams: true })
}
