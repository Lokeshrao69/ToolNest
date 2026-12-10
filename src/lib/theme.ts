import { themeStore, type ThemePref } from './store'

export function applyTheme(pref: ThemePref): void {
  const dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1c1a18' : '#fdfcfb')
}

export function initTheme(): void {
  applyTheme(themeStore.get())
  themeStore.subscribe(() => applyTheme(themeStore.get()))
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (themeStore.get() === 'system') applyTheme('system')
  })
}
