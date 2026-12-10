import { Star } from 'lucide-react'
import { favoritesStore, toggleFavorite, useLocalStore } from '@/lib/store'
import { cn } from '@/lib/cn'

export function FavoriteButton({ toolId, toolName, className, withLabel = false }: { toolId: string; toolName: string; className?: string; withLabel?: boolean }) {
  const favorites = useLocalStore(favoritesStore)
  const active = favorites.includes(toolId)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        toggleFavorite(toolId)
      }}
      aria-pressed={active}
      aria-label={withLabel ? undefined : active ? `Remove ${toolName} from favorites` : `Add ${toolName} to favorites`}
      title={active ? 'Remove from favorites' : 'Add to favorites'}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg text-sm transition-colors',
        withLabel ? 'h-9 border border-border-strong bg-surface px-3 shadow-soft hover:bg-surface-2' : 'h-8 w-8 justify-center hover:bg-surface-2',
        active ? 'text-accent' : 'text-subtle hover:text-fg',
        className,
      )}
    >
      <Star className="h-4 w-4" fill={active ? 'currentColor' : 'none'} strokeWidth={1.75} aria-hidden />
      {withLabel && <span className="text-fg">{active ? 'Saved' : 'Save'}</span>}
    </button>
  )
}
