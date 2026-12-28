import { expect, test } from 'vitest'
import { nameIncludes } from './nameMatch'

test('names are found without their accents and in any case', () => {
  expect(nameIncludes('M. Tamer Özsu', 'Ozsu')).toBe(true)
  expect(nameIncludes('M. Tamer Özsu', 'özsu')).toBe(true)
  expect(nameIncludes('Ugur Çetintemel', 'CETIN')).toBe(true)
})

test('typed accents still find the name', () => {
  expect(nameIncludes('M. Tamer Özsu', 'Özsu')).toBe(true)
  expect(nameIncludes('Ugur Cetintemel', 'Çetin')).toBe(true)
})

test('other names are not found', () => {
  expect(nameIncludes('M. Tamer Özsu', 'Ossu')).toBe(false)
})

test('an empty text finds everyone', () => {
  expect(nameIncludes('M. Tamer Özsu', '')).toBe(true)
})
