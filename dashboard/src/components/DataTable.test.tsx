import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { nextSortOrder, Pagination } from './DataTable'

test.each([[0, 'true', 'false'], [20, 'false', 'false'], [40, 'false', 'true']])('the pagination buttons can keep the focus on every page (offset %i)', (offset, previous, next) => {
  const html = renderToStaticMarkup(<Pagination label="papers" total={50} offset={offset} limit={20} onChange={() => {}} />)
  expect(html).toContain(`<button type="button" aria-disabled="${previous}">Previous</button>`)
  expect(html).toContain(`<button type="button" aria-disabled="${next}">Next</button>`)
})

test('a new text column starts ascending and toggles on repeat', () => {
  expect(nextSortOrder(undefined, 'name')).toBe('asc')
  expect(nextSortOrder({ key: 'papers', order: 'desc' }, 'name')).toBe('asc')
  expect(nextSortOrder({ key: 'name', order: 'desc' }, 'type')).toBe('asc')
  expect(nextSortOrder({ key: 'name', order: 'asc' }, 'name')).toBe('desc')
  expect(nextSortOrder({ key: 'name', order: 'desc' }, 'name')).toBe('asc')
})

test('a new numeric column starts descending and toggles on repeat', () => {
  expect(nextSortOrder(undefined, 'papers', true)).toBe('desc')
  expect(nextSortOrder({ key: 'name', order: 'asc' }, 'papers', true)).toBe('desc')
  expect(nextSortOrder({ key: 'papers', order: 'desc' }, 'papers', true)).toBe('asc')
  expect(nextSortOrder({ key: 'papers', order: 'asc' }, 'papers', true)).toBe('desc')
})

test('page fields start valid and have separate live regions for their messages', () => {
  const html = renderToStaticMarkup(<>
    <Pagination label="papers" total={9474} offset={0} limit={20} onChange={() => {}} />
    <Pagination label="researchers" total={30} offset={0} limit={20} onChange={() => {}} />
  </>)
  expect(html).not.toContain('aria-invalid="true"')
  expect(html).not.toContain('aria-describedby')
  const ids = Array.from(html.matchAll(/<span id="([^"]+)" role="status"/g), match => match[1])
  expect(new Set(ids).size).toBe(2)
})
