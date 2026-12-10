// Minimal static server that mimics Cloudflare Pages routing for local previews and E2E tests:
// /path → /path.html → /path/index.html → 404.html (status 404). Applies the generated CSP.
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const port = Number(process.env.PORT || 4173)
const csp = existsSync(join(dist, '.csp')) ? readFileSync(join(dist, '.csp'), 'utf8').replace('upgrade-insecure-requests', '').trim() : ''
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.xml': 'application/xml', '.txt': 'text/plain', '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream', '.ttf': 'font/ttf', '.icc': 'application/octet-stream',
}

const isFile = (p) => existsSync(p) && statSync(p).isFile()

createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost')
  const rel = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '')
  if (rel.startsWith('..')) return void res.writeHead(400).end()
  let file = join(dist, rel)
  let status = 200
  if (!isFile(file)) {
    if (isFile(file + '.html')) file += '.html'
    else if (isFile(join(file, 'index.html'))) file = join(file, 'index.html')
    else {
      file = join(dist, '404.html')
      status = 404
    }
  }
  const headers = { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' }
  if (csp) headers['Content-Security-Policy'] = csp
  res.writeHead(status, headers)
  res.end(readFileSync(file))
}).listen(port, () => console.log(`Serving dist on http://localhost:${port}`))
