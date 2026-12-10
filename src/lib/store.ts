import { useSyncExternalStore } from 'react'

/**
 * Tiny localStorage-backed store. Values are read lazily on the client only, so server
 * rendering and the first hydration pass always see the default value (no mismatch).
 * Storage failures (private mode, quota, disabled storage) degrade to in-memory state.
 */
export interface LocalStore<T> {
  get(): T
  set(value: T | ((prev: T) => T)): void
  subscribe(listener: () => void): () => void
  readonly defaultValue: T
}

export function createLocalStore<T>(key: string, defaultValue: T, validate: (v: unknown) => v is T): LocalStore<T> {
  let cache: T | undefined
  const listeners = new Set<() => void>()

  function read(): T {
    if (cache !== undefined) return cache
    cache = defaultValue
    try {
      const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(key)
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw)
        if (validate(parsed)) cache = parsed
      }
    } catch {
      /* ignore corrupt or unavailable storage */
    }
    return cache
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key !== key && e.key !== null) return
      cache = undefined
      listeners.forEach((l) => l())
    })
  }

  return {
    defaultValue,
    get: read,
    set(value) {
      const next = typeof value === 'function' ? (value as (p: T) => T)(read()) : value
      cache = next
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        /* storage unavailable: keep in memory */
      }
      listeners.forEach((l) => l())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function useLocalStore<T>(store: LocalStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.defaultValue)
}

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')

export const favoritesStore = createLocalStore<string[]>('et:favorites', [], isStringArray)
export const recentStore = createLocalStore<string[]>('et:recent', [], isStringArray)

export type ThemePref = 'light' | 'dark' | 'system'
export const themeStore = createLocalStore<ThemePref>(
  'et:theme',
  'system',
  (v): v is ThemePref => v === 'light' || v === 'dark' || v === 'system',
)

export const RECENT_LIMIT = 8

export function recordRecent(id: string): void {
  recentStore.set((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, RECENT_LIMIT))
}

export function toggleFavorite(id: string): void {
  favoritesStore.set((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
}

/** Removes everything EverythingTool keeps in this browser. */
export function clearLocalData(): void {
  favoritesStore.set([])
  recentStore.set([])
  themeStore.set('system')
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('et:')) localStorage.removeItem(k)
  } catch {
    /* ignore */
  }
}
