import { positiveId } from './filterValues'

type Ids = { author_id: string; venue_id: string; topic_id: string }

export function paperFilterIds(filters: Ids, topics?: readonly { topic_id: number }[]): Ids {
  const topic = positiveId(filters.topic_id)
  // Until the list arrives (or if it fails), keep a valid topic from the link.
  return {
    author_id: positiveId(filters.author_id) ?? '',
    venue_id: positiveId(filters.venue_id) ?? '',
    topic_id: topic && (!topics || topics.some(t => t.topic_id === Number(topic))) ? topic : '',
  }
}
