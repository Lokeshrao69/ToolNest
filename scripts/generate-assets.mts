// Generates Open Graph share images (public/og/*.png) and app icons (public/icons/*.png)
// by rendering small HTML templates in headless Chromium. Run after changing tool names:
//   node scripts/generate-assets.mts
// (Node 22.18+ strips TypeScript types natively; the registry files only use type-only imports.)
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { tools } from '../src/registry/tools.ts'
import { categories } from '../src/registry/categories.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const font = readFileSync(`${root}node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2`).toString('base64')
mkdirSync(`${root}public/og`, { recursive: true })
mkdirSync(`${root}public/icons`, { recursive: true })

const HUES: Record<string, number> = { pdf: 25, image: 300, video: 255, audio: 330, file: 75, text: 200, developer: 150, calculators: 110, generators: 45, security: 175 }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

const mark = (size: number, ink = '#24201c') => `
<svg width="${size}" height="${size}" viewBox="0 0 24 24"><rect x="2" y="2" width="9" height="9" rx="2.5" fill="#e4572e"/><rect x="13" y="2" width="9" height="9" rx="2.5" fill="${ink}"/><rect x="2" y="13" width="9" height="9" rx="2.5" fill="${ink}"/><rect x="13" y="13" width="9" height="9" rx="4.5" fill="${ink}"/></svg>`

const base = `<style>@font-face{font-family:G;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}
*{margin:0;box-sizing:border-box}body{font-family:G,sans-serif;-webkit-font-smoothing:antialiased}</style>`

function og(title: string, subtitle: string, label: string, hue: number) {
  return `${base}<div style="width:1200px;height:630px;background:#fdfcfb;padding:72px 80px;display:flex;flex-direction:column;justify-content:space-between;color:#24201c">
  <div style="display:flex;align-items:center;gap:16px;font-size:30px;font-weight:600">${mark(44)}<span>UsePDF<span style="color:#7a736c">Tools</span></span></div>
  <div>
    <div style="display:inline-block;padding:8px 18px;border-radius:999px;background:oklch(0.95 0.035 ${hue});color:oklch(0.47 0.14 ${hue});font-size:24px;font-weight:600;margin-bottom:26px">${esc(label)}</div>
    <div style="font-size:84px;font-weight:650;letter-spacing:-0.03em;line-height:1.02">${esc(title)}</div>
    <div style="margin-top:22px;font-size:32px;line-height:1.35;color:#6b645d;max-width:960px">${esc(subtitle)}</div>
  </div>
  <div style="display:flex;gap:28px;font-size:24px;color:#6b645d"><span style="color:#2f8a5b">● Processed on your device</span><span>Free</span><span>No signup</span><span>No watermarks</span></div>
</div>`
}

function icon(size: number, padding: number, radius: number) {
  return `${base}<div style="width:${size}px;height:${size}px;background:#fdfcfb;border-radius:${radius}px;display:flex;align-items:center;justify-content:center">${mark(size - padding * 2)}</div>`
}

const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })

async function shot(html: string, width: number, height: number, path: string, transparent = false) {
  await page.setViewportSize({ width, height })
  await page.setContent(`<body style="background:${transparent ? 'transparent' : '#fdfcfb'}">${html}</body>`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `${root}${path}`, omitBackground: transparent })
}

await shot(og('Free online tools for everyday tasks.', 'PDFs, images, text, JSON, QR codes and files. Your files are processed in your browser, never uploaded.', 'Free · No signup', 36), 1200, 630, 'public/og/default.png')
for (const t of tools) {
  const cat = categories.find((c) => c.id === t.category)!
  await shot(og(t.name, t.description, cat.name, HUES[t.category] ?? 36), 1200, 630, `public/og/${t.id}.png`)
}
await shot(icon(192, 30, 0), 192, 192, 'public/icons/icon-192.png')
await shot(icon(512, 80, 0), 512, 512, 'public/icons/icon-512.png')
await shot(icon(512, 120, 0), 512, 512, 'public/icons/icon-maskable-512.png')
await shot(icon(180, 28, 0), 180, 180, 'public/icons/apple-touch-icon.png')
await browser.close()
console.log(`Generated ${tools.length + 1} share images and 4 icons.`)
