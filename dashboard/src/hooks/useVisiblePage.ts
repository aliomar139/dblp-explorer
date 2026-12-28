import { useEffect, useState } from 'react'
import { visiblePage } from '../lib/pagination'

export function useVisiblePage<T extends { items: unknown[] }>(search: string, state: { data?: T | null; error?: string }) {
  const { data } = state
  const [last, setLast] = useState<{ search: string; page: T }>()
  useEffect(() => { if (data) setLast({ search, page: data }) }, [search, data])
  return visiblePage(search, state, last)
}
