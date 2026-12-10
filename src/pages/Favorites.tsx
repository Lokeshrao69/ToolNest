import { Star } from 'lucide-react'
import { getTool } from '@/registry'
import { clearLocalData, favoritesStore, recentStore, useLocalStore } from '@/lib/store'
import { ToolGrid } from '@/components/ToolCard'
import { Button, ButtonLink } from '@/components/ui/Button'

export function Favorites() {
  const favorites = useLocalStore(favoritesStore)
  const recent = useLocalStore(recentStore)
  const favTools = favorites.map(getTool).filter((t) => t !== undefined)
  const recentTools = recent.map(getTool).filter((t) => t !== undefined)

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your toolbox</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Favorites and recently used tools are stored only in this browser (localStorage). There is no account and nothing is synced.
      </p>

      <section aria-labelledby="fav" className="mt-10">
        <h2 id="fav" className="mb-4 text-lg font-semibold tracking-tight">
          Favorites
        </h2>
        {favTools.length > 0 ? (
          <ToolGrid tools={favTools} />
        ) : (
          <div className="rounded-xl border border-dashed border-border-strong p-8 text-center">
            <Star className="mx-auto h-5 w-5 text-subtle" aria-hidden />
            <p className="mt-2 text-muted">Star a tool to keep it here.</p>
            <ButtonLink to="/tools" className="mt-4" size="sm">
              Browse tools
            </ButtonLink>
          </div>
        )}
      </section>

      {recentTools.length > 0 && (
        <section aria-labelledby="recent" className="mt-12">
          <h2 id="recent" className="mb-4 text-lg font-semibold tracking-tight">
            Recently used
          </h2>
          <ToolGrid tools={recentTools} />
        </section>
      )}

      {(favTools.length > 0 || recentTools.length > 0) && (
        <div className="mt-12 border-t border-border pt-6">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (window.confirm('Remove your favorites, recent tools and theme preference from this browser?')) clearLocalData()
            }}
          >
            Clear favorites, history and preferences
          </Button>
        </div>
      )}
    </div>
  )
}
