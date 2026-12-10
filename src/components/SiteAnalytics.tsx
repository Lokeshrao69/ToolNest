import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react'
import { site } from '@/config/site'
import { redactUrl } from '@/lib/analytics'

const beforeSend = (event: BeforeSendEvent): BeforeSendEvent => ({ ...event, url: redactUrl(event.url) })

/** Cookie-free page-view counting, enabled only for Vercel builds (see scripts/platform.mjs). */
export function SiteAnalytics() {
  if (site.analytics !== 'vercel') return null
  return <Analytics beforeSend={beforeSend} />
}
