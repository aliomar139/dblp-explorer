import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import Venues from './Venues'

const page = vi.hoisted(() => ({
  items: [{ id: 1, name: 'VLDB', historical_publications: 100, recent_publications: 200, growth_rate: 100 }],
  total: 21,
  offset: 0,
  limit: 20,
  recent_start: 2016,
  recent_end: 2025,
}))
vi.mock('../hooks/useResource', () => ({
  useResource: (key: string) => key === 'venues:growth:chart' ? { data: page } : {},
}))
vi.mock('../hooks/useVisiblePage', () => ({ useVisiblePage: () => page }))

afterEach(() => vi.unstubAllGlobals())

test('keeps the growth table and its pagination while the next page loads', () => {
  vi.stubGlobal('location', { search: '?view=growth&offset=20' })
  const html = renderToStaticMarkup(<Venues />)
  expect(html).toContain('aria-busy="true"')
  expect(html).toContain('aria-label="Pages of venues by growth"')
  expect(html).toContain('VLDB')
  expect(html).not.toContain('Export this page as CSV')
})
