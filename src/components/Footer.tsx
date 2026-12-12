import { Link } from 'react-router'
import { activeCategories } from '@/registry'
import { site } from '@/config/site'
import { LogoMark } from './Logo'
import { hasContact } from '@/lib/routes'

export function Footer() {
  const cats = activeCategories()
  const linkCls = 'text-sm text-muted hover:text-fg transition-colors'
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link to="/" className="inline-flex items-center gap-2 font-semibold">
            <LogoMark className="h-5 w-5" /> UsePDFTools
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-6 text-muted">
            Free tools that run in your browser. No signup, no watermarks, and no uploads for the tools marked “Processed on your device”.
          </p>
        </div>
        <nav aria-label="Categories">
          <h2 className="text-sm font-medium">Categories</h2>
          <ul className="mt-3 space-y-2">
            {cats.map((c) => (
              <li key={c.id}>
                <Link to={`/${c.id}`} className={linkCls}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="UsePDFTools">
          <h2 className="text-sm font-medium">UsePDFTools</h2>
          <ul className="mt-3 space-y-2">
            <li><Link to="/tools" className={linkCls}>All tools</Link></li>
            <li><Link to="/guides" className={linkCls}>Guides</Link></li>
            <li><Link to="/faq" className={linkCls}>FAQ</Link></li>
            <li><Link to="/about" className={linkCls}>About</Link></li>
            {hasContact() && <li><Link to="/contact" className={linkCls}>Contact</Link></li>}
            <li><Link to="/privacy" className={linkCls}>Privacy policy</Link></li>
            <li><Link to="/terms" className={linkCls}>Terms of use</Link></li>
            {site.feedbackUrl && (
              <li><a href={site.feedbackUrl} className={linkCls} target="_blank" rel="noopener noreferrer">Feedback</a></li>
            )}
            {site.bugUrl && (
              <li><a href={site.bugUrl} className={linkCls} target="_blank" rel="noopener noreferrer">Report a bug</a></li>
            )}
            {site.repoUrl && (
              <li><a href={site.repoUrl} className={linkCls} target="_blank" rel="noopener noreferrer">GitHub repository</a></li>
            )}
          </ul>
        </nav>
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-subtle sm:px-6">
          © {new Date().getFullYear()} UsePDFTools. Free to use.
        </p>
      </div>
    </footer>
  )
}
