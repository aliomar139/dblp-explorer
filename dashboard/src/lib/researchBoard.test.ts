import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BOARD_EVENT, clearBoard, isBoardItem, readBoard, removeBoardItem, toggleBoardItem } from './researchBoard'

const paper = { key: 'paper:a', type: 'paper' as const, id: 'a', title: 'Example paper', href: '/papers/a' }
const topic = { key: 'topic:b', type: 'topic' as const, id: 'b', title: 'Example topic', href: '/topics/b' }
let stored: string | null
let storage: { getItem: ReturnType<typeof vi.fn>; setItem: ReturnType<typeof vi.fn>; removeItem: ReturnType<typeof vi.fn> }
let events: string[]

beforeEach(() => {
  stored = null
  events = []
  storage = {
    getItem: vi.fn(() => stored),
    setItem: vi.fn((_key: string, value: string) => { stored = value }),
    removeItem: vi.fn(() => { stored = null }),
  }
  vi.stubGlobal('sessionStorage', storage)
  vi.stubGlobal('window', { dispatchEvent: (event: Event) => events.push(event.type) })
  clearBoard()
  events.length = 0
})

afterEach(() => {
  clearBoard()
  vi.unstubAllGlobals()
})

test('saving and toggling a record uses its key', () => {
  expect(isBoardItem(paper.key)).toBe(false)
  expect(toggleBoardItem(paper)).toEqual([{ ...paper, addedAt: expect.any(Number) }])
  expect(isBoardItem(paper.key)).toBe(true)
  expect(JSON.parse(stored!)).toEqual(readBoard())
  expect(toggleBoardItem({ ...paper, title: 'New title' })).toEqual([])
  expect(isBoardItem(paper.key)).toBe(false)
})

test('removing one record and clearing leave the correct board and dispatch change events', () => {
  toggleBoardItem(paper)
  toggleBoardItem(topic)
  expect(removeBoardItem(paper.key).map(item => item.key)).toEqual([topic.key])
  clearBoard()
  expect(readBoard()).toEqual([])
  expect(stored).toBeNull()
  expect(events).toEqual(Array(4).fill(BOARD_EVENT))
})

test('all mutations work even when session storage is blocked', () => {
  for (const method of Object.values(storage)) method.mockImplementation(() => { throw new Error('Blocked') })
  toggleBoardItem(paper)
  toggleBoardItem(topic)
  expect(isBoardItem(topic.key)).toBe(true)
  expect(removeBoardItem(topic.key).map(item => item.key)).toEqual([paper.key])
  clearBoard()
  expect(readBoard()).toEqual([])
  expect(events).toEqual(Array(4).fill(BOARD_EVENT))
})

test.each(['not JSON', '{}', '[null]', '[1]', '[{}]'])('damaged storage falls back to the in-memory board: %s', (raw) => {
  const saved = toggleBoardItem(paper)
  stored = raw
  expect(readBoard()).toEqual(saved)
  expect(isBoardItem(paper.key)).toBe(true)
})

test('valid stored rows load even when the in-memory board is empty', () => {
  const row = { ...paper, addedAt: 123 }
  stored = JSON.stringify([row])
  expect(readBoard()).toEqual([row])
  expect(isBoardItem(paper.key)).toBe(true)
})
