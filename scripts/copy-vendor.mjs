// Copies runtime assets that pdf.js loads on demand (character maps, standard fonts,
// colour profiles and WebAssembly image decoders) into public/vendor so they are served
// from our own origin. Nothing is fetched from third-party CDNs at runtime.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const pkg = JSON.parse(readFileSync(join(root, 'node_modules/pdfjs-dist/package.json'), 'utf8'))
const dest = join(root, 'public/vendor/pdfjs')
const stamp = join(dest, '.version')

if (existsSync(stamp) && readFileSync(stamp, 'utf8') === pkg.version) {
  process.exit(0)
}
rmSync(dest, { recursive: true, force: true })
mkdirSync(dest, { recursive: true })
for (const dir of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
  const src = join(root, 'node_modules/pdfjs-dist', dir)
  if (existsSync(src)) cpSync(src, join(dest, dir), { recursive: true })
}
writeFileSync(stamp, pkg.version)
console.log(`Copied pdf.js ${pkg.version} assets to public/vendor/pdfjs`)
