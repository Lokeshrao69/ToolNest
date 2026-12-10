import { Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router'
import type { Category, ToolMeta } from '@/registry/types'
import { relatedTools } from '@/registry'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { IconTile } from '@/components/ToolIcon'
import { PrivacyBadge } from '@/components/PrivacyBadge'
import { FavoriteButton } from '@/components/FavoriteButton'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ToolGrid } from '@/components/ToolCard'
import { Spinner } from '@/components/ui/Progress'
import { recordRecent } from '@/lib/store'
import { getToolComponent } from '@/tools/components'

export function ToolPage({ tool, category }: { tool: ToolMeta; category: Category }) {
  // Stable for the lifetime of this page (the page is keyed by tool id).
  const [Tool] = useState(() => getToolComponent(tool.component))
  const related = relatedTools(tool)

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
        <FavoriteButton toolId={tool.id} toolName={tool.name} withLabel className="self-start" />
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

          <section aria-labelledby="faq">
            <h2 id="faq" className="text-xl font-semibold tracking-tight">
              Frequently asked questions
            </h2>
            <div className="mt-4 divide-y divide-border rounded-xl border border-border bg-surface">
              {tool.faq.map((item, i) => (
                <details key={i} className="group px-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 font-medium">
                    <h3 className="text-[15px]">{item.q}</h3>
                    <span aria-hidden className="text-subtle transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="pb-4 leading-7 text-muted">{item.a}</p>
                </details>
              ))}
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

      {related.length > 0 && (
        <section aria-labelledby="related" className="mt-16">
          <h2 id="related" className="text-xl font-semibold tracking-tight">
            Related tools
          </h2>
          <div className="mt-4">
            <ToolGrid tools={related} />
          </div>
        </section>
      )}
    </div>
  )
}
