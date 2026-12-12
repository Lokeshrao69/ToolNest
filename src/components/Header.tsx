import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Menu, Search, X } from 'lucide-react'
import { activeCategories } from '@/registry'
import { site } from '@/config/site'
import { cn } from '@/lib/cn'
import { GitHubIcon, Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { Kbd, openCommandPalette } from './CommandPalette'
import { IconTile } from './ToolIcon'
import { SupportButton } from './Support'

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-md px-2.5 py-1.5 text-sm transition-colors', isActive ? 'text-fg' : 'text-muted hover:text-fg')

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [catsOpen, setCatsOpen] = useState(false)
  const location = useLocation()
  const cats = activeCategories()

  useEffect(() => {
    setMenuOpen(false)
    setCatsOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!catsOpen) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setCatsOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [catsOpen])

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur-md supports-[backdrop-filter]:bg-bg/75">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Link to="/" className="mr-2 rounded-md" aria-label="UsePDFTools home">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-0.5 md:flex">
          <NavLink to="/tools" className={navLink}>
            All tools
          </NavLink>
          <div className="relative" onMouseLeave={() => setCatsOpen(false)}>
            <button
              type="button"
              aria-expanded={catsOpen}
              aria-controls="nav-categories"
              onClick={() => setCatsOpen((o) => !o)}
              onMouseEnter={() => setCatsOpen(true)}
              className="rounded-md px-2.5 py-1.5 text-sm text-muted transition-colors hover:text-fg"
            >
              Categories
            </button>
            {catsOpen && (
              <div id="nav-categories" className="absolute top-full left-0 z-50 pt-2">
                <ul className="grid w-[28rem] animate-pop-in grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-2 shadow-pop">
                  {cats.map((c) => (
                    <li key={c.id}>
                      <Link to={`/${c.id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-surface-2">
                        <IconTile name={c.icon} category={c.id} size="sm" />
                        <span className="text-sm font-medium">{c.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <NavLink to="/guides" className={navLink}>
            Guides
          </NavLink>
          <NavLink to="/favorites" className={navLink}>
            Favorites
          </NavLink>
          <NavLink to="/about" className={navLink}>
            About
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={openCommandPalette}
            className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-surface pr-1.5 pl-3 text-sm text-subtle shadow-soft transition-colors hover:border-border-strong hover:text-muted sm:flex"
            aria-label="Search tools"
            aria-keyshortcuts="Control+K Meta+K"
          >
            <Search className="h-4 w-4" aria-hidden />
            <span className="w-28 text-left lg:w-40">Search tools…</span>
            <Kbd>Ctrl K</Kbd>
          </button>
          <button
            type="button"
            onClick={openCommandPalette}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg sm:hidden"
            aria-label="Search tools"
          >
            <Search className="h-[18px] w-[18px]" aria-hidden />
          </button>
          {site.repoUrl && (
            <a
              href={site.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg sm:inline-flex"
              aria-label="Source code on GitHub"
            >
              <GitHubIcon />
            </a>
          )}
          <ThemeToggle />
          <SupportButton className="ml-1" />
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Mobile" className="animate-fade-in border-t border-border bg-bg px-4 pt-2 pb-4 md:hidden">
          <ul className="space-y-0.5">
            {[
              ['/tools', 'All tools'],
              ['/guides', 'Guides'],
              ['/favorites', 'Favorites'],
              ['/about', 'About'],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to!} className="flex min-h-11 items-center rounded-lg px-2 text-[15px] font-medium hover:bg-surface-2">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 mb-1 px-2 text-xs font-medium text-subtle">Categories</p>
          <ul className="grid grid-cols-2 gap-1">
            {cats.map((c) => (
              <li key={c.id}>
                <Link to={`/${c.id}`} className="flex min-h-11 items-center gap-2.5 rounded-lg px-2 hover:bg-surface-2">
                  <IconTile name={c.icon} category={c.id} size="sm" />
                  <span className="text-sm">{c.short}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
