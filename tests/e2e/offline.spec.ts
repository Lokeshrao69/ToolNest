import { expect, test } from './fixtures'
import { file, fileInput, isWebp, pngBuffer, readDownload } from './helpers'

test('tools marked "works offline" keep working after going offline', async ({ page, context }) => {
  await page.goto('/image/compress')
  // Wait until the service worker controls the page and has finished precaching.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }))
    }
  })

  await context.setOffline(true)

  // A page never visited before is served from the precache.
  await page.goto('/developer/json-formatter')
  await page.getByLabel('Input').fill('{"offline":true}')
  await expect(page.getByText('Valid JSON', { exact: true })).toBeVisible()

  // The image compressor still processes files with no network at all.
  await page.goto('/image/compress')
  await fileInput(page).setInputFiles(file('photo.png', 'image/png', pngBuffer(400, 300)))
  const [d] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download', exact: true }).click()])
  expect(isWebp(await readDownload(d))).toBe(true)

  await context.setOffline(false)
})
