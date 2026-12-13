import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { file, fileInput, isJpeg, isPdf, isPng, isWebp, pdfBuffer, pdfPageCount, pngBuffer, pngSize, readDownload, trackErrors, unzip } from './helpers'

async function download(page: Page, click: () => Promise<void>) {
  const [d] = await Promise.all([page.waitForEvent('download'), click()])
  return { name: d.suggestedFilename(), data: await readDownload(d) }
}

const PNG = pngBuffer(600, 400)

test.describe('image tools', () => {
  test('compresses a PNG to a smaller WebP with a before/after preview', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/image/compress')
    await fileInput(page).setInputFiles(file('photo.png', 'image/png', PNG))
    await expect(page.getByRole('img', { name: 'Compressed' })).toBeVisible()
    const out = await download(page, () => page.getByRole('button', { name: 'Download', exact: true }).click())
    expect(out.name).toBe('photo-compressed.webp')
    expect(isWebp(out.data)).toBe(true)
    expect(out.data.length).toBeLessThan(PNG.length)
    expect(errors).toEqual([])
  })

  test('meets a maximum target size', async ({ page }) => {
    await page.goto('/image/compress')
    await fileInput(page).setInputFiles(file('photo.png', 'image/png', PNG))
    await page.getByLabel('Maximum file size (KB)').fill('8')
    await expect(page.getByRole('status').filter({ hasText: 'saved' })).toBeVisible()
    const out = await download(page, () => page.getByRole('button', { name: 'Download', exact: true }).click())
    expect(out.data.length).toBeLessThanOrEqual(8 * 1024)
  })

  test('batch compresses and downloads a ZIP', async ({ page }) => {
    await page.goto('/image/compress')
    await fileInput(page).setInputFiles([file('a.png', 'image/png', PNG), file('b.png', 'image/png', pngBuffer(300, 200))])
    const zipBtn = page.getByRole('button', { name: 'Download all as ZIP' })
    await expect(zipBtn).toBeEnabled()
    const out = await download(page, () => zipBtn.click())
    const entries = unzip(out.data)
    expect(Object.keys(entries).sort()).toEqual(['a-compressed.webp', 'b-compressed.webp'])
    for (const data of Object.values(entries)) expect(isWebp(data)).toBe(true)
  })

  test('resizes to 50% keeping the PNG format', async ({ page }) => {
    await page.goto('/image/resize')
    await fileInput(page).setInputFiles(file('big.png', 'image/png', PNG))
    const out = await download(page, () => page.getByRole('button', { name: 'Download', exact: true }).click())
    expect(out.name).toBe('big-resized.png')
    expect(pngSize(out.data)).toEqual({ width: 300, height: 200 })
  })

  test('converts PNG with transparency to JPG', async ({ page }) => {
    await page.goto('/image/png-to-jpg')
    await fileInput(page).setInputFiles(file('logo.png', 'image/png', pngBuffer(200, 100, true)))
    const out = await download(page, () => page.getByRole('button', { name: 'Download', exact: true }).click())
    expect(out.name).toBe('logo.jpg')
    expect(isJpeg(out.data)).toBe(true)
  })

  test('rejects files that are not images', async ({ page }) => {
    await page.goto('/image/compress')
    await fileInput(page).setInputFiles(file('notes.png', 'image/png', Buffer.from('definitely not an image')))
    await expect(page.getByRole('alert')).toContainText('doesn’t look like an image')
  })

  test('chains a result into another tool without re-uploading', async ({ page }) => {
    await page.goto('/image/png-to-jpg')
    await fileInput(page).setInputFiles(file('scan.png', 'image/png', PNG))
    await expect(page.getByRole('button', { name: 'Download', exact: true })).toBeEnabled()
    await page.getByRole('button', { name: 'Continue with…' }).click()
    await page.getByRole('button', { name: 'JPG to PDF' }).click()
    await expect(page).toHaveURL(/\/pdf\/jpg-to-pdf$/)
    await expect(page.getByText('scan.jpg')).toBeVisible()
    const out = await download(page, async () => {
      await page.getByRole('button', { name: 'Create PDF' }).click()
      await page.getByRole('button', { name: /^Download scan\.pdf$/ }).click()
    })
    expect(await pdfPageCount(out.data)).toBe(1)
  })
})

test.describe('PDF tools', () => {
  test('merges PDFs in order', async ({ page }) => {
    const errors = trackErrors(page)
    await page.goto('/pdf/merge')
    await fileInput(page).setInputFiles([file('a.pdf', 'application/pdf', await pdfBuffer(2)), file('b.pdf', 'application/pdf', await pdfBuffer(3))])
    const run = page.getByRole('button', { name: 'Merge 2 PDFs' })
    await expect(run).toBeEnabled()
    await run.click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download a-merged.pdf' }).click())
    expect(isPdf(out.data)).toBe(true)
    expect(await pdfPageCount(out.data)).toBe(5)
    expect(errors).toEqual([])
  })

  test('unlocks password-protected PDFs only with the right password', async ({ page }) => {
    await page.goto('/pdf/merge')
    await fileInput(page).setInputFiles([
      file('locked.pdf', 'application/pdf', await pdfBuffer(1, { password: 'open-sesame' })),
      file('plain.pdf', 'application/pdf', await pdfBuffer(1)),
    ])
    const pw = page.getByLabel(/is password-protected/)
    await pw.fill('wrong')
    await page.getByRole('button', { name: 'Unlock' }).click()
    await expect(page.getByText('That password is incorrect.')).toBeVisible()
    await pw.fill('open-sesame')
    await page.getByRole('button', { name: 'Unlock' }).click()
    await page.getByRole('button', { name: 'Merge 2 PDFs' }).click()
    const out = await download(page, () => page.getByRole('button', { name: /^Download .*merged\.pdf$/ }).click())
    expect(await pdfPageCount(out.data)).toBe(2)
  })

  test('rejects non-PDF and empty files with clear messages', async ({ page }) => {
    await page.goto('/pdf/merge')
    await fileInput(page).setInputFiles(file('fake.pdf', 'application/pdf', Buffer.from('hello world')))
    await expect(page.getByRole('alert')).toContainText('is not a PDF file')
    await fileInput(page).setInputFiles(file('empty.pdf', 'application/pdf', Buffer.alloc(0)))
    await expect(page.getByRole('alert')).toContainText('is empty')
  })

  test('splits by ranges into a ZIP', async ({ page }) => {
    await page.goto('/pdf/split')
    await fileInput(page).setInputFiles(file('doc.pdf', 'application/pdf', await pdfBuffer(6)))
    await expect(page.getByText('6 pages')).toBeVisible()
    // Nothing is filled in for the user, and the button waits until they type ranges.
    await expect(page.getByLabel('Page ranges')).toHaveValue('')
    await expect(page.getByRole('button', { name: 'Split PDF' })).toBeDisabled()
    await page.getByLabel('Page ranges').fill('1-3, 4-6')
    await page.getByRole('button', { name: 'Split PDF' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download all as ZIP' }).click())
    const entries = unzip(out.data)
    expect(Object.keys(entries).sort()).toEqual(['doc-pages-1-3.pdf', 'doc-pages-4-6.pdf'])
    for (const d of Object.values(entries)) expect(await pdfPageCount(Buffer.from(d))).toBe(3)
  })

  test('keeps every file when two ranges give the same name', async ({ page }) => {
    await page.goto('/pdf/split')
    await fileInput(page).setInputFiles(file('doc.pdf', 'application/pdf', await pdfBuffer(4)))
    await expect(page.getByText('4 pages')).toBeVisible()
    await page.getByLabel('Page ranges').fill('1-2, 1-2')
    await page.getByRole('button', { name: 'Split PDF' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download all as ZIP' }).click())
    expect(Object.keys(unzip(out.data)).sort()).toEqual(['doc-pages-1-2 (2).pdf', 'doc-pages-1-2.pdf'])
  })

  test('shows a validation error for an impossible range', async ({ page }) => {
    await page.goto('/pdf/split')
    await fileInput(page).setInputFiles(file('doc.pdf', 'application/pdf', await pdfBuffer(2)))
    await page.getByLabel('Page ranges').fill('1-9')
    await expect(page.getByText('goes beyond the last page (2)')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Split PDF' })).toBeDisabled()
  })

  test('compresses losslessly and with strong compression', async ({ page }) => {
    const src = await pdfBuffer(3)
    await page.goto('/pdf/compress')
    await fileInput(page).setInputFiles(file('report.pdf', 'application/pdf', src))
    await page.getByRole('button', { name: 'Compress PDF' }).click()
    let out = await download(page, () => page.getByRole('button', { name: 'Download report-compressed.pdf' }).click())
    expect(await pdfPageCount(out.data)).toBe(3)

    await page.getByRole('button', { name: 'Compress other files' }).click()
    await fileInput(page).setInputFiles(file('report.pdf', 'application/pdf', src))
    await page.getByText('Strong', { exact: true }).click()
    await expect(page.getByText('Strong compression is lossy')).toBeVisible()
    await page.getByRole('button', { name: 'Compress PDF' }).click()
    out = await download(page, () => page.getByRole('button', { name: 'Download report-compressed.pdf' }).click())
    expect(await pdfPageCount(out.data)).toBe(3)
  })

  test('cancels a long-running compression', async ({ page }) => {
    await page.goto('/pdf/compress')
    await fileInput(page).setInputFiles(file('long.pdf', 'application/pdf', await pdfBuffer(80)))
    await page.getByText('Strong', { exact: true }).click()
    await page.getByLabel('Resolution').selectOption('200')
    await page.getByRole('button', { name: 'Compress PDF' }).click()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByRole('button', { name: 'Compress PDF' })).toBeVisible()
    await expect(page.getByText('Your file is ready.')).toHaveCount(0)
  })

  test('converts PDF pages to JPG images', async ({ page }) => {
    await page.goto('/pdf/to-jpg')
    await fileInput(page).setInputFiles(file('slides.pdf', 'application/pdf', await pdfBuffer(2)))
    await page.getByRole('button', { name: 'Convert 2 pages' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download all as ZIP' }).click())
    const entries = unzip(out.data)
    expect(Object.keys(entries).sort()).toEqual(['slides-page-1.jpg', 'slides-page-2.jpg'])
    for (const d of Object.values(entries)) expect(isJpeg(d)).toBe(true)
  })

  test('creates a PDF from several images', async ({ page }) => {
    await page.goto('/pdf/png-to-pdf')
    await fileInput(page).setInputFiles([file('1.png', 'image/png', pngBuffer(200, 300)), file('2.png', 'image/png', pngBuffer(300, 200, true))])
    await page.getByRole('button', { name: 'Create PDF' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download images.pdf' }).click())
    expect(await pdfPageCount(out.data)).toBe(2)
  })
})

test.describe('other flagship tools', () => {
  test('generates a QR code PNG and SVG', async ({ page }) => {
    await page.goto('/generators/qr-code')
    await page.getByLabel('Website address').fill('example.com')
    await expect(page.getByRole('img', { name: 'QR code preview' })).toBeVisible()
    await expect(page.getByText('https://example.com')).toBeVisible()
    const png = await download(page, () => page.getByRole('button', { name: 'PNG' }).click())
    expect(isPng(png.data)).toBe(true)
    const svg = await download(page, () => page.getByRole('button', { name: 'SVG' }).click())
    expect(svg.data.toString()).toContain('<svg')
  })

  test('Wi-Fi QR preset asks for network details', async ({ page }) => {
    await page.goto('/generators/wifi-qr-code')
    await page.getByLabel('Network name (SSID)').fill('Home')
    await page.getByLabel('Password', { exact: true }).fill('secret')
    await expect(page.getByRole('img', { name: 'QR code preview' })).toBeVisible()
  })

  test('formats JSON and pinpoints errors', async ({ page }) => {
    await page.goto('/developer/json-formatter')
    const input = page.getByLabel('Input')
    await input.fill('{"a":1,"b":[true,null]}')
    await expect(page.getByText('Valid JSON', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Output')).toHaveValue('{\n  "a": 1,\n  "b": [\n    true,\n    null\n  ]\n}')
    await input.fill('{\n  "a": 1,\n}')
    await expect(page.getByRole('alert')).toContainText('line 3, column 1')
    await expect(page.getByRole('alert')).toContainText('Trailing comma')
  })

  test('creates a ZIP archive with the right contents', async ({ page }) => {
    await page.goto('/file/zip-creator')
    await fileInput(page).setInputFiles([file('a.txt', 'text/plain', Buffer.from('hello')), file('b.json', 'application/json', Buffer.from('{"x":1}'))])
    await page.getByRole('button', { name: 'Create ZIP' }).click()
    const out = await download(page, () => page.getByRole('button', { name: 'Download archive.zip' }).click())
    const entries = unzip(out.data)
    expect(Buffer.from(entries['a.txt']!).toString()).toBe('hello')
    expect(Buffer.from(entries['b.json']!).toString()).toBe('{"x":1}')
  })

  test('counts words instantly', async ({ page }) => {
    await page.goto('/text/word-counter')
    await page.getByLabel('Your text').fill('One two three. Four five!')
    const words = page.locator('dl > div').filter({ hasText: 'Words' }).first()
    await expect(words).toContainText('5')
    await expect(page.locator('dl > div').filter({ hasText: 'Sentences' }).first()).toContainText('2')
  })
})
