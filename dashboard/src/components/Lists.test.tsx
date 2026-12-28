import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { MoreItemsButton, RankList } from './Lists'

const items = Array.from({ length: 12 }, (_, i) => ({ key: i, label: `Item ${i + 1}`, value: i + 1 }))

test('a long ranking starts collapsed with a list-specific accessible name', () => {
  const html = renderToStaticMarkup(<RankList items={items} listName="closest coauthors" />)
  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain('aria-label="Show all 12 closest coauthors">Show all 12</button>')
  expect(html.match(/<li>/g)).toHaveLength(10)
})

test('short rankings do not get an expansion control', () => {
  const html = renderToStaticMarkup(<RankList items={items.slice(0, 10)} listName="main venues" />)
  expect(html).not.toContain('aria-expanded')
  expect(html).not.toContain('Show all')
})

test.each([
  { expanded: false, label: 'Show 25', listName: 'newest papers' },
  { expanded: true, label: 'Show fewer', listName: 'newest papers' },
  { expanded: true, label: 'Show fewer', listName: 'related topics' },
])('expansion controls reflect $listName state ($expanded) while keeping visible labels', ({ expanded, label, listName }) => {
  const html = renderToStaticMarkup(<MoreItemsButton expanded={expanded} label={label} listName={listName} onClick={() => {}} />)
  expect(html).toContain(`aria-expanded="${expanded}"`)
  expect(html).toContain(`aria-label="${label} ${listName}">${label}</button>`)
})
