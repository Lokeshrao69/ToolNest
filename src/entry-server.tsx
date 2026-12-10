import { StrictMode } from 'react'
import { prerenderToNodeStream } from 'react-dom/static'
import { StaticRouter } from 'react-router'
import { App } from './App'
import { allRoutes, resolveRoute, sitemapEntries } from './lib/routes'
import { site } from './config/site'
import { preloadTool } from './tools/components'
import { getPageMeta, renderHead } from './lib/seo'

export { allRoutes, sitemapEntries, site }

/** Renders a route to static HTML, waiting for lazy tool components so their markup is included. */
export async function render(url: string): Promise<{ html: string; head: string }> {
  const route = resolveRoute(url)
  if (route.kind === 'tool') await preloadTool(route.tool.component)
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
    // Never outline large Suspense boundaries: outlining requires inline scripts, which our CSP forbids.
    { progressiveChunkSize: Number.POSITIVE_INFINITY },
  )
  const chunks: Buffer[] = []
  for await (const chunk of prelude) chunks.push(Buffer.from(chunk))
  return { html: Buffer.concat(chunks).toString('utf8'), head: renderHead(getPageMeta(url)) }
}
