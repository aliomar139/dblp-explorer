export type BoardItemType = 'paper' | 'researcher' | 'venue' | 'topic'

export type BoardItem = {
  key: string
  type: BoardItemType
  id: string | number
  title: string
  subtitle?: string
  /** DBLP type of a saved paper, for its color. */
  recordType?: string | null
  href: string
  addedAt: number
}

const STORAGE_KEY = 'dblp-research-board'
const BOARD_EVENT = 'dblp-research-board-change'
let memoryBoard: BoardItem[] = []

function readStoredValue() {
  try {
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStoredValue(value: BoardItem[]) {
  memoryBoard = value
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // The in-memory copy keeps the board usable when storage is blocked.
  }
}

function isStoredItem(item: unknown): item is BoardItem {
  if (!item || typeof item !== 'object') return false
  const value = item as Partial<BoardItem>
  return typeof value.key === 'string'
    && (value.type === 'paper' || value.type === 'researcher' || value.type === 'venue' || value.type === 'topic')
    && (typeof value.id === 'string' || typeof value.id === 'number')
    && typeof value.title === 'string'
    && typeof value.href === 'string'
    && typeof value.addedAt === 'number'
    && Number.isFinite(value.addedAt)
    && (value.subtitle === undefined || typeof value.subtitle === 'string')
    && (value.recordType == null || typeof value.recordType === 'string')
}

export function readBoard(): BoardItem[] {
  try {
    const raw = readStoredValue()
    if (!raw) return memoryBoard
    const value = JSON.parse(raw)
    return Array.isArray(value) && value.every(isStoredItem) ? value : memoryBoard
  } catch {
    return memoryBoard
  }
}

export function isBoardItem(key: string) {
  return readBoard().some(item => item.key === key)
}

export function toggleBoardItem(item: Omit<BoardItem, 'addedAt'>) {
  const board = readBoard()
  const next = board.some(existing => existing.key === item.key)
    ? board.filter(existing => existing.key !== item.key)
    : [...board, { ...item, addedAt: Date.now() }]
  writeStoredValue(next)
  window.dispatchEvent(new Event(BOARD_EVENT))
  return next
}

export function removeBoardItem(key: string) {
  const next = readBoard().filter(item => item.key !== key)
  writeStoredValue(next)
  window.dispatchEvent(new Event(BOARD_EVENT))
  return next
}

export function clearBoard(): BoardItem[] {
  const removed = [...readBoard()]
  memoryBoard = []
  try { sessionStorage.removeItem(STORAGE_KEY) } catch {}
  window.dispatchEvent(new Event(BOARD_EVENT))
  return removed
}

export function restoreBoardItems(items: BoardItem[]): BoardItem[] {
  const current = readBoard()
  if (!items.length) return current
  const currentByKey = new Map(current.map(item => [item.key, item]))
  const seen = new Set<string>()
  const next: BoardItem[] = []
  for (const item of items) {
    if (seen.has(item.key)) continue
    seen.add(item.key)
    next.push(currentByKey.get(item.key) ?? item)
  }
  for (const item of current) {
    if (seen.has(item.key)) continue
    seen.add(item.key)
    next.push(item)
  }
  writeStoredValue(next)
  window.dispatchEvent(new Event(BOARD_EVENT))
  return next
}

export { BOARD_EVENT }
