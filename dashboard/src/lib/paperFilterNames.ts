import type { PublicationItem } from '../api'

type Filters = { author_id: string; author: string; venue_id: string; venue: string }
type Paper = Pick<PublicationItem, 'authors' | 'venue_id' | 'venue_name'>

export function paperFilterNames(filters: Filters, papers?: Paper[], previous: Paper[] = []) {
  const authorId = Number(filters.author_id)
  const venueId = Number(filters.venue_id)
  let author = ''
  let venue = ''
  for (const paper of papers ?? previous) {
    if (authorId && !author) author = paper.authors.find(a => a.author_id === authorId)?.name ?? ''
    if (paper.venue_id === venueId && paper.venue_name) venue = paper.venue_name
    if ((!authorId || author) && (!venueId || venue)) break
  }

  const fallback = papers?.length ? undefined : filters
  return {
    author: filters.author_id ? author || fallback?.author || `Researcher ${filters.author_id}` : '',
    venue: filters.venue_id ? venue || fallback?.venue || `Venue ${filters.venue_id}` : '',
  }
}
