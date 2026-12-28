import { api, type Author, type Topic, type Venue } from '../api'
import { count, paperTitle } from './format'

export type Hit = { key: string; group: string; label: string; detail: string; href: string; author?: Author; venue?: Venue; type?: string | null }

const authorHit = (a: Author): Hit => ({ key: `a${a.author_id}`, group: 'Researchers', label: a.name, detail: count(a.papers, 'paper'), href: `/authors/${a.author_id}`, author: a })
const venueHit = (v: Venue): Hit => ({ key: `v${v.venue_id}`, group: 'Venues', label: v.name, detail: count(v.papers, 'paper'), href: `/venues/${v.venue_id}`, venue: v })
const topicHit = (t: Topic): Hit => ({ key: `t${t.topic_id}`, group: 'Topics', label: t.topic_name, detail: count(t.publication_count, 'paper'), href: `/topics/${t.topic_id}` })

/** Topics with the typed text in their name. None if they cannot be loaded, so the other results still appear. */
export async function matchingTopics(query: string, signal: AbortSignal): Promise<Topic[]> {
  const topics = await api.topics(undefined, signal).catch(() => [])
  return topics.filter(t => t.topic_name.toLowerCase().includes(query.toLowerCase())).slice(0, 6)
}

export async function suggestions(query: string, mode: 'author' | 'venue' | 'all', signal: AbortSignal, excludeVenue?: string): Promise<Hit[]> {
  if (mode === 'author') return (await api.authorSuggestions(query, 8, signal)).map(authorHit)
  if (mode === 'venue') {
    const venues = await api.venueSearch(query, signal, 8)
    return venues.filter(v => v.name !== excludeVenue).map(venueHit)
  }
  const [data, topics] = await Promise.all([api.search(query, signal), matchingTopics(query, signal)])
  return [
    ...data.authors.map(authorHit),
    ...data.venues.map(venueHit),
    ...topics.map(topicHit),
    ...(data.papers ?? []).map(p => ({ key: `p${p.publication_id}`, group: 'Papers', label: paperTitle(p.title), detail: [p.venue_name, p.year].filter(Boolean).join(', '), href: `/papers/${p.publication_id}`, type: p.type ?? '' })),
  ]
}
