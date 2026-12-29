import { expect, test } from 'vitest'
import { csvFileName } from './Actions'

test.each([
  ['José García Rodríguez 0001 per year', 'josé-garcía-rodríguez-0001-per-year.csv'],
  ['计算机科学 per year', '计算机科学-per-year.csv'],
  ['Иван Петров per year', 'иван-петров-per-year.csv'],
  ['पेपर per year', 'पेपर-per-year.csv'],
  ['papers shown', 'papers-shown.csv'],
  ['researchers shown', 'researchers-shown.csv'],
])('keeps letters and digits in the file name for %s', (name, expected) => {
  expect(csvFileName(name)).toBe(expected)
})

test('plain English names give the same file name as before', () => {
  for (const name of ['papers shown', 'researchers shown', 'people in this network', 'topics Machine Learning']) {
    expect(csvFileName(name)).toBe(`${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.csv`)
  }
})

test('a name without letters or digits gives a usable file name', () => {
  expect(csvFileName('')).toBe('export.csv')
  expect(csvFileName('  ')).toBe('export.csv')
  expect(csvFileName('!!!')).toBe('export.csv')
  expect(csvFileName('— 2024 —')).toBe('2024.csv')
})

test('characters Windows does not allow never appear', () => {
  const name = csvFileName('a<b>c:d"e/f\\g|h?i*j\u0000\u001f.csv')
  expect(name).toBe('a-b-c-d-e-f-g-h-i-j-csv.csv')
  expect(name).not.toMatch(/[<>:"/\\|?*\u0000-\u001f]/)
})
