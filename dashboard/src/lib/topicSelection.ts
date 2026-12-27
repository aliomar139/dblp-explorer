import { positiveId } from './filterValues'

export const DEFAULT_TOPICS = [1, 2, 4, 15, 17, 3]
export const MAX_TOPICS = 8

export function readTopicIds(value: string, available: number[]): number[] {
  const chosen = new Set<number>()
  for (const part of value.split(',')) {
    const id = Number(positiveId(part))
    if (available.includes(id)) chosen.add(id)
    if (chosen.size === MAX_TOPICS) break
  }
  if (chosen.size) return [...chosen]

  const defaults = DEFAULT_TOPICS.filter(id => available.includes(id))
  return defaults.length ? defaults : available.slice(0, 1)
}
