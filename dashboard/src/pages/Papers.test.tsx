import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { useResource } from '../hooks/useResource'
import Papers from './Papers'

vi.mock('../hooks/useResource', () => ({
  useResource: vi.fn(() => ({ data: { items: [], total: 0, limit: 20, offset: 0 } })),
}))
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks() })

test.each(['x', ' x '])('a one-letter title in the URL still opens Papers (%s)', q => {
  vi.stubGlobal('location', { search: `?${new URLSearchParams({ q })}` })
  const html = renderToStaticMarkup(<Papers />)
  expect(html).toContain('Papers')
  expect(html).toContain(`value="${q}"`)
  const key = vi.mocked(useResource).mock.calls[0][0]
  expect(JSON.parse(key.slice('papers:'.length))).not.toHaveProperty('q')
})

test.each([['x', true], [' x ', true], ['', false], [' ', false], ['xy', false]])('says that a title search needs two letters (%j)', (q, hint) => {
  vi.stubGlobal('location', { search: `?${new URLSearchParams({ q })}` })
  const html = renderToStaticMarkup(<Papers />)
  expect(html.includes('Type two or more letters to search titles.')).toBe(hint)
  expect(html.includes('aria-describedby="paper-title-hint"')).toBe(hint)
})
