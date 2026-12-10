import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { CommandPalette } from '@/components/CommandPalette'
import { SiteAnalytics } from '@/components/SiteAnalytics'
import { SupportPrompt } from '@/components/Support'
import { applyMeta, getPageMeta } from '@/lib/seo'

export function RootLayout() {
  // Marks the document as interactive (used by tests; harmless otherwise).
  useEffect(() => {
    document.documentElement.dataset.hydrated = ''
  }, [])
  const { pathname } = useLocation()

  useEffect(() => {
    applyMeta(getPageMeta(pathname))
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-ink-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" className="flex-1" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <CommandPalette />
      <SiteAnalytics />
      <SupportPrompt />
    </div>
  )
}
