import { expect, test } from 'vitest'
import { paperFilterNames } from './paperFilterNames'

const filters = { author_id: '2', author: 'Somebody Else', venue_id: '7', venue: 'Somewhere Else' }
const papers = [{
  authors: [{ author_id: 1, name: 'First Author' }, { author_id: 2, name: 'Second Author' }],
  venue_id: 7, venue_name: 'The Journal',
}]

test('the matching researcher and venue take precedence over names in the address', () => {
  expect(paperFilterNames(filters, papers)).toEqual({ author: 'Second Author', venue: 'The Journal' })
})

test('an address with only IDs gets names from the papers', () => {
  expect(paperFilterNames({ ...filters, author: '', venue: '' }, papers))
    .toEqual({ author: 'Second Author', venue: 'The Journal' })
})

test('without results, keep the supplied names or fall back to the IDs', () => {
  expect(paperFilterNames(filters, [])).toEqual({ author: 'Somebody Else', venue: 'Somewhere Else' })
  expect(paperFilterNames({ ...filters, author: '', venue: '' }, [])).toEqual({ author: 'Researcher 2', venue: 'Venue 7' })
})

test('the previous page only supplies names for matching IDs while loading', () => {
  expect(paperFilterNames(filters, undefined, papers)).toEqual({ author: 'Second Author', venue: 'The Journal' })
  expect(paperFilterNames({ ...filters, author_id: '3', author: '', venue_id: '8', venue: '' }, undefined, papers))
    .toEqual({ author: 'Researcher 3', venue: 'Venue 8' })
  expect(paperFilterNames(filters, [], papers)).toEqual({ author: 'Somebody Else', venue: 'Somewhere Else' })
})

test('unselected filters stay empty and unrelated papers never supply names', () => {
  expect(paperFilterNames({ ...filters, author_id: '', venue_id: '' }, papers)).toEqual({ author: '', venue: '' })
  const unrelated = { authors: [{ author_id: 3, name: 'Third Author' }], venue_id: null, venue_name: null }
  expect(paperFilterNames(filters, [unrelated])).toEqual({ author: 'Researcher 2', venue: 'Venue 7' })
  expect(paperFilterNames(filters, [unrelated, ...papers])).toEqual({ author: 'Second Author', venue: 'The Journal' })
})
