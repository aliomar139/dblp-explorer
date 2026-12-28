export function menuValue(value: string, choices: readonly string[], fallback: string): string {
  return choices.includes(value) ? value : fallback
}

export function positiveId(value: string): string | undefined {
  if (!/^\d+$/.test(value)) return undefined
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? String(id) : undefined
}

export function nameFilter(value: string) {
  const name = value.trim()
  // Count Unicode code points, as the API does with Python's len().
  const length = [...name].length
  return { query: length >= 2 ? name : undefined, showHint: length === 1 }
}

export function yearValue(value: string): string | undefined {
  if (!/^\d{4}$/.test(value)) return undefined
  const year = Number(value)
  return year >= 1800 && year <= 2100 ? value : undefined
}

/** While someone is typing, fewer than four digits may still become a year. */
export function invalidYear(value: string, typing = false): boolean {
  const complete = typing ? /^-?\d{4,}$/.test(value) : value.trim() !== '' && Number.isFinite(Number(value))
  return complete && yearValue(value) === undefined
}
