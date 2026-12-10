import { Link } from 'react-router'
import { ArrowRight, Cpu, EyeOff, Search, ShieldCheck, WifiOff } from 'lucide-react'
import { activeCategories, getTool, toolPath, toolsInCategory } from '@/registry'
import type { ToolMeta } from '@/registry/types'
import { tools } from '@/registry'
import { guides } from '@/content/guides'
import { GuideCard } from '@/pages/Guides'
import { favoritesStore, recentStore, useLocalStore } from '@/lib/store'
import { Kbd, openCommandPalette } from '@/components/CommandPalette'
import { FileSuggest } from '@/components/FileSuggest'
import { ToolCubeGrid } from '@/components/ToolCard'
import { IconTile } from '@/components/ToolIcon'

export function Home() {
  const recent = useLocalStore(recentStore)
  const favorites = useLocalStore(favoritesStore)
  const recentTools = recent.map(getTool).filter((t) => t !== undefined).slice(0, 6)
  const favoriteTools = favorites.map(getTool).filter((t) => t !== undefined).slice(0, 6)
  const cats = activeCategories()
  const recentlyAdded = newestTools(6)

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="flex flex-col gap-5 pt-8 pb-6 sm:flex-row sm:items-end sm:justify-between sm:pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            Free online tools for everyday tasks
          </h1>
          <p className="mt-2 max-w-2xl leading-7 text-pretty text-muted">
            Compress and convert PDFs and images, format JSON, make QR codes and more. Everything runs in your browser, so your
            files are never uploaded.
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden /> Files processed on your device
            </span>
            <span>Free</span>
            <span>No signup</span>
            <span>No watermarks</span>
          </p>
        </div>
        <button
          type="button"
          onClick={openCommandPalette}
          aria-keyshortcuts="Control+K Meta+K /"
          className="inline-flex h-12 shrink-0 items-center gap-2.5 rounded-xl border border-border-strong bg-surface pr-2.5 pl-4 text-[15px] font-medium shadow-soft transition-colors hover:bg-surface-2 sm:w-72"
        >
          <Search className="h-5 w-5 text-muted" aria-hidden />
          <span className="flex-1 text-left">Search tools</span>
          <span className="hidden [@media(hover:hover)]:inline-flex">
            <Kbd>Ctrl K</Kbd>
          </span>
        </button>
      </section>

      {(recentTools.length > 0 || favoriteTools.length > 0) && (
        <div className="mb-8 grid gap-6 lg:grid-cols-2">
          {favoriteTools.length > 0 && <ShortList title="Your favorites" to="/favorites" tools={favoriteTools} />}
          {recentTools.length > 0 && <ShortList title="Recently used" tools={recentTools} />}
        </div>
      )}

      {recentlyAdded.length > 0 && (
        <section aria-labelledby="new" className="mb-8">
          <h2 id="new" className="mb-3 text-lg font-semibold tracking-tight">
            Recently added
          </h2>
          <ToolCubeGrid tools={recentlyAdded} />
        </section>
      )}

      <nav aria-label="Jump to category" className="mb-2 flex flex-wrap gap-2">
        {cats.map((c) => (
          <a
            key={c.id}
            href={`#cat-${c.id}`}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface pr-3 pl-1.5 text-sm text-muted hover:border-border-strong hover:text-fg"
          >
            <IconTile name={c.icon} category={c.id} size="sm" className="!h-6 !w-6 !rounded-full [&_svg]:!h-3.5 [&_svg]:!w-3.5" />
            {c.short}
          </a>
        ))}
      </nav>

      {cats.map((c) => (
        <section key={c.id} id={`cat-${c.id}`} aria-labelledby={`h-${c.id}`} className="scroll-mt-20 pt-8">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 id={`h-${c.id}`} className="text-lg font-semibold tracking-tight">
              {c.name}
            </h2>
            <Link to={`/${c.id}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
              About these tools <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
          <ToolCubeGrid tools={toolsInCategory(c.id)} />
        </section>
      ))}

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
            Every tool currently on Toolnest runs entirely inside your browser. When you compress an image or merge a PDF, the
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

/**
 * The newest tools, but only once tools were added on different dates: when everything launched
 * together there is nothing “recent” to show.
 */
function newestTools(n: number): ToolMeta[] {
  const dates = new Set(tools.map((t) => t.added))
  if (dates.size < 2) return []
  const newest = [...dates].sort().at(-1)
  return tools.filter((t) => t.added === newest).slice(0, n)
}
