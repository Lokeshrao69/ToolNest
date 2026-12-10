import { describe, expect, it } from 'vitest'
import { degrees, PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { cropPdf, formatPageNumber, numberPages, organizePdf, protectPdf, unlockPdf, watermarkPdf, UnsupportedTextError } from '@/lib/pdf/edit'
import { openPdf, PdfPasswordError } from '@/lib/pdf/ops'

async function makePdf(pages: number, opts: { rotate?: number; password?: string } = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([300 + i, 400])
    page.drawText(`Page ${i + 1}`, { x: 20, y: 350, size: 18, font })
    if (opts.rotate) page.setRotation(degrees(opts.rotate))
  }
  if (opts.password) doc.encrypt({ userPassword: opts.password, ownerPassword: 'owner-' + opts.password })
  return doc.save()
}

const load = (b: Uint8Array) => PDFDocument.load(b)
/** Raw page content, uncompressed, to check what was drawn. */
async function contentText(bytes: Uint8Array, page = 0): Promise<string> {
  const doc = await PDFDocument.load(bytes)
  const { inflateSync } = await import('node:zlib')
  const p = doc.getPage(page)
  const contents = p.node.Contents()
  if (!contents) return ''
  const streams = contents && 'asArray' in contents ? contents.asArray() : [contents]
  let out = ''
  for (const ref of streams) {
    const s = doc.context.lookup(ref as never) as unknown as { getContents(): Uint8Array; dict: { toString(): string } }
    const raw = s.getContents()
    let data: Uint8Array = raw
    try {
      data = inflateSync(raw)
    } catch {
      /* not compressed */
    }
    out += Buffer.from(data).toString('latin1')
  }
  return out
}

describe('organize and rotate', () => {
  it('reorders, drops, rotates and inserts blank pages', async () => {
    const out = await organizePdf({ bytes: await makePdf(3) }, [
      { source: 2, rotate: 90 },
      { source: 'blank', rotate: 0 },
      { source: 0, rotate: 0 },
    ])
    const doc = await load(out)
    expect(doc.getPageCount()).toBe(3)
    expect(Math.round(doc.getPage(0).getWidth())).toBe(302)
    expect(doc.getPage(0).getRotation().angle).toBe(90)
    expect(await contentText(out, 1)).toBe('')
    expect(Math.round(doc.getPage(2).getWidth())).toBe(300)
  })
  it('adds to an existing rotation', async () => {
    const out = await organizePdf({ bytes: await makePdf(1, { rotate: 270 }) }, [{ source: 0, rotate: 180 }])
    expect((await load(out)).getPage(0).getRotation().angle).toBe(90)
  })
  it('rejects plans without pages or with duplicates', async () => {
    const bytes = await makePdf(2)
    await expect(organizePdf({ bytes }, [{ source: 'blank', rotate: 0 }])).rejects.toThrow(/at least one page/)
    await expect(organizePdf({ bytes }, [{ source: 0, rotate: 0 }, { source: 0, rotate: 0 }])).rejects.toThrow(/only once/)
  })
})

describe('watermark and page numbers', () => {
  it('draws the watermark on the chosen pages only', async () => {
    const out = await watermarkPdf({ bytes: await makePdf(2) }, { text: 'CONFIDENTIAL', size: 40, opacity: 0.3, angle: 45, color: [1, 0, 0], layout: 'center', pages: [1] })
    expect(await contentText(out, 1)).toMatch(/Tj|TJ/)
    expect((await contentText(out, 0)).match(/Tj/g)?.length).toBe(1) // only the original text
  })
  it('tiles the watermark', async () => {
    const out = await watermarkPdf({ bytes: await makePdf(1) }, { text: 'DRAFT', size: 20, opacity: 0.2, angle: 30, color: [0, 0, 0], layout: 'tile' })
    expect((await contentText(out)).match(/Tj/g)!.length).toBeGreaterThan(5)
  })
  it('explains unsupported characters', async () => {
    await expect(watermarkPdf({ bytes: await makePdf(1) }, { text: 'गोपनीय', size: 20, opacity: 1, angle: 0, color: [0, 0, 0], layout: 'center' })).rejects.toBeInstanceOf(UnsupportedTextError)
  })
  it('formats page numbers', () => {
    expect(formatPageNumber('n', 3, 9)).toBe('3')
    expect(formatPageNumber('page-n-of-total', 3, 9)).toBe('Page 3 of 9')
    expect(formatPageNumber('n-of-total', 1, 2)).toBe('1 of 2')
  })
  it('numbers pages, optionally skipping the cover', async () => {
    const out = await numberPages({ bytes: await makePdf(3) }, { position: 'bottom-center', format: 'page-n-of-total', start: 1, size: 10, margin: 24, skipFirst: true })
    expect(await contentText(out, 0)).not.toContain('Page 1 of')
    // Helvetica text is hex-encoded in content streams.
    const hex = (s: string) => Buffer.from(s, 'latin1').toString('hex').toUpperCase()
    expect((await contentText(out, 1)).toUpperCase()).toContain(hex('Page 1 of 2'))
    expect((await contentText(out, 2)).toUpperCase()).toContain(hex('Page 2 of 2'))
  })
})

describe('crop', () => {
  it('crops by visual margins', async () => {
    const out = await cropPdf({ bytes: await makePdf(1) }, { top: 10, right: 20, bottom: 30, left: 40 })
    const p = (await load(out)).getPage(0)
    expect(p.getCropBox()).toEqual({ x: 40, y: 30, width: 240, height: 360 })
    expect(p.getMediaBox()).toEqual({ x: 40, y: 30, width: 240, height: 360 })
  })
  it('maps margins on rotated pages', async () => {
    const out = await cropPdf({ bytes: await makePdf(1, { rotate: 90 }) }, { top: 10, right: 0, bottom: 0, left: 0 })
    // Visual top of a page rotated 90° clockwise is the page's left edge.
    expect((await load(out)).getPage(0).getCropBox()).toEqual({ x: 10, y: 0, width: 290, height: 400 })
  })
  it('rejects margins larger than the page', async () => {
    await expect(cropPdf({ bytes: await makePdf(1) }, { top: 0, right: 200, bottom: 0, left: 200 })).rejects.toThrow(/larger than page 1/)
  })
})

describe('protect and unlock', () => {
  it('protects with a password that is then required', async () => {
    const out = await protectPdf({ bytes: await makePdf(2) }, { password: 'secret-1', allowPrinting: true, allowCopying: false, allowEditing: false })
    await expect(openPdf({ bytes: out })).rejects.toBeInstanceOf(PdfPasswordError)
    await expect(openPdf({ bytes: out, password: 'nope' })).rejects.toBeInstanceOf(PdfPasswordError)
    expect((await openPdf({ bytes: out, password: 'secret-1' })).getPageCount()).toBe(2)
  })
  it('unlocks with the right password and the result opens without one', async () => {
    const locked = await makePdf(2, { password: 'pw' })
    const out = await unlockPdf({ bytes: locked, password: 'pw' })
    const doc = await PDFDocument.load(out)
    expect(doc.isEncrypted).toBe(false)
    expect(doc.getPageCount()).toBe(2)
    expect(await contentText(out, 0)).toMatch(/Tj/)
  })
  it('refuses to unlock with a wrong password', async () => {
    await expect(unlockPdf({ bytes: await makePdf(1, { password: 'pw' }), password: 'x' })).rejects.toBeInstanceOf(PdfPasswordError)
  })
})

describe('rotate in place', () => {
  it('rotates individual pages relative to their current rotation', async () => {
    const { rotatePdf } = await import('@/lib/pdf/edit')
    const out = await rotatePdf({ bytes: await makePdf(2, { rotate: 90 }) }, [90, -90])
    const doc = await load(out)
    expect(doc.getPage(0).getRotation().angle).toBe(180)
    expect(doc.getPage(1).getRotation().angle).toBe(0)
  })
  it('keeps a decrypted document readable after saving', async () => {
    const { optimizePdf } = await import('@/lib/pdf/ops')
    const out = await optimizePdf({ bytes: await makePdf(1, { password: 'pw' }), password: 'pw' })
    expect((await PDFDocument.load(out)).isEncrypted).toBe(false)
    expect(await contentText(out)).toMatch(/Tj/)
  })
})
