import { expect, test } from 'vitest'
import { menuValue, positiveId, yearValue } from './filterValues'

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

test('network years match the paper page range, including 2100', () => {
  expect(yearValue('1800')).toBe('1800')
  expect(yearValue('2100')).toBe('2100')
  for (const value of ['1799', '2101', 'abc', '02000', '']) {
    expect(yearValue(value)).toBeUndefined()
  }
})
