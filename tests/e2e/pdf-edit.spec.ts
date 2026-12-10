import type { Page } from '@playwright/test'
import { PDFDocument } from '@cantoo/pdf-lib'
import { expect, test } from './fixtures'
import { file, fileInput, pdfBuffer, readDownload, trackErrors } from './helpers'

async function download(page: Page, click: () => Promise<void>) {
  const [d] = await Promise.all([page.waitForEvent('download'), click()])
  return { name: d.suggestedFilename(), data: await readDownload(d) }
}

async function open(page: Page, path: string, pages = 3, password?: string) {
  await page.goto(path)
  await fileInput(page).setInputFiles(file('doc.pdf', 'application/pdf', await pdfBuffer(pages, { password })))
}

test.describe('PDF editing tools', () => {
  test('rotates a single page', async ({ page }) => {
    const errors = trackErrors(page)
    await open(page, '/pdf/rotate', 2)
    await page.getByRole('button', { name: 'Rotate Page 1 clockwise' }).click()
    await page.getByRole('button', { name: 'Rotate PDF' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download doc-rotated.pdf' }).click())
    const doc = await PDFDocument.load(out.data)
    expect(doc.getPages().map((p) => p.getRotation().angle)).toEqual([90, 0])
    expect(errors).toEqual([])
  })

  test('reorders and deletes pages', async ({ page }) => {
    await open(page, '/pdf/organize', 3)
    await page.getByRole('button', { name: 'Delete Page 2' }).click()
    await page.getByRole('button', { name: 'Move Page 3 earlier' }).click()
    await expect(page.getByText('(1 page removed)')).toBeVisible()
    await page.getByRole('button', { name: 'Save new PDF' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download doc-organized.pdf' }).click())
    const doc = await PDFDocument.load(out.data)
    // Test pages are 400, 401, 402 points wide.
    expect(doc.getPages().map((p) => Math.round(p.getWidth()))).toEqual([402, 400])
  })

  test('adds a watermark and rejects unsupported characters', async ({ page }) => {
    await open(page, '/pdf/watermark', 1)
    const text = page.getByLabel('Watermark text')
    await text.fill('गोपनीय')
    await expect(page.getByText(/Other scripts aren’t supported yet/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add watermark' })).toBeDisabled()
    await text.fill('DRAFT')
    await page.getByRole('button', { name: 'Add watermark' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download doc-watermarked.pdf' }).click())
    const doc = await PDFDocument.load(out.data)
    expect(doc.getPageCount()).toBe(1)
    expect(out.data.length).toBeGreaterThan((await pdfBuffer(1)).length)
  })

  test('adds page numbers', async ({ page }) => {
    await open(page, '/pdf/page-numbers', 3)
    await page.getByLabel('Format', { exact: true }).selectOption('page-n-of-total')
    await expect(page.getByText('First numbered page: “Page 1 of 3”')).toBeVisible()
    await page.getByRole('button', { name: 'Add page numbers' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download doc-numbered.pdf' }).click())
    expect((await PDFDocument.load(out.data)).getPageCount()).toBe(3)
  })

  test('crops margins', async ({ page }) => {
    await open(page, '/pdf/crop', 1)
    await page.getByLabel('Left (mm)').fill('20')
    await page.getByRole('button', { name: 'Crop PDF' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download doc-cropped.pdf' }).click())
    const box = (await PDFDocument.load(out.data)).getPage(0).getCropBox()
    const mm = 72 / 25.4
    expect(box.width).toBeCloseTo(400 - 30 * mm, 1)
    expect(box.height).toBeCloseTo(500 - 20 * mm, 1)
  })

  test('protects with a password, then unlocks it again', async ({ page }) => {
    await open(page, '/pdf/protect', 2)
    await page.getByLabel('Password', { exact: true }).fill('correct horse')
    await page.getByLabel('Repeat password').fill('correct hors')
    await expect(page.getByText('The passwords don’t match.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Protect PDF' })).toBeDisabled()
    await page.getByLabel('Repeat password').fill('correct horse')
    await page.getByRole('button', { name: 'Protect PDF' }).click()
    const locked = await download(page, () => page.getByRole('button', { name: 'Download doc-protected.pdf' }).click())
    await expect(PDFDocument.load(locked.data)).rejects.toThrow(/encrypted/)
    expect((await PDFDocument.load(locked.data, { password: 'correct horse' })).getPageCount()).toBe(2)

    await page.goto('/pdf/unlock')
    await fileInput(page).setInputFiles(file('doc-protected.pdf', 'application/pdf', locked.data))
    const pw = page.getByLabel(/is password-protected/)
    await pw.fill('correct horse')
    await page.getByRole('button', { name: 'Unlock' }).click()
    await page.getByRole('button', { name: 'Remove password' }).click()
    const open2 = await download(page, () => page.getByRole('button', { name: 'Download doc-protected-unlocked.pdf' }).click())
    const doc = await PDFDocument.load(open2.data)
    expect(doc.isEncrypted).toBe(false)
    expect(doc.getPageCount()).toBe(2)
  })
})
