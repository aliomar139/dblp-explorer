import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { SearchBar, searchAnnouncement } from './SearchBar'
import type { Hit } from '../lib/suggestions'

test.each([
  ['overview', <SearchBar label="Search everything" />],
  ['researcher', <SearchBar label="Find researcher" onAuthor={() => {}} />],
  ['venue', <SearchBar label="Find venue" onVenue={() => {}} />],
] as const)('the %s combobox has one empty persistent status before searching', (_, component) => {
  const html = renderToStaticMarkup(component)
  expect(html.match(/role="status"/g)).toHaveLength(1)
  expect(html).toContain('<span class="sr-only" role="status"></span>')
  expect(html).not.toContain('role="listbox"')
})

const hit: Hit = { key: 'a1', label: 'Example', group: 'Researchers', detail: '1 paper', href: '/authors/1' }

test('waits for the debounce and never announces stale results', () => {
  expect(searchAnnouncement(true, 'abc', 'ab', { query: 'ab', hits: [hit] })).toBe('')
  expect(searchAnnouncement(true, 'abcd', 'ab', { query: 'ab', hits: [hit] })).toBe('')
  expect(searchAnnouncement(true, 'abcd', 'abcd', { query: 'ab', hits: [hit] })).toBe('Searching')
})

test.each([
  [[], 'Nothing found. Try fewer words or another spelling.'],
  [[hit], '1 result found.'],
  [[hit, { ...hit, key: 'a2' }], '2 results found.'],
] as const)('reports the displayed matches when the active query resolves', (hits, message) => {
  expect(searchAnnouncement(true, ' ab ', 'ab', { query: 'ab', hits: [...hits] })).toBe(message)
})

test('stays silent with a closed dropdown or an error announced by the existing alert', () => {
  expect(searchAnnouncement(false, 'ab', 'ab', { query: 'ab', hits: [hit] })).toBe('')
  expect(searchAnnouncement(true, 'ab', 'ab', { query: 'ab', error: true })).toBe('')
})
