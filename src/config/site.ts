const env = import.meta.env

function clean(url: string | undefined): string {
  return (url ?? '').trim().replace(/\/+$/, '')
}

const repoUrl = clean(env.VITE_REPO_URL)

export const site = {
  name: 'UsePDFTools',
  tagline: 'Every tool you need. One website. Completely free.',
  secondaryTagline: 'Your files stay yours. No signup. No unnecessary uploads. No nonsense.',
  /** Absolute origin used for canonical URLs, sitemap and Open Graph. */
  url: clean(env.VITE_SITE_URL) || 'https://usepdftools.online',
  /** Optional public repository; links are hidden when empty. */
  repoUrl,
  feedbackUrl: clean(env.VITE_FEEDBACK_URL) || (repoUrl ? `${repoUrl}/issues/new` : ''),
  /** Where the build runs: 'vercel', 'cloudflare' or '' (unknown / local). Set by scripts/platform.mjs. */
  hosting: (env.VITE_HOSTING ?? '') as 'vercel' | 'cloudflare' | '',
  /**
   * 'vercel' turns on Vercel Web Analytics (cookie-free page views). 'cloudflare' means Cloudflare Web Analytics is
   * enabled for the Pages project: the CSP allows its beacon and the privacy page describes it.
   */
  analytics: (env.VITE_ANALYTICS ?? '') as 'vercel' | 'cloudflare' | '',
  /** Opt-in product events (tool success/error, internal search) on Vercel. Requires a Vercel plan that records custom events. */
  analyticsEvents: env.VITE_ANALYTICS_EVENTS === 'true',
  /** “Buy me a coffee” link in the header and after downloads; hidden when empty. */
  supportUrl: env.VITE_SUPPORT_URL === undefined ? 'https://buymeacoffee.com/lowkey1' : clean(env.VITE_SUPPORT_URL),
  /** Public contact address shown on /contact. The contact page exists only if this or a feedback URL is set. */
  contactEmail: (env.VITE_CONTACT_EMAIL ?? '').trim(),
  /** False on preview/branch deployments (see scripts/platform.mjs): every page gets noindex. */
  indexable: env.VITE_INDEXABLE !== 'false',
  /** Search Console / Bing Webmaster verification tokens (the content="" value of their meta tag). */
  googleSiteVerification: (env.VITE_GOOGLE_SITE_VERIFICATION ?? '').trim(),
  bingSiteVerification: (env.VITE_BING_SITE_VERIFICATION ?? '').trim(),
  bugUrl: repoUrl ? `${repoUrl}/issues/new?labels=bug` : clean(env.VITE_FEEDBACK_URL),
} as const

export function absoluteUrl(path: string): string {
  return `${site.url}${path === '/' ? '/' : path}`
}
