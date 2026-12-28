export function menuValue(value: string, choices: readonly string[], fallback: string): string {
  return choices.includes(value) ? value : fallback
}

export function positiveId(value: string): string | undefined {
  if (!/^\d+$/.test(value)) return undefined
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? String(id) : undefined
}

export function researcherNameFilter(value: string) {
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

export function invalidYear(value: string): boolean {
  return /^-?\d{4,}$/.test(value) && yearValue(value) === undefined
}
