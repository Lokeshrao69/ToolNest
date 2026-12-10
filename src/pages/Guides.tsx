import { Link } from 'react-router'
import { ArrowRight, BookOpen } from 'lucide-react'
import { guidePath, guides, type Guide } from '@/content/guides'
import { formatDate } from '@/content/dates'
import { getTool, toolPath } from '@/registry'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { ToolGrid } from '@/components/ToolCard'
import { ShareButton } from '@/components/ShareButton'

export function GuidesIndex() {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Guides' }]} />
      <h1 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">Guides</h1>
      <p className="mt-2 max-w-2xl leading-7 text-muted">
        Short, practical explanations of everyday file tasks: what actually affects the result, and how to get it done.
      </p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {guides.map((g) => (
          <li key={g.slug}>
            <GuideCard guide={g} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function GuideCard({ guide }: { guide: Guide }) {
  return (
    <Link
      to={guidePath(guide)}
      className="group flex h-full flex-col rounded-xl border border-border bg-surface p-4 transition-colors hover:border-border-strong"
    >
      <span className="flex items-start gap-3">
        <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-subtle" aria-hidden />
        <span className="font-medium leading-6 group-hover:underline">{guide.title}</span>
      </span>
      <span className="mt-2 line-clamp-3 pl-7 text-sm leading-6 text-muted">{guide.description}</span>
    </Link>
  )
}

export function GuidePage({ guide }: { guide: Guide }) {
  const used = guide.tools.map(getTool).filter((t) => t !== undefined)
  const others = guides.filter((g) => g.slug !== guide.slug).slice(0, 4)
  const modified = guide.updated ?? guide.published
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Guides', to: '/guides' }, { label: guide.title }]} />
      <article className="mt-6">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-4xl">{guide.title}</h1>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-subtle">
              {modified !== guide.published ? <>Updated <time dateTime={modified}>{formatDate(modified)}</time></> : <>Published <time dateTime={guide.published}>{formatDate(guide.published)}</time></>}
            </p>
            <ShareButton path={guidePath(guide)} title={guide.title} />
          </div>
          <p className="mt-6 text-lg leading-8 text-muted">{guide.intro}</p>
        </header>

        <div className="prose-et mt-2">
          {guide.sections.map((s) => {
            const tool = s.tool ? getTool(s.tool) : undefined
            return (
              <section key={s.heading}>
                <h2>{s.heading}</h2>
                {s.paragraphs?.map((p, i) => <p key={i}>{p}</p>)}
                {s.steps && (
                  <ol>
                    {s.steps.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ol>
                )}
                {s.points && (
                  <ul>
                    {s.points.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                )}
                {tool && (
                  <p>
                    <Link to={toolPath(tool)} className="inline-flex items-center gap-1 font-medium">
                      Open {tool.name} <ArrowRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </p>
                )}
              </section>
            )
          })}
        </div>
      </article>

      <section aria-labelledby="guide-tools" className="mt-14">
        <h2 id="guide-tools" className="text-xl font-semibold tracking-tight">
          Tools in this guide
        </h2>
        <div className="mt-4">
          <ToolGrid tools={used} />
        </div>
      </section>

      {others.length > 0 && (
        <section aria-labelledby="more-guides" className="mt-14">
          <h2 id="more-guides" className="text-xl font-semibold tracking-tight">
            More guides
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {others.map((g) => (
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
