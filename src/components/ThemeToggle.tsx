import { Monitor, Moon, Sun } from 'lucide-react'
import { themeStore, useLocalStore, type ThemePref } from '@/lib/store'

const next: Record<ThemePref, ThemePref> = { system: 'light', light: 'dark', dark: 'system' }
const label: Record<ThemePref, string> = { system: 'System theme', light: 'Light theme', dark: 'Dark theme' }

export function ThemeToggle() {
  const pref = useLocalStore(themeStore)
  const Icon = pref === 'light' ? Sun : pref === 'dark' ? Moon : Monitor
  return (
    <button
      type="button"
      onClick={() => themeStore.set(next[pref])}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg"
      aria-label={`${label[pref]} (switch to ${label[next[pref]].toLowerCase()})`}
      title={label[pref]}
    >
      <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden />
    </button>
  )
}
