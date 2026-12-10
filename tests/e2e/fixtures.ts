import { test as base } from '@playwright/test'

/**
 * Pages are prerendered, so they are visible before React has hydrated. Input typed before then
 * can be lost, so every navigation waits until the app marks itself interactive.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page)
    page.goto = async (url, options) => {
      const res = await goto(url, options)
      if (res?.ok() !== false) await page.locator('html[data-hydrated]').waitFor({ state: 'attached' })
      return res
    }
    const reload = page.reload.bind(page)
    page.reload = async (options) => {
      const res = await reload(options)
      await page.locator('html[data-hydrated]').waitFor({ state: 'attached' })
      return res
    }
    await use(page)
  },
})
export { expect } from '@playwright/test'
