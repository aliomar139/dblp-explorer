import { expect, test } from 'vitest'
import { invalidYear, menuValue, positiveId, nameFilter, yearValue } from './filterValues'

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

test('one character gives a hint without sending a name', () => {
  for (const value of ['a', ' A ', '\u{20000}']) {
    expect(nameFilter(value)).toEqual({ query: undefined, showHint: true })
  }
})

test('empty names stay quiet and longer names are trimmed before searching', () => {
  expect(nameFilter('  ')).toEqual({ query: undefined, showHint: false })
  expect(nameFilter(' Li ')).toEqual({ query: 'Li', showHint: false })
})

test('year filters accept both ends of the range', () => {
  expect(yearValue('1800')).toBe('1800')
  expect(yearValue('2100')).toBe('2100')
  for (const value of ['1799', '2101', 'abc', '02000', '']) {
    expect(yearValue(value)).toBeUndefined()
  }
})

test('while typing, year fields warn only about complete years that cannot be used', () => {
  for (const value of ['', '1', '2', '17', '20', '170', '201', '1800', '2010', '2020', '2100']) {
    expect(invalidYear(value, true)).toBe(false)
  }
  for (const value of ['1700', '1799', '2101', '99999', '02000']) {
    expect(invalidYear(value, true)).toBe(true)
  }
})

test('after typing, year fields also warn about years with fewer than four digits', () => {
  for (const value of ['', '1800', '2010', '2100']) {
    expect(invalidYear(value)).toBe(false)
  }
  for (const value of ['2', '20', '201', '999', '-5', '20.5', '1700', '2101', '99999']) {
    expect(invalidYear(value)).toBe(true)
  }
})
