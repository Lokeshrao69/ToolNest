import { useMemo } from 'react'
import { buildIndex, search, type SearchResult } from '@/lib/search'
import { tools } from '@/registry/tools'

let index: ReturnType<typeof buildIndex> | undefined
function getIndex() {
  index ??= buildIndex(tools)
  return index
}

export function useToolSearch(query: string, limit = 8): SearchResult[] {
  return useMemo(() => search(getIndex(), query, limit), [query, limit])
}
