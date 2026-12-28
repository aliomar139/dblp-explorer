import type { BridgeResponse } from '../api'
import { count } from './format'

export function coauthorSteps({ nodes, links }: Pick<BridgeResponse, 'nodes' | 'links'>) {
  return nodes.map((person, i) => ({
    key: person.author_id,
    label: person.name,
    href: `/authors/${person.author_id}`,
    value: i === 0 ? 'Start' : count(links[i - 1].shared_papers, 'paper'),
  }))
}
