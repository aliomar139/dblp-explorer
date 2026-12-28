import { expect, test } from 'vitest'
import { paletteHits } from './CommandPalette'

test('Enter can open all papers before any suggestions arrive', () => {
  const hits = paletteHits('café & 50%', [], [])
  expect(hits[0]).toMatchObject({
    href: '/papers?q=caf%C3%A9%20%26%2050%25',
    title: 'Search all papers for “café & 50%”',
  })
})

test('searching all papers comes after matching pages and records', () => {
  const pages = [{ path: '/network', label: 'Network' }]
  const paper = { href: '/papers/42', title: 'Networks', group: 'Papers' }
  const hits = paletteHits('net', pages, [paper])
  expect(hits.map(hit => hit.href)).toEqual(['/network', '/papers/42', '/papers?q=net'])
  expect(paletteHits('net', [], [paper])[0]).toEqual(paper)
})

test('one character is too short to search papers', () => {
  expect(paletteHits('a', [], [])).toEqual([])
})
