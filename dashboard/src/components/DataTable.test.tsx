import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { Pagination } from './DataTable'

test.each([[0, 'true', 'false'], [20, 'false', 'false'], [40, 'false', 'true']])('the pagination buttons can keep the focus on every page (offset %i)', (offset, previous, next) => {
  const html = renderToStaticMarkup(<Pagination label="papers" total={50} offset={offset} limit={20} onChange={() => {}} />)
  expect(html).toContain(`<button type="button" aria-disabled="${previous}">Previous</button>`)
  expect(html).toContain(`<button type="button" aria-disabled="${next}">Next</button>`)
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
