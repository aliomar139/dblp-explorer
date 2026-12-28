import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { Pagination } from './DataTable'

test.each([[0, 'true', 'false'], [20, 'false', 'false'], [40, 'false', 'true']])('the pagination buttons can keep the focus on every page (offset %i)', (offset, previous, next) => {
  const html = renderToStaticMarkup(<Pagination label="papers" total={50} offset={offset} limit={20} onChange={() => {}} />)
  expect(html).toContain(`<button type="button" aria-disabled="${previous}">Previous</button>`)
  expect(html).toContain(`<button type="button" aria-disabled="${next}">Next</button>`)
})
