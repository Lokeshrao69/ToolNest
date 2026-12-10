const env = import.meta.env

function clean(url: string | undefined): string {
  return (url ?? '').trim().replace(/\/+$/, '')
}

const repoUrl = clean(env.VITE_REPO_URL)

export const site = {
  name: 'EverythingTool',
  tagline: 'Every tool you need. One website. Completely free.',
  secondaryTagline: 'Your files stay yours. No signup. No unnecessary uploads. No nonsense.',
  /** Absolute origin used for canonical URLs, sitemap and Open Graph. */
  url: clean(env.VITE_SITE_URL) || 'https://everythingtool.pages.dev',
  /** Optional public repository; links are hidden when empty. */
  repoUrl,
  feedbackUrl: clean(env.VITE_FEEDBACK_URL) || (repoUrl ? `${repoUrl}/issues/new` : ''),
  bugUrl: repoUrl ? `${repoUrl}/issues/new?labels=bug` : clean(env.VITE_FEEDBACK_URL),
} as const

export function absoluteUrl(path: string): string {
  return `${site.url}${path === '/' ? '/' : path}`
}
