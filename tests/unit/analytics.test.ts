import { describe, expect, it } from 'vitest'
import { redactUrl } from '@/lib/analytics'
import { applyPlatformEnv } from '../../scripts/platform.mjs'

describe('redactUrl', () => {
  it('drops search terms and fragments', () => {
    expect(redactUrl('https://x.dev/tools?q=bank%20statement#top')).toBe('https://x.dev/tools')
    expect(redactUrl('https://x.dev/pdf/merge')).toBe('https://x.dev/pdf/merge')
  })
})

const env = (e: Record<string, string>) => applyPlatformEnv(e as NodeJS.ProcessEnv)

describe('applyPlatformEnv', () => {
  it('enables Vercel analytics on Vercel only and never derives the canonical URL from the host', () => {
    const v = env({ VERCEL: '1', VERCEL_ENV: 'production', VERCEL_PROJECT_PRODUCTION_URL: 'tool-nest.vercel.app' })
    expect(v).toMatchObject({ VITE_HOSTING: 'vercel', VITE_ANALYTICS: 'vercel', VITE_INDEXABLE: 'true' })
    expect(v.VITE_SITE_URL).toBeUndefined()
    expect(env({ CF_PAGES: '1', CF_PAGES_BRANCH: 'main' })).toMatchObject({ VITE_HOSTING: 'cloudflare', VITE_ANALYTICS: '', VITE_INDEXABLE: 'true' })
    expect(env({})).toMatchObject({ VITE_HOSTING: '', VITE_ANALYTICS: '', VITE_INDEXABLE: 'true' })
  })
  it('marks preview and branch deployments as not indexable', () => {
    expect(env({ VERCEL: '1', VERCEL_ENV: 'preview' }).VITE_INDEXABLE).toBe('false')
    expect(env({ CF_PAGES: '1', CF_PAGES_BRANCH: 'develop', PRODUCTION_BRANCH: 'main' }).VITE_INDEXABLE).toBe('false')
    // Without PRODUCTION_BRANCH we never guess: a wrong guess would noindex the live site.
    expect(env({ CF_PAGES: '1', CF_PAGES_BRANCH: 'develop' }).VITE_INDEXABLE).toBe('true')
    expect(env({ CF_PAGES: '1', CF_PAGES_BRANCH: 'release', PRODUCTION_BRANCH: 'release' }).VITE_INDEXABLE).toBe('true')
  })
  it('never overrides explicit settings', () => {
    expect(env({ VERCEL: '1', VERCEL_ENV: 'preview', VITE_ANALYTICS: '', VITE_INDEXABLE: 'true' })).toMatchObject({ VITE_ANALYTICS: '', VITE_INDEXABLE: 'true' })
  })
})
