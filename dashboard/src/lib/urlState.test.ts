import { expect, test } from 'vitest'
import { filterQuery } from './urlState'

const defaults = { compare: '' }

test('opening a venue preserves the original query until a comparison is chosen', () => {
  const query = '?tag=a%20b&tag=c&flag'
  expect(filterQuery(defaults, defaults, query)).toBe(query)
  const link = query + '&compare=Data%20%26%20AI'
  expect(filterQuery(defaults, { compare: 'Data & AI' }, link)).toBe(link)
})

test('a comparison is one venue name and leaves other repeated parameters intact', () => {
  const name = 'Theory & Practice, A+B'
  const query = filterQuery(defaults, { compare: name }, '?tag=a&tag=b&compare=VLDB&compare=SOSP')
  const params = new URLSearchParams(query)
  expect(params.getAll('compare')).toEqual([name])
  expect(params.getAll('tag')).toEqual(['a', 'b'])
  expect(filterQuery(defaults, defaults, query)).toBe('?tag=a&tag=b')
})

test('page filters still omit empty and default values', () => {
  const filters = { q: '', sort: 'name', offset: '0' }
  expect(filterQuery(filters, filters)).toBe('')
  expect(filterQuery(filters, { ...filters, q: 'A & B', offset: '20' })).toBe('?q=A+%26+B&offset=20')
})
