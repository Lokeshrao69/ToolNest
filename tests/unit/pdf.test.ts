import { describe, expect, it } from 'vitest'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { getInfo, imagesToPdf, layoutImage, mergePdfs, optimizePdf, openPdf, PdfOpenError, PdfPasswordError, pdfFromJpegPages, splitPdf } from '@/lib/pdf/ops'
import { chunkPages, describeGroup, parsePageRanges } from '@/lib/pdf/ranges'
import { makeJpeg, makePng } from './fixtures'

async function makePdf(pages: number, label = 'Doc', objectStreams = true): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([300 + i, 400])
    page.drawText(`${label} page ${i + 1}`, { x: 20, y: 350, size: 18, font })
  }
  return doc.save({ useObjectStreams: objectStreams })
}

async function pageWidths(bytes: Uint8Array): Promise<number[]> {
  const doc = await PDFDocument.load(bytes)
  return doc.getPages().map((p) => Math.round(p.getWidth()))
}

describe('page ranges', () => {
  it('parses ranges, singles and open ranges', () => {
    expect(parsePageRanges('1-3, 5, 8-', 10).groups).toEqual([[0, 1, 2], [4], [7, 8, 9]])
    expect(parsePageRanges('-2', 5).groups).toEqual([[0, 1]])
    expect(parsePageRanges('1-3\n5\n\n8-10', 10).groups).toEqual([[0, 1, 2], [4], [7, 8, 9]])
    expect(parsePageRanges('3-1', 5).groups).toEqual([[2, 1, 0]])
    expect(parsePageRanges(' 2 to 4 ', 5).groups).toEqual([[1, 2, 3]])
  })
  it('rejects invalid input with a helpful message', () => {
    expect(parsePageRanges('', 5).error).toMatch(/at least one/)
    expect(parsePageRanges('0', 5).error).toMatch(/start at 1/)
    expect(parsePageRanges('2-9', 5).error).toMatch(/beyond the last page \(5\)/)
    expect(parsePageRanges('abc', 5).error).toMatch(/isn’t a valid/)
  })
  it('chunks and describes', () => {
    expect(chunkPages(5, 2)).toEqual([[0, 1], [2, 3], [4]])
    expect(describeGroup([0, 1, 2])).toBe('pages 1–3')
    expect(describeGroup([4])).toBe('page 5')
  })
})

describe('pdf operations', () => {
  it('merges documents in order and keeps every page', async () => {
    const a = await makePdf(2, 'A')
    const b = await makePdf(3, 'B')
    const merged = await mergePdfs([{ bytes: a }, { bytes: b }])
    expect(await pageWidths(merged)).toEqual([300, 301, 300, 301, 302])
    const info = await getInfo({ bytes: merged })
    expect(info.pageCount).toBe(5)
  })

  it('splits into the requested groups', async () => {
    const src = await makePdf(6)
    const parts = await splitPdf({ bytes: src }, [[0, 1], [5], [2, 3, 4]])
    expect(parts).toHaveLength(3)
    expect(await pageWidths(parts[0]!)).toEqual([300, 301])
    expect(await pageWidths(parts[1]!)).toEqual([305])
    expect(await pageWidths(parts[2]!)).toEqual([302, 303, 304])
  })

  it('rejects out-of-range split groups', async () => {
    const src = await makePdf(2)
    await expect(splitPdf({ bytes: src }, [[0, 5]])).rejects.toThrow(/out of range/)
  })

  it('optimises losslessly and keeps the page count', async () => {
    const src = await makePdf(10, 'Doc', false)
    const out = await optimizePdf({ bytes: src })
    expect((await getInfo({ bytes: out })).pageCount).toBe(10)
    expect(out.byteLength).toBeLessThan(src.byteLength)
  })

  it('reports corrupted and non-PDF input clearly', async () => {
    await expect(openPdf({ bytes: new TextEncoder().encode('hello, not a pdf') })).rejects.toBeInstanceOf(PdfOpenError)
    await expect(openPdf({ bytes: new Uint8Array() })).rejects.toBeInstanceOf(PdfOpenError)
    const good = await makePdf(1)
    await expect(openPdf({ bytes: good.slice(0, 40) })).rejects.toBeInstanceOf(PdfOpenError)
  })

  it('handles password-protected PDFs only with the right password', async () => {
    const doc = await PDFDocument.create()
    doc.addPage([200, 200])
    doc.encrypt({ userPassword: 'secret', ownerPassword: 'owner-secret' })
    const bytes = await doc.save()
    await expect(openPdf({ bytes })).rejects.toBeInstanceOf(PdfPasswordError)
    await expect(openPdf({ bytes, password: 'wrong' })).rejects.toMatchObject({ wrongPassword: true })
    const opened = await openPdf({ bytes, password: 'secret' })
    expect(opened.getPageCount()).toBe(1)
    const merged = await mergePdfs([{ bytes, password: 'secret' }, { bytes: await makePdf(1) }])
    expect((await getInfo({ bytes: merged })).pageCount).toBe(2)
  })

  it('builds PDFs from images with correct page layout', async () => {
    const png = makePng(40, 20)
    const jpg = makeJpeg()
    const out = await imagesToPdf(
      [
        { bytes: png, kind: 'png' },
        { bytes: jpg, kind: 'jpg' },
      ],
      { pageSize: 'a4', orientation: 'auto', margin: 0 },
    )
    const doc = await PDFDocument.load(out)
    expect(doc.getPageCount()).toBe(2)
    // 40×20 is landscape → A4 rotated
    expect(Math.round(doc.getPage(0).getWidth())).toBe(842)
  })

  it('lays out images within margins without distortion', () => {
    const l = layoutImage(1000, 500, { pageSize: 'a4', orientation: 'portrait', margin: 36 })
    expect(l.pageW).toBeCloseTo(595.28)
    expect(l.w / l.h).toBeCloseTo(2)
    expect(l.x).toBeGreaterThanOrEqual(36 - 1e-6)
    const fit = layoutImage(800, 600, { pageSize: 'fit', orientation: 'auto', margin: 0 })
    expect(fit.pageW).toBe(600)
    expect(fit.pageH).toBe(450)
  })

  it('assembles rasterised pages', async () => {
    const out = await pdfFromJpegPages([{ jpeg: makeJpeg(), width: 612, height: 792 }], 'Scan')
    const doc = await PDFDocument.load(out)
    expect(doc.getPageCount()).toBe(1)
    expect(doc.getTitle()).toBe('Scan')
  })
})
