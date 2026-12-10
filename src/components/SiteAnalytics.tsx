import { useEffect } from 'react'
import { Analytics, track, type BeforeSendEvent } from '@vercel/analytics/react'
import { site } from '@/config/site'
import { currentToolId, onAnalyticsEvent, redactUrl, type AnalyticsEvent } from '@/lib/analytics'
import { onWorkDone } from '@/lib/support'

const beforeSend = (event: BeforeSendEvent): BeforeSendEvent => ({ ...event, url: redactUrl(event.url) })

function send(e: AnalyticsEvent) {
  const { name, ...props } = e
  track(name, props)
}

/** Forwards product events to Vercel Web Analytics. Only mounted when events are enabled. */
function VercelEvents() {
  useEffect(() => {
    const offEvents = onAnalyticsEvent(send)
    // A download is the clearest sign that a tool did its job.
    const offDone = onWorkDone(() => {
      const tool = currentToolId()
      if (tool) send({ name: 'tool_success', tool })
    })
    return () => {
      offEvents()
      offDone()
    }
  }, [])
  return null
}

/**
 * Cookie-free page-view counting on Vercel builds (see scripts/platform.mjs). Custom events are a
 * separate opt-in (VITE_ANALYTICS_EVENTS=true) because Vercel only records them on paid plans.
 */
export function SiteAnalytics() {
  if (site.analytics !== 'vercel') return null
  return (
    <>
      <Analytics beforeSend={beforeSend} />
      {site.analyticsEvents && <VercelEvents />}
    </>
  )
}
