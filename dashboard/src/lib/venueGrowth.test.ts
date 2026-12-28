import { expect, test } from 'vitest'
import { readGrowthState } from './venueGrowth'

test('defaults missing or unknown growth values', () => {
  expect(readGrowthState({ sort: '', order: '', limit: '', offset: '' })).toEqual({
    sort: 'growth_rate', order: 'desc', limit: 20, offset: 0,
  })
  for (const sort of ['papers', 'growth', 'constructor', '']) {
    for (const order of ['up', 'sideways', '']) {
      expect(readGrowthState({ sort, order, limit: '50', offset: '10' })).toEqual({
        sort: 'growth_rate', order: 'desc', limit: 50, offset: 10,
      })
    }
  }
})

test('keeps allowed sort, order, page size and offset', () => {
  for (const sort of ['growth_rate', 'recent_publications', 'historical_publications', 'name']) {
    for (const order of ['asc', 'desc']) {
      for (const limit of ['10', '20', '50', '100']) {
        expect(readGrowthState({ sort, order, limit, offset: '30' })).toEqual({
          sort, order, limit: Number(limit), offset: 30,
        })
      }
    }
  }
})

test('bad page sizes and offsets fall back without throwing', () => {
  expect(readGrowthState({ sort: 'name', order: 'asc', limit: '25', offset: '40' })).toEqual({
    sort: 'name', order: 'asc', limit: 20, offset: 40,
  })
  for (const offset of ['-1', '1.5', '0x10', 'Infinity', '9007199254740993', 'bad']) {
    expect(readGrowthState({ sort: 'name', order: 'asc', limit: '50', offset })).toEqual({
      sort: 'name', order: 'asc', limit: 50, offset: 0,
    })
  }
})
