import { expect, test } from 'vitest'
import { readTopicIds } from './topicSelection'

test('chart choices keep their order and ignore unknown, malformed and repeated IDs', () => {
  expect(readTopicIds('4,99,1.5,-1,2e0,04,,3,4', [1, 2, 3, 4])).toEqual([4, 3])
})

test('only the first eight distinct known topics count', () => {
  expect(readTopicIds('99,9,9,8,7,6,5,4,3,2,1', [1, 2, 3, 4, 5, 6, 7, 8, 9])).toEqual([9, 8, 7, 6, 5, 4, 3, 2])
})

test('empty or invalid choices use available defaults or the first topic', () => {
  expect(readTopicIds('', [1, 2, 3, 4, 15, 17])).toEqual([1, 2, 4, 15, 17, 3])
  expect(readTopicIds('0,99', [3, 4, 5])).toEqual([4, 3])
  expect(readTopicIds('bad', [8, 9])).toEqual([8])
  expect(readTopicIds('8', [])).toEqual([])
})
