import { expect, test } from './fixtures'
import { trackErrors } from './helpers'

test('homepage renders prerendered content and hydrates without errors', async ({ page }) => {
  const errors = trackErrors(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Free online tools for everyday tasks')
  // Every tool is shown straight away as a tile.
  const main = page.getByRole('main')
  const grid = main.getByRole('list', { name: 'All tools' })
  await expect(grid.getByRole('link', { name: 'Merge PDF' })).toBeVisible()
  await expect(grid.getByRole('link', { name: /^(Word Counter|QR Code Generator)$/ })).toHaveCount(2)
  await page.waitForLoadState('networkidle')
  expect(errors).toEqual([])
})

test('homepage category filter narrows the tiles', async ({ page }) => {
  await page.goto('/')
  const main = page.getByRole('main')
  await main.getByRole('button', { name: 'PDF', exact: true }).click()
  const grid = main.getByRole('list', { name: 'PDF tools' })
  await expect(grid.getByRole('link', { name: 'Protect PDF' })).toBeVisible()
  await expect(grid.getByRole('link', { name: 'Word Counter' })).toHaveCount(0)
  await main.getByRole('button', { name: 'All tools' }).click()
  await expect(main.getByRole('list', { name: 'All tools' }).getByRole('link', { name: 'Word Counter' })).toBeVisible()
})

test('homepage search button opens search that understands everyday phrasing', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('main').getByRole('button', { name: /Search tools/ }).click()
  const box = page.getByRole('dialog', { name: 'Search tools' }).getByRole('combobox')
  await expect(box).toBeFocused()
  await box.fill('make photo smaller')
  await expect(page.getByRole('option').first()).toContainText('Compress Image')
  await box.press('Enter')
  await expect(page).toHaveURL(/\/image\/compress$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Compress Image')
})

test('command palette opens with Ctrl+K and opens a tool', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard shortcut is desktop-only')
  await page.goto('/about')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Control+k')
  const dialog = page.getByRole('dialog', { name: 'Search tools' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('combobox').fill('combine documents')
  await expect(dialog.getByRole('option').first()).toContainText('Merge PDF')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/pdf\/merge$/)
  await expect(dialog).toBeHidden()
})

test('favorites persist locally and can be cleared', async ({ page }) => {
  await page.goto('/text/word-counter')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.goto('/favorites')
  await expect(page.getByRole('link', { name: 'Word Counter' }).first()).toBeVisible()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: /Clear favorites/ }).click()
  await expect(page.getByText('Star a tool to keep it here.')).toBeVisible()
})

test('theme toggle switches to dark mode and remembers it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const toggle = page.getByRole('button', { name: /theme/ })
  await toggle.click() // system → light
  await toggle.click() // light → dark
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('unknown URLs return a real 404 page', async ({ page }) => {
  const res = await page.goto('/this/does-not-exist')
  expect(res?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page doesn’t exist')
})

test('tool pages have unique SEO metadata and structured data', async ({ page }) => {
  await page.goto('/pdf/compress')
  await expect(page).toHaveTitle(/Compress PDF/)
  const canonical = await page.locator('link[rel=canonical]').getAttribute('href')
  expect(canonical).toMatch(/\/pdf\/compress$/)
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents()
  expect(ld.map((j) => JSON.parse(j)['@type'])).toEqual(['BreadcrumbList', 'WebApplication', 'FAQPage'])
})

test('mobile menu opens and links work', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only')
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'All tools' }).click()
  await expect(page).toHaveURL(/\/tools$/)
})

test('header links to Buy Me a Coffee in a new tab', async ({ page }) => {
  await page.goto('/')
  const link = page.getByRole('banner').getByRole('link', { name: /Buy me a coffee/ })
  await expect(link).toHaveAttribute('href', 'https://buymeacoffee.com/lowkey1')
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(link).toHaveAttribute('rel', /noopener/)
})

test('a thank-you card appears after the first download only, and can be closed', async ({ page }) => {
  await page.goto('/generators/qr-code')
  await page.getByLabel('Website address').fill('example.com')
  const card = page.getByRole('complementary', { name: 'Support UsePDFTools' })
  await expect(card).toHaveCount(0)
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'PNG' }).click()])
  await expect(card).toBeVisible()
  await expect(card.getByRole('link', { name: 'Buy me a coffee' })).toHaveAttribute('href', 'https://buymeacoffee.com/lowkey1')
  await card.getByRole('button', { name: 'Maybe later' }).click()
  await expect(card).toHaveCount(0)
  // Not shown again in the same session.
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'SVG' }).click()])
  await page.waitForTimeout(1200)
  await expect(card).toHaveCount(0)
})

test('guides are listed, readable and link to the tools they describe', async ({ page }) => {
  await page.goto('/guides')
  await page.getByRole('link', { name: /How to compress a PDF/ }).click()
  await expect(page).toHaveURL(/\/guides\/compress-pdf-without-losing-quality$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How to compress a PDF without losing too much quality')
  await page.getByRole('link', { name: 'Open Compress PDF' }).click()
  await expect(page).toHaveURL(/\/pdf\/compress$/)
})

test('category pages introduce the category and link to other categories', async ({ page }) => {
  await page.goto('/pdf')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Free online PDF tools')
  await expect(page.getByRole('heading', { name: 'Which tool do you need?' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Other categories' }).getByRole('link', { name: 'Image tools' }).click()
  await expect(page).toHaveURL(/\/image$/)
})

test('FAQ page answers common questions', async ({ page }) => {
  await page.goto('/faq')
  await page.getByText('Are my files uploaded to a server?').click()
  await expect(page.getByText(/Every tool currently on UsePDFTools processes your files inside your browser tab/)).toBeVisible()
})

test('share button copies the canonical link', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'touch devices use the system share sheet')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/text/word-counter')
  await page.getByRole('button', { name: 'Share' }).click()
  await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^https:\/\/.+\/text\/word-counter$/)
})

test('robots.txt and sitemap.xml are served and consistent', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toMatch(/Sitemap: https:\/\/.+\/sitemap\.xml/)
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain('/pdf/merge</loc>')
  expect(sitemap).toContain('/guides/create-a-qr-code</loc>')
  expect(sitemap).not.toContain('/favorites')
})
