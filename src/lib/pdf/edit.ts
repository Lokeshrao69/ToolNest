import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from '@cantoo/pdf-lib'
import { openPdf, stamp, type PdfInput } from './ops'
import { formatPageNumber, MIN_CROPPED, normRotation, type NumberFormat, type Rotation } from './edit-shared'

export { formatPageNumber, normRotation, type NumberFormat, type Rotation }

/**
 * Page-level editing operations (rotate, organise, watermark, page numbers, crop, protect, unlock).
 * Pure functions on bytes, run in the PDF worker in the app and directly in Node in unit tests.
 */


/** A page as the reader sees it: size after the page's own /Rotate is applied. */
interface Frame {
  vw: number
  vh: number
  rotation: Rotation
  /** Converts a point in visual coordinates (origin bottom-left as displayed) to page coordinates. */
  toPage(vx: number, vy: number): { x: number; y: number }
}

function frame(page: PDFPage): Frame {
  const box = page.getCropBox()
  const r = normRotation(page.getRotation().angle)
  const { x: bx, y: by, width: w, height: h } = box
  const sideways = r === 90 || r === 270
  return {
    vw: sideways ? h : w,
    vh: sideways ? w : h,
    rotation: r,
    toPage(vx, vy) {
      if (r === 90) return { x: bx + w - vy, y: by + vx }
      if (r === 180) return { x: bx + w - vx, y: by + h - vy }
      if (r === 270) return { x: bx + vy, y: by + h - vx }
      return { x: bx + vx, y: by + vy }
    },
  }
}

export class UnsupportedTextError extends Error {
  constructor() {
    super('This text uses characters the built-in PDF font can’t show. Use Latin letters, digits and common punctuation.')
    this.name = 'UnsupportedTextError'
  }
}

const charsets = new WeakMap<PDFFont, Set<number>>()

function measure(font: PDFFont, text: string, size: number): number {
  let set = charsets.get(font)
  if (!set) charsets.set(font, (set = new Set(font.getCharacterSet())))
  for (const ch of text) if (ch !== ' ' && !set.has(ch.codePointAt(0)!)) throw new UnsupportedTextError()
  try {
    return font.widthOfTextAtSize(text, size)
  } catch {
    throw new UnsupportedTextError()
  }
}

/**
 * Draws text so that it appears at visual position (vx, vy) (the text's bottom-left corner, as
 * displayed) and visual angle `angle`, whatever the page's own rotation is.
 */
function drawVisualText(
  page: PDFPage,
  f: Frame,
  text: string,
  opts: { vx: number; vy: number; angle: number; font: PDFFont; size: number; color: [number, number, number]; opacity: number },
) {
  const p = f.toPage(opts.vx, opts.vy)
  page.drawText(text, {
    x: p.x,
    y: p.y,
    size: opts.size,
    font: opts.font,
    color: rgb(...opts.color),
    opacity: opts.opacity,
    rotate: degrees(opts.angle + f.rotation),
  })
}

function checkPages(pages: number[] | undefined, count: number): Set<number> {
  const list = pages ?? Array.from({ length: count }, (_, i) => i)
  if (list.length === 0) throw new Error('Choose at least one page.')
  for (const p of list) if (!Number.isInteger(p) || p < 0 || p >= count) throw new Error(`Page out of range (the document has ${count} pages).`)
  return new Set(list)
}

const save = (doc: PDFDocument) => {
  stamp(doc)
  return doc.save({ useObjectStreams: true })
}

/* ------------------------------------------------------------------ rotate / organise */

export interface PagePlanItem {
  /** Zero-based index of a page in the source, or 'blank' for a new empty page. */
  source: number | 'blank'
  /** Extra clockwise rotation added to the page's current rotation. */
  rotate: number
}

/**
 * Rebuilds the document in the given page order. Pages can be dropped, reordered, rotated, and
 * blank pages inserted. Pages are copied into a new document (like Split), so text and images stay
 * intact; bookmarks and form fields are not carried over. Use rotatePdf when only rotating.
 */
export async function organizePdf(input: PdfInput, plan: PagePlanItem[]): Promise<Uint8Array> {
  const src = await openPdf(input)
  const count = src.getPageCount()
  if (!plan.some((p) => p.source !== 'blank')) throw new Error('Keep at least one page of the document.')
  const used = new Set<number>()
  for (const item of plan) {
    if (item.source === 'blank') continue
    if (!Number.isInteger(item.source) || item.source < 0 || item.source >= count) throw new Error('Page out of range.')
    if (used.has(item.source)) throw new Error('A page can appear only once.')
    used.add(item.source)
  }
  const out = await PDFDocument.create()
  const sources = plan.flatMap((p) => (p.source === 'blank' ? [] : [p.source]))
  const copied = await out.copyPages(src, sources)
  let next = 0
  let lastSize: [number, number] = [595.28, 841.89]
  for (const item of plan) {
    if (item.source === 'blank') {
      const page = out.addPage(lastSize)
      if (item.rotate) page.setRotation(degrees(normRotation(item.rotate)))
      continue
    }
    const page = out.addPage(copied[next++]!)
    if (item.rotate) page.setRotation(degrees(normRotation(page.getRotation().angle + item.rotate)))
    const box = page.getCropBox()
    lastSize = [box.width, box.height]
  }
  const title = src.getTitle()
  if (title) out.setTitle(title)
  return save(out)
}

/** Rotates pages in place (everything else in the document is kept). */
export async function rotatePdf(input: PdfInput, rotations: number[]): Promise<Uint8Array> {
  const doc = await openPdf(input)
  const pages = doc.getPages()
  if (rotations.length !== pages.length) throw new Error('Rotation list does not match the page count.')
  pages.forEach((page, i) => {
    const r = rotations[i] ?? 0
    if (r) page.setRotation(degrees(normRotation(page.getRotation().angle + r)))
  })
  return save(doc)
}

/* ------------------------------------------------------------------ watermark */

export interface WatermarkOptions {
  text: string
  /** Font size in points. */
  size: number
  /** 0–1. */
  opacity: number
  /** Visual angle in degrees, counter-clockwise. */
  angle: number
  color: [number, number, number]
  layout: 'center' | 'tile'
  /** Zero-based pages; all when omitted. */
  pages?: number[]
}

export async function watermarkPdf(input: PdfInput, opts: WatermarkOptions): Promise<Uint8Array> {
  const text = opts.text.trim()
  if (!text) throw new Error('Enter the watermark text.')
  const doc = await openPdf(input)
  const font = await doc.embedFont(StandardFonts.HelveticaBold)
  const tw = measure(font, text, opts.size)
  const th = font.heightAtSize(opts.size, { descender: false })
  const a = (opts.angle * Math.PI) / 180
  const cos = Math.cos(a)
  const sin = Math.sin(a)
  // Bottom-left corner that puts the text's centre at (cx, cy) once rotated.
  const corner = (cx: number, cy: number) => ({ vx: cx - (tw / 2) * cos + (th / 2) * sin, vy: cy - (tw / 2) * sin - (th / 2) * cos })
  const targets = checkPages(opts.pages, doc.getPageCount())
  doc.getPages().forEach((page, i) => {
    if (!targets.has(i)) return
    const f = frame(page)
    const draw = (cx: number, cy: number) =>
      drawVisualText(page, f, text, { ...corner(cx, cy), angle: opts.angle, font, size: opts.size, color: opts.color, opacity: opts.opacity })
    if (opts.layout === 'center') return draw(f.vw / 2, f.vh / 2)
    const stepX = Math.abs(tw * cos) + Math.abs(th * sin) + opts.size * 3
    const stepY = Math.abs(tw * sin) + Math.abs(th * cos) + opts.size * 3
    const cols = Math.max(1, Math.ceil(f.vw / stepX))
    const rows = Math.max(1, Math.ceil(f.vh / stepY))
    for (let r = 0; r <= rows; r++) {
      const offset = r % 2 ? stepX / 2 : 0
      for (let c = -1; c <= cols; c++) draw(c * stepX + offset + stepX / 2, r * stepY + stepY / 2 - stepY / 4)
    }
  })
  return save(doc)
}

/* ------------------------------------------------------------------ page numbers */

export type NumberPosition = 'bottom-left' | 'bottom-center' | 'bottom-right' | 'top-left' | 'top-center' | 'top-right'

export interface PageNumberOptions {
  position: NumberPosition
  format: NumberFormat
  /** Number printed on the first numbered page. */
  start: number
  size: number
  /** Distance from the page edge in points. */
  margin: number
  /** Leave the first page (e.g. a cover) unnumbered; numbering continues from the next page. */
  skipFirst: boolean
}

export async function numberPages(input: PdfInput, opts: PageNumberOptions): Promise<Uint8Array> {
  if (!Number.isInteger(opts.start) || opts.start < 0) throw new Error('The first number must be 0 or more.')
  const doc = await openPdf(input)
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const pages = doc.getPages()
  const numbered = opts.skipFirst ? pages.length - 1 : pages.length
  const total = opts.start + numbered - 1
  const th = font.heightAtSize(opts.size, { descender: false })
  pages.forEach((page, i) => {
    if (opts.skipFirst && i === 0) return
    const n = opts.start + (opts.skipFirst ? i - 1 : i)
    const text = formatPageNumber(opts.format, n, total)
    const tw = measure(font, text, opts.size)
    const f = frame(page)
    const [v, h] = opts.position.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right']
    const vx = h === 'left' ? opts.margin : h === 'right' ? f.vw - opts.margin - tw : (f.vw - tw) / 2
    const vy = v === 'bottom' ? opts.margin : f.vh - opts.margin - th
    drawVisualText(page, f, text, { vx, vy, angle: 0, font, size: opts.size, color: [0.15, 0.15, 0.15], opacity: 1 })
  })
  return save(doc)
}

/* ------------------------------------------------------------------ crop */

export interface Margins {
  top: number
  right: number
  bottom: number
  left: number
}


/**
 * Crops pages by the given margins (points, measured on the page as it is displayed). Sets both
 * the media box and crop box so viewers and printers agree. Cropped-away content stays in the
 * file; this is not redaction.
 */
export async function cropPdf(input: PdfInput, margins: Margins, pages?: number[]): Promise<Uint8Array> {
  const values = [margins.top, margins.right, margins.bottom, margins.left]
  if (values.some((m) => !Number.isFinite(m) || m < 0)) throw new Error('Margins must be 0 or more.')
  if (values.every((m) => m === 0)) throw new Error('Enter at least one margin to crop.')
  const doc = await openPdf(input)
  const targets = checkPages(pages, doc.getPageCount())
  doc.getPages().forEach((page, i) => {
    if (!targets.has(i)) return
    const { x, y, width: w, height: h } = page.getCropBox()
    const r = normRotation(page.getRotation().angle)
    // Map visual sides to the page's own sides.
    const { top, right, bottom, left } = margins
    const side =
      r === 90 ? { L: top, T: right, R: bottom, B: left }
      : r === 180 ? { L: right, T: bottom, R: left, B: top }
      : r === 270 ? { L: bottom, T: left, R: top, B: right }
      : { L: left, T: top, R: right, B: bottom }
    const nw = w - side.L - side.R
    const nh = h - side.T - side.B
    if (nw < MIN_CROPPED || nh < MIN_CROPPED) throw new Error(`The margins are larger than page ${i + 1}. Use smaller margins.`)
    page.setMediaBox(x + side.L, y + side.B, nw, nh)
    page.setCropBox(x + side.L, y + side.B, nw, nh)
  })
  return save(doc)
}

/* ------------------------------------------------------------------ protect / unlock */

export interface ProtectOptions {
  /** Needed to open the document. */
  password: string
  /** Allow printing without the password-protected owner rights. */
  allowPrinting: boolean
  allowCopying: boolean
  allowEditing: boolean
}

/** Encrypts with AES-256. A separate random owner password keeps the permissions enforceable. */
export async function protectPdf(input: PdfInput, opts: ProtectOptions): Promise<Uint8Array> {
  if (!opts.password) throw new Error('Enter a password.')
  const doc = await openPdf(input)
  const owner = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('')
  doc.encrypt({
    userPassword: opts.password,
    ownerPassword: owner,
    permissions: {
      printing: opts.allowPrinting ? 'highResolution' : false,
      copying: opts.allowCopying,
      contentAccessibility: true,
      modifying: opts.allowEditing,
      annotating: opts.allowEditing,
      fillingForms: opts.allowEditing,
      documentAssembly: opts.allowEditing,
    },
  })
  return save(doc)
}

/** Saves a decrypted copy. The caller must supply the password (we never crack passwords). */
export async function unlockPdf(input: PdfInput): Promise<Uint8Array> {
  const doc = await openPdf(input)
  return save(doc)
}
