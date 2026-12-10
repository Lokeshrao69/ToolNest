import { Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { Category, ToolMeta } from '@/registry/types'
import { getTool, relatedTools, sizePages } from '@/registry'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { IconTile } from '@/components/ToolIcon'
import { PrivacyBadge } from '@/components/PrivacyBadge'
import { FavoriteButton } from '@/components/FavoriteButton'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { SizeLinks, ToolGrid } from '@/components/ToolCard'
import { Spinner } from '@/components/ui/Progress'
import { recordRecent } from '@/lib/store'
import { FaqList } from '@/components/FaqList'
import { ShareButton } from '@/components/ShareButton'
import { guides } from '@/content/guides'
import { GuideCard } from '@/pages/Guides'
import { toolPath } from '@/registry'
import { getToolComponent } from '@/tools/components'
import { midSentence } from '@/lib/format'

export function ToolPage({ tool, category }: { tool: ToolMeta; category: Category }) {
  // Stable for the lifetime of this page (the page is keyed by tool id).
  const [Tool] = useState(() => getToolComponent(tool.component))
  const related = relatedTools(tool)
  const toolGuides = guides.filter((g) => g.tools.includes(tool.id))
  const parent = tool.variantOf ? getTool(tool.variantOf) : undefined
  const sizes = sizePages({ of: tool.variantOf ?? tool.id })

  useEffect(() => {
    recordRecent(tool.id)
  }, [tool.id])

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: category.name, to: `/${category.id}` }, { label: tool.name }]} />

      <header className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-4">
          <IconTile name={tool.icon} category={tool.category} size="lg" className="hidden sm:inline-flex" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">{tool.name}</h1>
            <p className="mt-2 max-w-2xl leading-7 text-pretty text-muted">{tool.intro}</p>
            <div className="mt-3">
              <PrivacyBadge tool={tool} />
            </div>
          </div>
        </div>
        <div className="flex gap-2 self-start">
          <ShareButton path={toolPath(tool)} title={tool.name} />
          <FavoriteButton toolId={tool.id} toolName={tool.name} withLabel />
        </div>
      </header>

      <section aria-label={`${tool.name} tool`} className="mt-8 rounded-2xl border border-border bg-surface shadow-soft">
        <ErrorBoundary resetKey={tool.id}>
          <Suspense
            fallback={
              <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-muted" role="status">
                <Spinner /> Loading tool…
              </div>
            }
          >
            <Tool tool={tool} preset={tool.preset ?? {}} />
          </Suspense>
        </ErrorBoundary>
      </section>

      <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-12">
          <section aria-labelledby="howto">
            <h2 id="howto" className="text-xl font-semibold tracking-tight">
              How to use {tool.name}
            </h2>
            <ol className="mt-4 space-y-3">
              {tool.howTo.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-medium tabular-nums">
                    {i + 1}
                  </span>
                  <span className="leading-6 text-muted">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {tool.useCases.length > 0 && (
            <section aria-labelledby="uses">
              <h2 id="uses" className="text-xl font-semibold tracking-tight">
                When to use {tool.name}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {tool.useCases.map((u, i) => (
                  <li key={i} className="flex gap-3 leading-6 text-muted">
                    <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-border-strong" />
                    {u}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="faq">
            <h2 id="faq" className="text-xl font-semibold tracking-tight">
              Frequently asked questions
            </h2>
            <div className="mt-4">
              <FaqList items={tool.faq} />
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          {tool.formats && (
            <section aria-labelledby="formats" className="rounded-xl border border-border p-4">
              <h2 id="formats" className="text-sm font-medium">
                Supported formats
              </h2>
              <dl className="mt-2 space-y-1.5 text-sm">
                {tool.formats.input && (
                  <div className="flex gap-2">
                    <dt className="w-14 shrink-0 text-subtle">Input</dt>
                    <dd className="text-muted">{tool.formats.input.join(', ')}</dd>
                  </div>
                )}
                {tool.formats.output && (
                  <div className="flex gap-2">
                    <dt className="w-14 shrink-0 text-subtle">Output</dt>
                    <dd className="text-muted">{tool.formats.output.join(', ')}</dd>
                  </div>
                )}
              </dl>
              {[...(tool.formats.input ?? []), ...(tool.formats.output ?? [])].some((f) => f.includes('¹')) && (
                <p className="mt-2 text-xs text-subtle">¹ Depends on your browser’s built-in codecs.</p>
              )}
            </section>
          )}
          <section aria-labelledby="privacy-note" className="rounded-xl border border-border p-4">
            <h2 id="privacy-note" className="text-sm font-medium">
              Privacy
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              {tool.accepts
                ? 'Your files are opened and processed by this page in your browser. They are not uploaded, stored or logged.'
                : 'What you type stays in this browser tab. It is not sent, stored or logged.'}
              {tool.engine && <> The {tool.engine}.</>}{' '}
              <Link to="/privacy" className="text-accent-text underline underline-offset-2">
                Privacy policy
              </Link>
            </p>
          </section>
        </aside>
      </div>

      {sizes.length > 0 && (
        <div className="mt-12 rounded-xl border border-border p-4 sm:p-5">
          <SizeLinks tools={parent ? [...sizes, parent] : sizes} current={tool.id} title={parent ? 'Need a different size?' : 'Compress to a common size limit'} />
        </div>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related" className="mt-16">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="related" className="text-xl font-semibold tracking-tight">
              Related tools
            </h2>
            <Link to={`/${category.id}`} className="text-sm text-muted hover:text-fg">
              All {midSentence(category.name)}
            </Link>
          </div>
          <div className="mt-4">
            <ToolGrid tools={related} />
          </div>
        </section>
      )}

      {toolGuides.length > 0 && (
        <section aria-labelledby="tool-guides" className="mt-16">
          <h2 id="tool-guides" className="text-xl font-semibold tracking-tight">
            Guides
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {toolGuides.map((g) => (
              <li key={g.slug}>
                <GuideCard guide={g} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
