import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Cpu, EyeOff, Search, ShieldCheck, WifiOff } from 'lucide-react'
import { activeCategories, getTool, sizePages, toolPath, toolsInCategory } from '@/registry'
import type { CategoryId, ToolMeta } from '@/registry/types'
import { guides } from '@/content/guides'
import { GuideCard } from '@/pages/Guides'
import { favoritesStore, recentStore, useLocalStore } from '@/lib/store'
import { Kbd, openCommandPalette } from '@/components/CommandPalette'
import { FileSuggest } from '@/components/FileSuggest'
import { SizeLinks, ToolTileGrid } from '@/components/ToolCard'
import { midSentence } from '@/lib/format'
import { cn } from '@/lib/cn'
import { IconTile } from '@/components/ToolIcon'

export function Home() {
  const recent = useLocalStore(recentStore)
  const favorites = useLocalStore(favoritesStore)
  const recentTools = recent.map(getTool).filter((t) => t !== undefined).slice(0, 6)
  const favoriteTools = favorites.map(getTool).filter((t) => t !== undefined).slice(0, 6)
  const cats = activeCategories()
  const [filter, setFilter] = useState<CategoryId | 'all'>('all')
  const activeTools = cats.flatMap((c) => toolsInCategory(c.id))

  const shown = filter === 'all' ? activeTools : activeTools.filter((t) => t.category === filter)
  const filterCat = cats.find((c) => c.id === filter)

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <section className="flex flex-wrap items-center justify-between gap-3 pt-5 pb-4 sm:pt-7">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">Free online tools for everyday tasks</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <ShieldCheck className="h-4 w-4 shrink-0 text-success" aria-hidden /> Free, no signup. Files are processed on your device and never uploaded.
          </p>
        </div>
        <button
          type="button"
          onClick={openCommandPalette}
          aria-keyshortcuts="Control+K Meta+K /"
          className="inline-flex h-11 w-full shrink-0 items-center gap-2.5 rounded-xl border border-border-strong bg-surface pr-2.5 pl-4 text-[15px] font-medium shadow-soft transition-colors hover:bg-surface-2 sm:w-72"
        >
          <Search className="h-5 w-5 text-muted" aria-hidden />
          <span className="flex-1 text-left">Search tools</span>
          <span className="hidden [@media(hover:hover)]:inline-flex">
            <Kbd>Ctrl K</Kbd>
          </span>
        </button>
      </section>

      <div role="group" aria-label="Filter tools by category" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[{ id: 'all' as const, short: 'All tools' }, ...cats].map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={filter === c.id}
            onClick={() => setFilter(c.id)}
            className={cn(
              'h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
              filter === c.id ? 'border-fg bg-fg text-bg' : 'border-border bg-surface text-muted hover:border-border-strong hover:text-fg',
            )}
          >
            {c.short}
          </button>
        ))}
      </div>

      <ToolTileGrid tools={shown} label={filterCat ? filterCat.name : 'All tools'} />
      <SizeLinks tools={filter === 'all' ? sizePages() : sizePages({ category: filter })} title="Common size limits for forms and uploads" className="mt-6" />
      {filterCat && (
        <p className="mt-4 text-sm">
          <Link to={`/${filterCat.id}`} className="inline-flex items-center gap-1 text-muted hover:text-fg">
            More about {filterCat.name.toLowerCase().includes('tools') ? midSentence(filterCat.name) : filterCat.name} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </p>
      )}

      {(recentTools.length > 0 || favoriteTools.length > 0) && (
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {favoriteTools.length > 0 && <ShortList title="Your favorites" to="/favorites" tools={favoriteTools} />}
          {recentTools.length > 0 && <ShortList title="Recently used" tools={recentTools} />}
        </div>
      )}

      <div className="mx-auto mt-16 max-w-4xl">
        <FileSuggest />
      </div>

      <section aria-labelledby="guides" className="mt-20">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="guides" className="text-xl font-semibold tracking-tight">
            Guides
          </h2>
          <Link to="/guides" className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
            All guides <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {guides.slice(0, 3).map((g) => (
            <li key={g.slug}>
              <GuideCard guide={g} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="privacy" className="mt-20 rounded-2xl border border-border bg-surface p-6 sm:p-10">
        <div className="max-w-2xl">
          <h2 id="privacy" className="text-2xl font-semibold tracking-tight text-balance">
            Your files stay yours.
          </h2>
          <p className="mt-3 leading-7 text-muted">
            Every tool currently on UsePDFTools runs entirely inside your browser. When you compress an image or merge a PDF, the
            work happens on your own device — the file is never uploaded to a server, so there is nothing for us to store, read or
            leak.
          </p>
        </div>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Point icon={<ShieldCheck className="h-5 w-5" />} title="No uploads">
            Tools marked “Processed on your device” never send your files anywhere.
          </Point>
          <Point icon={<EyeOff className="h-5 w-5" />} title="No cookies, no ad trackers">
            No accounts, no advertising, no logging of your files or of what you type.
          </Point>
          <Point icon={<Cpu className="h-5 w-5" />} title="Engines on demand">
            Heavy engines, such as the PDF engine, download from this site only when you open a tool that needs them.
          </Point>
          <Point icon={<WifiOff className="h-5 w-5" />} title="Honest labels">
            Each tool page says exactly how it handles data and whether it works offline.
          </Point>
        </ul>
        <Link to="/privacy" className="mt-8 inline-flex items-center gap-1 text-sm font-medium text-accent-text hover:underline">
          Read the privacy policy <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </section>
    </div>
  )
}

function Point({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li>
      <span className="text-fg" aria-hidden>
        {icon}
      </span>
      <h3 className="mt-2 font-medium">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-muted">{children}</p>
    </li>
  )
}

function ShortList({ title, to, tools }: { title: string; to?: string; tools: ToolMeta[] }) {
  return (
    <section aria-label={title}>
      <div className="flex items-end justify-between">
        <h2 className="text-sm font-medium text-muted">{title}</h2>
        {to && (
          <Link to={to} className="text-sm text-muted hover:text-fg">
            View all
          </Link>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {tools.map((t) => (
          <li key={t.id}>
            <Link
              to={toolPath(t)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface pr-3 pl-1.5 text-sm shadow-soft hover:border-border-strong"
            >
              <IconTile name={t.icon} category={t.category} size="sm" className="!h-6 !w-6 !rounded-md [&_svg]:!h-3.5 [&_svg]:!w-3.5" />
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
