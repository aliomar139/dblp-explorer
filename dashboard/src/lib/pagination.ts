export const pageSizes = [10, 20, 50, 100]

export function pageNumber(value: string, pages: number): number | undefined {
  const n = Number(value)
  return Number.isInteger(n) && n >= 1 && n <= pages ? n : undefined
}

export function readPagination(filters: { limit: string; offset: string }, maxOffset = Number.MAX_SAFE_INTEGER) {
  const limit = Number(filters.limit), offset = Number(filters.offset)
  return {
    limit: /^\d+$/.test(filters.limit) && pageSizes.includes(limit) ? limit : 20,
    offset: /^\d+$/.test(filters.offset) && offset <= maxOffset ? offset : 0,
  }
}

/** While another page or order of the same search loads, the page before it stays, and with it the focus on its buttons. */
export function visiblePage<T extends { items: unknown[] }>(search: string, state: { data?: T | null; error?: string }, last?: { search: string; page: T }) {
  if (state.data || state.error) return state.data ?? undefined
  return last?.search === search && last.page.items.length ? last.page : undefined
}
