import { describe, expect, it } from 'vitest'
import { papersWithCenter } from './network'

describe('papersWithCenter', () => {
  it('reads both directions and ignores papers between other people', () => {
    const shared = papersWithCenter({
      center_id: '4',
      edges: [
        { source: '4', target: '2', weight: 3 },
        { source: '3', target: '4', weight: 2 },
        { source: '2', target: '3', weight: 99 },
        { source: '5', target: '6', weight: 8 },
      ],
    })

    expect(shared).toEqual(new Map([['2', 3], ['3', 2]]))
    expect(shared.get('4')).toBeUndefined()
    expect(shared.get('5')).toBeUndefined()
  })
})
