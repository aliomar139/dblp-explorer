import { expect, test } from 'vitest'
import { invalidYear, menuValue, positiveId, researcherNameFilter, yearValue } from './filterValues'

test('menu values use their default when an address contains an unsupported choice', () => {
  expect(menuValue('100', ['25', '50', '100'], '50')).toBe('100')
  expect(menuValue('99999', ['25', '50', '100'], '50')).toBe('50')
  expect(menuValue('7', ['1', '5', '10'], '1')).toBe('1')
})

test('author ids must be positive safe integers', () => {
  expect(positiveId('123')).toBe('123')
  for (const value of ['', 'abc', '0', '-1', '1.5', '9007199254740992']) {
    expect(positiveId(value)).toBeUndefined()
  }
})

test('one character gives a hint without sending a researcher name', () => {
  for (const value of ['a', ' A ', '\u{20000}']) {
    expect(researcherNameFilter(value)).toEqual({ query: undefined, showHint: true })
  }
})

test('empty names stay quiet and longer names are trimmed before searching', () => {
  expect(researcherNameFilter('  ')).toEqual({ query: undefined, showHint: false })
  expect(researcherNameFilter(' Li ')).toEqual({ query: 'Li', showHint: false })
})

test('year filters accept both ends of the range', () => {
  expect(yearValue('1800')).toBe('1800')
  expect(yearValue('2100')).toBe('2100')
  for (const value of ['1799', '2101', 'abc', '02000', '']) {
    expect(yearValue(value)).toBeUndefined()
  }
})

test('year fields warn only about complete years that cannot be used', () => {
  for (const value of ['', '1', '17', '170', '1800', '2020', '2100']) {
    expect(invalidYear(value)).toBe(false)
  }
  for (const value of ['1700', '1799', '2101', '99999', '02000']) {
    expect(invalidYear(value)).toBe(true)
  }
})
