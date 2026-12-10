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

/** Large homepage tile: icon, name and description, the whole card clickable. */
export function ToolTile({ tool }: { tool: ToolMeta }) {
  return (
    <div className="group relative flex h-full flex-col rounded-2xl border border-border bg-surface p-4 transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-soft has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring motion-reduce:hover:translate-y-0 sm:p-6">
      <IconTile name={tool.icon} category={tool.category} size="lg" />
      <h3 className="mt-4 text-base leading-snug font-semibold tracking-tight sm:mt-5 sm:text-lg">
        <Link to={toolPath(tool)} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
          {tool.name}
        </Link>
      </h3>
      <p className="mt-1.5 line-clamp-3 text-[13px] leading-5 text-muted sm:text-sm sm:leading-6">{tool.description}</p>
      <FavoriteButton
        toolId={tool.id}
        toolName={tool.name}
        className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-60"
      />
    </div>
  )
}

export function ToolTileGrid({ tools, label }: { tools: ToolMeta[]; label?: string }) {
  return (
    <ul aria-label={label} className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {tools.map((t) => (
        <li key={t.id}>
          <ToolTile tool={t} />
        </li>
      ))}
    </ul>
  )
}
