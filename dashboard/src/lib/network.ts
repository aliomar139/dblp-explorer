import type { Graph } from '../api'

export function papersWithCenter({ center_id: center, edges }: Pick<Graph, 'center_id' | 'edges'>) {
  const shared = new Map<string, number>()
  for (const { source, target, weight } of edges) {
    if (source === center) shared.set(target, weight)
    if (target === center) shared.set(source, weight)
  }
  return shared
}
