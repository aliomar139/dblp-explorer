import { expect, test } from 'vitest'
import { coauthorSteps } from './coauthorPath'

test('each coauthor links to their own profile and shows papers with the preceding person', () => {
  const nodes = [
    { author_id: 7, name: 'Lee 0001', papers: 80 },
    { author_id: 2, name: 'Smith', papers: 50 },
    { author_id: 5, name: 'Lee 0002', papers: 20 },
  ]
  const links = [
    { source: 7, target: 2, shared_papers: 3, explanation: '3 shared publications' },
    { source: 2, target: 5, shared_papers: 1, explanation: '1 shared publication' },
  ]
  expect(coauthorSteps({ nodes, links })).toEqual([
    { key: 7, label: 'Lee 0001', href: '/authors/7', value: 'Start' },
    { key: 2, label: 'Smith', href: '/authors/2', value: '3 papers' },
    { key: 5, label: 'Lee 0002', href: '/authors/5', value: '1 paper' },
  ])
})
