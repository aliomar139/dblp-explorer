import type { Order, SortKey } from '../api'
import { readPagination } from './pagination'

export const GROWTH_SORTS: readonly SortKey[] = ['growth_rate', 'recent_publications', 'historical_publications', 'name']
export const GROWTH_ORDERS: readonly Order[] = ['asc', 'desc']

export type GrowthFilters = { sort: string; order: string; limit: string; offset: string }
export type GrowthState = { sort: SortKey; order: Order; limit: number; offset: number }

/** Read the Growth table's sort, order and page from the address, falling back on bad values. */
export function readGrowthState(filters: GrowthFilters): GrowthState {
  const sort = GROWTH_SORTS.includes(filters.sort as SortKey) ? filters.sort as SortKey : 'growth_rate'
  const order = GROWTH_ORDERS.includes(filters.order as Order) ? filters.order as Order : 'desc'
  return { sort, order, ...readPagination(filters, 10_000_000) }
}
