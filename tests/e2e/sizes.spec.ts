import type { Page } from '@playwright/test'
import { PDFDocument } from '@cantoo/pdf-lib'
import { expect, test } from './fixtures'
import { file, fileInput, isJpeg, pdfBuffer, pngBuffer, readDownload, trackErrors } from './helpers'

async function download(page: Page, click: () => Promise<void>) {
  const [d] = await Promise.all([page.waitForEvent('download'), click()])
  return { name: d.suggestedFilename(), data: await readDownload(d) }
}

/** A "scanned" PDF: each page is a large photo-like image, several MB in total. */
async function scanPdf(pages: number): Promise<Buffer> {
  const doc = await PDFDocument.create()
  const img = await doc.embedPng(pngBuffer(1100, 1500))
  for (let i = 0; i < pages; i++) doc.addPage([595, 842]).drawImage(img, { x: 0, y: 0, width: 595, height: 842 })
  return Buffer.from(await doc.save())
}

test.describe('target-size pages', () => {
  test('compresses a scanned PDF to under 100 KB with the size preset', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/pdf/compress-to-100kb')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Compress PDF to 100 KB')
    const input = await scanPdf(2)
    expect(input.length).toBeGreaterThan(300_000)
    await fileInput(page).setInputFiles(file('scan.pdf', 'application/pdf', input))
    await expect(page.getByLabel('Maximum file size (KB)')).toHaveValue('100')
    await page.getByRole('button', { name: 'Compress PDF', exact: true }).click()
    await expect(page.getByText(/under 100 KB, pages as images at \d+ DPI/)).toBeVisible({ timeout: 60_000 })
    const out = await download(page, () => page.getByRole('button', { name: 'Download scan-100kb.pdf' }).click())
    expect(out.data.length).toBeLessThanOrEqual(100_000)
    expect((await PDFDocument.load(out.data)).getPageCount()).toBe(2)
    expect(errors).toEqual([])
  })

  test('keeps a small text PDF lossless when it already fits', async ({ page }) => {
    await page.goto('/pdf/compress-to-1mb')
    await fileInput(page).setInputFiles(file('letter.pdf', 'application/pdf', await pdfBuffer(2)))
    await page.getByRole('button', { name: 'Compress PDF', exact: true }).click()
    await expect(page.getByText('under 1 MB without quality loss; text is still selectable')).toBeVisible()
  })

  test('resizes a photo to under 20 KB as a JPG', async ({ page }) => {
    await page.goto('/image/resize-to-20kb')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Resize Photo to 20 KB')
    await fileInput(page).setInputFiles(file('photo.png', 'image/png', pngBuffer(1600, 1200)))
    await expect(page.getByLabel('Maximum file size (KB)')).toHaveValue('20')
    await expect(page.getByRole('status').filter({ hasText: 'saved' })).toBeVisible({ timeout: 30_000 })
    const out = await download(page, () => page.getByRole('button', { name: 'Download', exact: true }).click())
    expect(isJpeg(out.data)).toBe(true)
    expect(out.data.length).toBeLessThanOrEqual(20_000)
  })

  test('size pages are linked from the main tools, and to each other', async ({ page }) => {
    await page.goto('/pdf/compress')
    await page.getByRole('link', { name: 'Compress PDF to 200 KB' }).click()
    await expect(page).toHaveURL(/\/pdf\/compress-to-200kb$/)
    await expect(page.getByRole('link', { name: 'Compress PDF to 200 KB' })).toHaveAttribute('aria-current', 'page')
    await page.getByRole('link', { name: 'Compress PDF', exact: true }).last().click()
    await expect(page).toHaveURL(/\/pdf\/compress$/)
    await page.goto('/')
    await expect(page.getByRole('main').getByRole('link', { name: 'Resize Photo to 20 KB' })).toBeVisible()
  })
})
