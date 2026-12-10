import { useSearchParams } from 'react-router'
import { Search } from 'lucide-react'
import { activeCategories, sizePages, toolsInCategory } from '@/registry'
import { useToolSearch } from '@/hooks/useToolSearch'
import { SizeLinks, ToolGrid } from '@/components/ToolCard'
import { inputClass } from '@/components/ui/Field'
import { cn } from '@/lib/cn'

export function AllTools() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const results = useToolSearch(q, 50)

  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">All tools</h1>
      <p className="mt-2 text-muted">Every tool is free, needs no account and runs in your browser.</p>
      <div className="relative mt-6 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-subtle" aria-hidden />
        <input
          type="search"
          aria-label="Filter tools"
          placeholder="Filter tools…"
          value={q}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
          className={cn(inputClass, 'pl-9')}
        />
      </div>

      {q.trim() ? (
        <section aria-live="polite" className="mt-8">
          <h2 className="mb-4 text-sm text-muted">
            {results.length} {results.length === 1 ? 'result' : 'results'} for “{q}”
          </h2>
          {results.length > 0 ? (
            <ToolGrid tools={results.map((r) => r.tool)} />
          ) : (
            <p className="rounded-xl border border-dashed border-border-strong p-8 text-center text-muted">
              No tool matches yet. Try different words, such as “shrink” or “convert”.
            </p>
          )}
        </section>
      ) : (
        activeCategories().map((c) => (
          <section key={c.id} aria-labelledby={`cat-${c.id}`} className="mt-12">
            <h2 id={`cat-${c.id}`} className="mb-4 text-lg font-semibold tracking-tight">
              {c.name}
            </h2>
            <ToolGrid tools={toolsInCategory(c.id)} />
            <SizeLinks tools={sizePages({ category: c.id })} title="Common size limits" className="mt-4" />
          </section>
        ))
      )}
    </div>
  )
}
