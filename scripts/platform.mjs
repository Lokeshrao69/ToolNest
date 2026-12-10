// Detects the hosting platform during a build and fills in defaults that the app reads from
// VITE_* variables. Explicit values (from .env or the host's settings) always win.
//   Vercel sets VERCEL=1 and VERCEL_PROJECT_PRODUCTION_URL; Cloudflare Pages sets CF_PAGES=1.
export function applyPlatformEnv(env = process.env) {
  const host = env.VERCEL === '1' ? 'vercel' : env.CF_PAGES === '1' ? 'cloudflare' : ''
  env.VITE_HOSTING ??= host
  // Vercel Web Analytics only works on Vercel (it is served from /_vercel/insights on the same domain).
  env.VITE_ANALYTICS ??= host === 'vercel' ? 'vercel' : ''
  if (!env.VITE_SITE_URL && host === 'vercel' && env.VERCEL_PROJECT_PRODUCTION_URL) {
    env.VITE_SITE_URL = `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
  }
  return env
}
