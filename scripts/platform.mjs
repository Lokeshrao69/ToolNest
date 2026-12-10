// Detects the hosting platform during a build and fills in defaults that the app reads from
// VITE_* variables. Explicit values (from .env or the host's settings) always win.
//   Vercel sets VERCEL=1 and VERCEL_ENV (production | preview | development).
//   Cloudflare Pages sets CF_PAGES=1 and CF_PAGES_BRANCH.
export function applyPlatformEnv(env = process.env) {
  const host = env.VERCEL === '1' ? 'vercel' : env.CF_PAGES === '1' ? 'cloudflare' : ''
  env.VITE_HOSTING ??= host
  // Vercel Web Analytics only works on Vercel (it is served from /_vercel/insights on the same domain).
  env.VITE_ANALYTICS ??= host === 'vercel' ? 'vercel' : ''

  // Only production deployments may be indexed. Preview / branch deployments get noindex everywhere,
  // so search engines never index a half-finished copy of the site.
  // On Cloudflare this needs PRODUCTION_BRANCH to be set: guessing the branch name wrong would
  // noindex the live site, which is far worse than an indexed preview (and Cloudflare already
  // sends X-Robots-Tag: noindex on *.pages.dev preview URLs itself).
  const isPreview =
    (host === 'vercel' && env.VERCEL_ENV !== 'production') ||
    (host === 'cloudflare' && !!env.PRODUCTION_BRANCH && !!env.CF_PAGES_BRANCH && env.CF_PAGES_BRANCH !== env.PRODUCTION_BRANCH)
  env.VITE_INDEXABLE ??= isPreview ? 'false' : 'true'
  // Note: VITE_SITE_URL is deliberately not derived from the host. The same site may be deployed on
  // more than one host; all copies must point their canonical URLs at the one primary domain.
  return env
}
