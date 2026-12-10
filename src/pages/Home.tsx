import { Link } from 'react-router'
import { ArrowRight, Cpu, EyeOff, ShieldCheck, WifiOff } from 'lucide-react'
import { activeCategories, getTool, popularTools, toolPath, toolsInCategory } from '@/registry'
import { favoritesStore, recentStore, useLocalStore } from '@/lib/store'
import { SearchCombobox } from '@/components/SearchCombobox'
import { FileSuggest } from '@/components/FileSuggest'
import { ToolGrid } from '@/components/ToolCard'
import { IconTile } from '@/components/ToolIcon'

export function Home() {
  const recent = useLocalStore(recentStore)
  const favorites = useLocalStore(favoritesStore)
  const recentTools = recent.map(getTool).filter((t) => t !== undefined).slice(0, 6)
  const favoriteTools = favorites.map(getTool).filter((t) => t !== undefined).slice(0, 6)
  const cats = activeCategories()

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <section className="mx-auto max-w-3xl pt-16 pb-12 text-center sm:pt-24">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          Every tool you need. <br className="hidden sm:block" />
          <span className="text-muted">One place.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-pretty text-muted">
          Free online tools for PDFs, images, files, text and more. No signup required.
        </p>
        <div className="mx-auto mt-8 max-w-2xl text-left">
          <SearchCombobox inline size="lg" placeholder="Search for a tool… compress PDF, resize image" />
        </div>
        <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted">
          <li className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden /> Files processed on your device
          </li>
          <li>No signup</li>
          <li>No watermarks</li>
          <li>No limits</li>
        </ul>
      </section>

      <div className="mx-auto max-w-4xl">
        <FileSuggest />
      </div>

      {(recentTools.length > 0 || favoriteTools.length > 0) && (
        <div className="mt-16 grid gap-10 lg:grid-cols-2">
          {favoriteTools.length > 0 && (
            <ShortList title="Your favorites" to="/favorites" tools={favoriteTools} />
          )}
          {recentTools.length > 0 && <ShortList title="Recently used" tools={recentTools} />}
        </div>
      )}

      <section aria-labelledby="popular" className="mt-16">
        <div className="flex items-end justify-between gap-4">
          <h2 id="popular" className="text-xl font-semibold tracking-tight">
            Popular tools
          </h2>
          <Link to="/tools" className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
            All tools <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
        <div className="mt-4">
          <ToolGrid tools={popularTools()} />
        </div>
      </section>

      <section aria-labelledby="categories" className="mt-16">
        <h2 id="categories" className="text-xl font-semibold tracking-tight">
          Browse by category
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map((c) => {
            const list = toolsInCategory(c.id)
            return (
              <li key={c.id} className="rounded-xl border border-border bg-surface p-4">
                <Link to={`/${c.id}`} className="group flex items-center gap-3">
                  <IconTile name={c.icon} category={c.id} />
                  <span className="flex-1">
                    <span className="block font-medium group-hover:underline">{c.name}</span>
                    <span className="block text-sm text-muted">
                      {list.length} {list.length === 1 ? 'tool' : 'tools'}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-subtle transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {list.slice(0, 4).map((t) => (
                    <li key={t.id}>
                      <Link
                        to={toolPath(t)}
                        className="inline-flex h-7 items-center rounded-md bg-surface-2 px-2 text-xs text-muted hover:text-fg"
                      >
                        {t.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="privacy" className="mt-20 rounded-2xl border border-border bg-surface p-6 sm:p-10">
        <div className="max-w-2xl">
          <h2 id="privacy" className="text-2xl font-semibold tracking-tight text-balance">
            Your files stay yours.
          </h2>
          <p className="mt-3 leading-7 text-muted">
            Every tool currently on EverythingTool runs entirely inside your browser. When you compress an image or merge a PDF, the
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

function ShortList({ title, to, tools }: { title: string; to?: string; tools: ReturnType<typeof popularTools> }) {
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
