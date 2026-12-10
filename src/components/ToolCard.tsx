import { Link } from 'react-router'
import type { ToolMeta } from '@/registry/types'
import { toolPath } from '@/registry'
import { IconTile } from './ToolIcon'
import { FavoriteButton } from './FavoriteButton'

export function ToolCard({ tool }: { tool: ToolMeta }) {
  return (
    <div className="group relative flex gap-3.5 rounded-xl border border-border bg-surface p-4 transition-[border-color,box-shadow] duration-150 hover:border-border-strong hover:shadow-soft has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring">
      <IconTile name={tool.icon} category={tool.category} />
      <div className="min-w-0 flex-1 pr-6">
        <h3 className="text-[15px] font-medium leading-6">
          <Link to={toolPath(tool)} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
            {tool.name}
          </Link>
        </h3>
        <p className="mt-0.5 line-clamp-2 text-sm leading-5 text-muted">{tool.description}</p>
      </div>
      <FavoriteButton toolId={tool.id} toolName={tool.name} className="absolute top-3 right-3 z-10 opacity-60 group-hover:opacity-100 focus-visible:opacity-100" />
    </div>
  )
}

export function ToolGrid({ tools }: { tools: ToolMeta[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((t) => (
        <li key={t.id}>
          <ToolCard tool={t} />
        </li>
      ))}
    </ul>
  )
}
