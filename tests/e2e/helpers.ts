import { expect, type Download, type Page } from '@playwright/test'
import { deflateSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib'
import { unzipSync } from 'fflate'

/** All fixtures are generated programmatically, so no third-party files are needed. */

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function crc32(b: Uint8Array) {
  let c = 0xffffffff
  for (const x of b) c = CRC[(c ^ x) & 0xff]! ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type: string, data: Uint8Array) {
  const out = Buffer.alloc(12 + data.length)
  out.writeUInt32BE(data.length, 0)
  out.write(type, 4, 'ascii')
  Buffer.from(data).copy(out, 8)
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length)
  return out
}

/** Photo-like PNG (gradient + deterministic noise) so lossy formats can shrink it. */
export function pngBuffer(width: number, height: number, alpha = false): Buffer {
  const bpp = alpha ? 4 : 3
  const raw = Buffer.alloc((width * bpp + 1) * height)
  let seed = 42
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) % 40) - 20
  for (let y = 0; y < height; y++) {
    const row = y * (width * bpp + 1)
    for (let x = 0; x < width; x++) {
      const i = row + 1 + x * bpp
      raw[i] = Math.max(0, Math.min(255, (x * 255) / width + rnd()))
      raw[i + 1] = Math.max(0, Math.min(255, (y * 255) / height + rnd()))
      raw[i + 2] = Math.max(0, Math.min(255, 128 + rnd()))
      if (alpha) raw[i + 3] = x < width / 2 ? 255 : 0
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = alpha ? 6 : 2
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

export async function pdfBuffer(pages: number, opts: { password?: string; label?: string } = {}): Promise<Buffer> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([400 + i, 500])
    page.drawText(`${opts.label ?? 'Test'} page ${i + 1}`, { x: 40, y: 440, size: 24, font })
  }
  if (opts.password) doc.encrypt({ userPassword: opts.password, ownerPassword: `${opts.password}-owner` })
  return Buffer.from(await doc.save())
}

export const file = (name: string, mimeType: string, buffer: Buffer) => ({ name, mimeType, buffer })

export async function readDownload(d: Download): Promise<Buffer> {
  const path = await d.path()
  return readFileSync(path!)
}

export async function pdfPageCount(buf: Buffer): Promise<number> {
  return (await PDFDocument.load(buf)).getPageCount()
}

export function unzip(buf: Buffer): Record<string, Uint8Array> {
  return unzipSync(new Uint8Array(buf))
}

export function pngSize(buf: Buffer | Uint8Array): { width: number; height: number } {
  const b = Buffer.from(buf)
  expect(b.subarray(1, 4).toString('ascii')).toBe('PNG')
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
}

export const isJpeg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
export const isPng = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50
export const isWebp = (b: Uint8Array) => Buffer.from(b.subarray(8, 12)).toString('ascii') === 'WEBP'
export const isPdf = (b: Uint8Array) => Buffer.from(b.subarray(0, 5)).toString('ascii') === '%PDF-'

/** Collects console errors and uncaught exceptions; assert it's empty at the end of a test. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  return errors
}

/** The hidden file input of the first dropzone, once the page has hydrated and it accepts files. */
export function fileInput(page: Page) {
  return {
    async setInputFiles(files: Parameters<ReturnType<Page['locator']>['setInputFiles']>[0]) {
      await page.locator('[data-dropzone="ready"]').first().waitFor()
      await page.locator('[data-dropzone="ready"] input[type=file]').first().setInputFiles(files)
    },
  }
}
