import { describe, expect, it } from 'vitest'
import { redactUrl } from '@/lib/analytics'
import { applyPlatformEnv } from '../../scripts/platform.mjs'

describe('redactUrl', () => {
  it('drops search terms and fragments', () => {
    expect(redactUrl('https://x.dev/tools?q=bank%20statement#top')).toBe('https://x.dev/tools')
    expect(redactUrl('https://x.dev/pdf/merge')).toBe('https://x.dev/pdf/merge')
  })
})

describe('applyPlatformEnv', () => {
  it('enables analytics and the production URL on Vercel only', () => {
    const v = applyPlatformEnv({ VERCEL: '1', VERCEL_PROJECT_PRODUCTION_URL: 'tool-nest.vercel.app' } as NodeJS.ProcessEnv)
    expect(v).toMatchObject({ VITE_HOSTING: 'vercel', VITE_ANALYTICS: 'vercel', VITE_SITE_URL: 'https://tool-nest.vercel.app' })
    expect(applyPlatformEnv({ CF_PAGES: '1' } as NodeJS.ProcessEnv)).toMatchObject({ VITE_HOSTING: 'cloudflare', VITE_ANALYTICS: '' })
    expect(applyPlatformEnv({} as NodeJS.ProcessEnv)).toMatchObject({ VITE_HOSTING: '', VITE_ANALYTICS: '' })
  })
  it('never overrides explicit settings', () => {
    const v = applyPlatformEnv({ VERCEL: '1', VITE_ANALYTICS: '', VITE_SITE_URL: 'https://example.org' } as NodeJS.ProcessEnv)
    expect(v).toMatchObject({ VITE_ANALYTICS: '', VITE_SITE_URL: 'https://example.org' })
  })
})
