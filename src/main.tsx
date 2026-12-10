import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { initTheme } from './lib/theme'
import { resolveRoute } from './lib/routes'
import { preloadTool } from './tools/components'
import './styles/index.css'

initTheme()

const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

async function start() {
  // Load the current tool's code first so hydration matches the prerendered HTML without suspending.
  const route = resolveRoute(window.location.pathname)
  if (route.kind === 'tool') await preloadTool(route.tool.component).catch(() => undefined)
  // Prerendered pages are hydrated; the dev server renders from scratch.
  if (container.hasChildNodes()) hydrateRoot(container, app)
  else createRoot(container).render(app)
}
void start()

// Offline support: caches pages and tool code (never user files). Production only.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}
