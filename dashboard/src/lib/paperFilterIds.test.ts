import { expect, test } from 'vitest'
import { paperFilterIds } from './paperFilterIds'

const empty = { author_id: '', venue_id: '', topic_id: '' }

test('invalid paper filter ids are ignored for every field', () => {
  for (const value of ['', 'abc', '0', '-5', '1.5', '1e3', '9007199254740992']) {
    expect(paperFilterIds({ author_id: value, venue_id: value, topic_id: value })).toEqual(empty)
  }
})

test('a topic link stays active while the list is unavailable and when confirmed', () => {
  const link = { author_id: '001', venue_id: '02', topic_id: '003' }
  const ids = { author_id: '1', venue_id: '2', topic_id: '3' }
  expect(paperFilterIds(link)).toEqual(ids)
  expect(paperFilterIds(link, [{ topic_id: 3 }])).toEqual(ids)
})

test('a loaded list drops only the unknown topic, even when the list is empty', () => {
  const link = { author_id: '4', venue_id: '5', topic_id: '9999' }
  const expected = { ...link, topic_id: '' }
  expect(paperFilterIds(link, [])).toEqual(expected)
  expect(paperFilterIds(link, [{ topic_id: 2 }])).toEqual(expected)
})
