import { expect, test } from 'vitest'
import { RECORD_GROUPS, recordGroup, recordLabel } from './recordTypes'

test.each([
  ['article', 'journal', 'Journal'],
  ['inproceedings', 'conference', 'Conference'],
  ['phdthesis', 'thesis', 'PhD thesis'],
  ['mastersthesis', 'thesis', "Master's thesis"],
  ['incollection', 'book', 'Book chapter'],
  ['book', 'book', 'Book'],
  ['proceedings', 'book', 'Proceedings'],
  ['unknown', 'book', 'Record'],
  [null, 'book', 'Record'],
  [undefined, 'book', 'Record'],
])('record type %s has a label and a group in the legend', (type, group, label) => {
  expect(recordLabel(type)).toBe(label)
  expect(recordGroup(type)).toBe(group)
  expect(RECORD_GROUPS.map(entry => entry.key)).toContain(recordGroup(type))
})

test('only articles in CoRR are labelled as preprints', () => {
  expect(recordLabel('article', 'CoRR')).toBe('Preprint')
  expect(recordLabel('article', 'Nature')).toBe('Journal')
  expect(recordLabel('article', null)).toBe('Journal')
  expect(recordLabel('inproceedings', 'CoRR')).toBe('Conference')
})
