import { Link } from 'react-router'
import type { Category } from '@/registry/types'
import { activeCategories, sizePages, toolsInCategory } from '@/registry'
import { guides } from '@/content/guides'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { SizeLinks, ToolGrid } from '@/components/ToolCard'
import { IconTile } from '@/components/ToolIcon'
import { GuideCard } from '@/pages/Guides'
import { midSentence } from '@/lib/format'

export function CategoryPage({ category }: { category: Category }) {
  const list = toolsInCategory(category.id)
  const ids = new Set(list.map((t) => t.id))
  const categoryGuides = guides.filter((g) => g.tools.some((id) => ids.has(id)))
  const others = activeCategories().filter((c) => c.id !== category.id)
  const [lead, ...more] = category.intro ?? [category.description]

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: category.name }]} />
      <header className="mt-6 flex items-start gap-4">
        <IconTile name={category.icon} category={category.id} size="lg" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Free online {midSentence(category.name)}</h1>
          <p className="mt-2 max-w-3xl leading-7 text-muted">{lead}</p>
        </div>
      </header>

      <section aria-labelledby="cat-tools" className="mt-8">
        <h2 id="cat-tools" className="sr-only">
          {list.length} {list.length === 1 ? 'tool' : 'tools'}
        </h2>
        <ToolGrid tools={list} />
        <SizeLinks tools={sizePages({ category: category.id })} title="Common size limits" className="mt-6" />
      </section>

      {more.length > 0 && (
        <section aria-labelledby="cat-choose" className="mt-14 max-w-3xl">
          <h2 id="cat-choose" className="text-xl font-semibold tracking-tight">
            Which tool do you need?
          </h2>
          {more.map((p, i) => (
            <p key={i} className="mt-3 leading-7 text-muted">
              {p}
            </p>
          ))}
        </section>
      )}

      {categoryGuides.length > 0 && (
        <section aria-labelledby="cat-guides" className="mt-14">
          <h2 id="cat-guides" className="text-xl font-semibold tracking-tight">
            Guides
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categoryGuides.map((g) => (
              <li key={g.slug}>
                <GuideCard guide={g} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav aria-labelledby="cat-other" className="mt-14">
        <h2 id="cat-other" className="text-xl font-semibold tracking-tight">
          Other categories
        </h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {others.map((c) => (
            <li key={c.id}>
              <Link
                to={`/${c.id}`}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-surface pr-4 pl-1.5 text-sm text-muted hover:border-border-strong hover:text-fg"
              >
                <IconTile name={c.icon} category={c.id} size="sm" className="!h-7 !w-7 !rounded-full" />
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
