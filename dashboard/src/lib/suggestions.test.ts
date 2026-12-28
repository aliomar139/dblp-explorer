import { afterEach, expect, test, vi } from 'vitest'
import { api, type Topic } from '../api'
import { suggestions } from './suggestions'

const venue = { venue_id: 7, name: 'VLDB', papers: 2 }
const author = { author_id: 5, name: 'Alice', papers: 1 }
const topics = [
  { topic_id: 8, topic_name: 'Explainable AI & Trustworthy Machine Learning', publication_count: 1 },
  { topic_id: 9, topic_name: 'Cloud Computing & Serverless', publication_count: 3 },
] as Topic[]
const records = { authors: [author], venues: [venue], papers: [{ publication_id: 6, title: 'Data.' }] }
const signal = new AbortController().signal

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

test('venue suggestions request only venues and keep the selected record', async () => {
  const request = vi.fn().mockResolvedValue(Response.json([venue]))
  vi.stubGlobal('fetch', request)
  const hits = await suggestions('VL DB', 'venue', signal)
  expect(request).toHaveBeenCalledWith(expect.stringContaining('/api/venues/search?q=VL%20DB&limit=8'), { signal })
  expect(hits).toMatchObject([{ venue, label: 'VLDB', detail: '2 papers' }])
})

test('comparison suggestions omit the open venue by name and preserve commas', async () => {
  const peer = { venue_id: 9, name: 'VLDB, Workshop', papers: 1 }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([venue, { ...venue, venue_id: 8 }, peer])))
  const hits = await suggestions('VLDB', 'venue', signal, venue.name)
  expect(hits.map(hit => hit.venue)).toEqual([peer])
})

test('the Venues page still requests up to 50 results', async () => {
  const request = vi.fn().mockResolvedValue(Response.json([]))
  vi.stubGlobal('fetch', request)
  await api.venueSearch('VL DB', signal)
  expect(request).toHaveBeenCalledWith(expect.stringContaining('/api/venues/search?q=VL%20DB&limit=50'), { signal })
})

test('researcher suggestions keep the author and global search keeps links', async () => {
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json([author]))
    .mockResolvedValueOnce(Response.json(records))
  vi.stubGlobal('fetch', request)
  vi.spyOn(api, 'topics').mockResolvedValue(topics)
  expect(await suggestions('Ali', 'author', signal)).toMatchObject([{ author, detail: '1 paper' }])
  const hits = await suggestions('Data', 'all', signal)
  expect(hits.map(hit => hit.href)).toEqual(['/authors/5', '/venues/7', '/papers/6'])
})

test('global search shows topics with the typed text in their name', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(records)))
  vi.spyOn(api, 'topics').mockResolvedValue(topics)
  const hits = await suggestions('machine LEARNING', 'all', signal)
  expect(hits.map(hit => hit.group)).toEqual(['Researchers', 'Venues', 'Topics', 'Papers'])
  expect(hits[2]).toMatchObject({ label: topics[0].topic_name, detail: '1 paper', href: '/topics/8' })
})

test('the researcher and venue filters do not load topics', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => Response.json([])))
  const load = vi.spyOn(api, 'topics').mockResolvedValue(topics)
  expect(await suggestions('machine', 'author', signal)).toEqual([])
  expect(await suggestions('machine', 'venue', signal)).toEqual([])
  expect(load).not.toHaveBeenCalled()
})

test('global search keeps the other results if the topics cannot be loaded', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(records)))
  vi.spyOn(api, 'topics').mockRejectedValue(new Error('Request failed'))
  const hits = await suggestions('cloud', 'all', signal)
  expect(hits.map(hit => hit.href)).toEqual(['/authors/5', '/venues/7', '/papers/6'])
})
