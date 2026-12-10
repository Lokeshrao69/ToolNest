import type { Category } from '@/registry/types'
import { toolsInCategory } from '@/registry'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { ToolGrid } from '@/components/ToolCard'
import { IconTile } from '@/components/ToolIcon'

export function CategoryPage({ category }: { category: Category }) {
  const list = toolsInCategory(category.id)
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: category.name }]} />
      <header className="mt-6 flex items-start gap-4">
        <IconTile name={category.icon} category={category.id} size="lg" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{category.name}</h1>
          <p className="mt-2 max-w-2xl leading-7 text-muted">{category.description}</p>
        </div>
      </header>
      <div className="mt-8">
        <ToolGrid tools={list} />
      </div>
    </div>
  )
}
