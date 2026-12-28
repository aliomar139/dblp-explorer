import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { api, type Author, type PublicationItem, type Topic } from '../api'
import { CopyLinkButton, CsvButton, PrintButton } from '../components/Actions'
import { Pagination, PastLastPage } from '../components/DataTable'
import { RecordList } from '../components/Lists'
import { Empty, Loading, PageHeader } from '../components/Page'
import { SearchBar } from '../components/SearchBar'
import { YearField } from '../components/YearField'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useResource } from '../hooks/useResource'
import { useVisiblePage } from '../hooks/useVisiblePage'
import { useCorpus } from '../lib/corpus'
import { nameFilter, yearValue } from '../lib/filterValues'
import { compact, count } from '../lib/format'
import { paperFilterIds } from '../lib/paperFilterIds'
import { paperFilterNames } from '../lib/paperFilterNames'
import { readPagination } from '../lib/pagination'
import { RECORD_GROUPS } from '../lib/recordTypes'
import { useUrlState } from '../lib/urlState'

const DEFAULTS = { q: '', author: '', author_id: '', venue: '', venue_id: '', record_group: '', topic_id: '', start_year: '', end_year: '', sort_by: 'year', sort_order: 'desc', limit: '20', offset: '0', era: 'all' }
const SORTS = { 'year-desc': 'Newest first', 'year-asc': 'Oldest first', 'title-asc': 'Title, A to Z', 'title-desc': 'Title, Z to A' }

// Links saved before the year fields existed name an era instead.
const ERAS: Record<string, [string, string]> = { '2026': ['2026', '2026'], '2020-2026': ['2020', '2026'], '2020+': ['2020', '2026'], advance: ['2027', ''], '2010-2020': ['2010', '2019'], '2000-2010': ['2000', '2009'], 'pre-2000': ['', '1999'] }

// Only return focus after a change made in this field, not when opening a saved view.
function PaperFilter({ label, selected, children, onRemove }: {
  label: string; selected: string; children: (onChoose: () => void) => ReactNode; onRemove: () => void
}) {
  const field = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef(false)
  const onChoose = () => { restoreFocus.current = true }

  useLayoutEffect(() => {
    if (!restoreFocus.current) return
    restoreFocus.current = false
    field.current?.querySelector<HTMLElement>(selected ? 'button.chosen' : 'input[role="combobox"]')?.focus()
  }, [selected])

  return (
    <div className="field" ref={field}>
      <span>{label}</span>
      {selected
        ? <button type="button" className="chosen" onClick={() => { onChoose(); onRemove() }}><b>{selected}</b><span>Remove</span></button>
        : children(onChoose)}
    </div>
  )
}

export default function Papers() {
  const [address, setFilters] = useUrlState(DEFAULTS)
  const corpus = useCorpus()
  const [topics, setTopics] = useState<Topic[]>()
  const filters = { ...address, ...paperFilterIds(address, topics) }
  const change = (next: Partial<typeof DEFAULTS>) => setFilters({ offset: '0', ...next })

  useEffect(() => { api.topics().then(setTopics).catch(() => {}) }, [])
  useEffect(() => {
    const era = ERAS[filters.era]
    if (era) setFilters({ era: 'all', start_year: era[0], end_year: era[1] })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.era])

  const typed = useDebouncedValue(`${filters.q.trim()}|${filters.start_year}|${filters.end_year}`)
  const [startYear, endYear] = typed.split('|').slice(-2)
  const q = typed.split('|').slice(0, -2).join('|')
  const { showHint } = nameFilter(filters.q)
  const { limit, offset } = readPagination(filters)
  const order = filters.sort_order === 'asc' ? 'asc' : 'desc'
  const sort = `${filters.sort_by === 'title' ? 'title' : 'year'}-${order}`
  const search = {
    q: nameFilter(q).query,
    author_id: Number(filters.author_id) || undefined,
    venue_id: Number(filters.venue_id) || undefined,
    record_group: RECORD_GROUPS.find(group => group.key === filters.record_group)?.key,
    topic_id: Number(filters.topic_id) || undefined,
    start_year: yearValue(startYear) ? Number(startYear) : undefined,
    end_year: yearValue(endYear) ? Number(endYear) : undefined,
  }
  const params = { ...search, sort_by: filters.sort_by === 'title' ? 'title' : 'year', sort_order: order as 'asc' | 'desc', limit, offset }
  const reversed = Boolean(params.start_year && params.end_year && params.start_year > params.end_year)
  const state = useResource(`papers:${JSON.stringify(params)}`, async s =>
    reversed ? null : api.publicationsSearch(params, s)
  )
  const page = useVisiblePage(JSON.stringify(search), state)
  // Keep the names visible while the next page of papers loads.
  const [lastPage, setLastPage] = useState<PublicationItem[]>([])
  useEffect(() => { if (state.data) setLastPage(state.data.items) }, [state.data])
  const names = paperFilterNames(filters, state.data?.items, state.error ? [] : lastPage)
  const shown = state.data && offset < state.data.total ? state.data.items : []
  const filtered = filters.q || filters.author_id || filters.venue_id || params.record_group || filters.topic_id || filters.start_year || filters.end_year

  return (
    <>
      <PageHeader title="Papers" note={`Search ${corpus ? `${compact(corpus.total_publications)} ` : ''}titles, or narrow them by researcher, venue, type, topic and year`}>
        <CopyLinkButton />
        <CsvButton name="papers shown" label="Export shown rows as CSV" rows={shown} columns={[
          { label: 'Title', value: p => p.title },
          { label: 'Authors', value: p => p.authors.map(a => a.name).join('; ') },
          { label: 'Year', value: p => p.year },
          { label: 'Venue', value: p => p.venue_name },
          { label: 'Type', value: p => p.type },
          { label: 'DBLP link', value: p => p.dblp_url },
        ]} />
        <PrintButton />
      </PageHeader>
      <div className="search" data-large>
        <input type="search" spellCheck={false} aria-label="Words from the title" placeholder="Words from the title" value={filters.q} maxLength={120} onChange={e => change({ q: e.target.value })}
          aria-describedby={showHint ? 'paper-title-hint' : undefined} />
        <p id="paper-title-hint" className="note" role="status">{showHint && 'Type two or more letters to search titles.'}</p>
      </div>
      <div className="filters">
        <PaperFilter label="Researcher" selected={names.author} onRemove={() => change({ author: '', author_id: '' })}>
          {onChoose => <SearchBar label="Any researcher" onAuthor={(a: Author) => { onChoose(); change({ author: a.name, author_id: String(a.author_id) }) }} />}
        </PaperFilter>
        <PaperFilter label="Venue" selected={names.venue} onRemove={() => change({ venue: '', venue_id: '' })}>
          {onChoose => <SearchBar label="Any venue" onVenue={v => { onChoose(); change({ venue: v.name, venue_id: String(v.venue_id) }) }} />}
        </PaperFilter>
        <label className="field record-type"><span>Type</span>
          <select value={params.record_group ?? ''} onChange={e => change({ record_group: e.target.value })}>
            <option value="">Any type</option>
            {RECORD_GROUPS.map(group => <option key={group.key} value={group.key}>{group.label}</option>)}
          </select>
        </label>
        <label className="field"><span>Topic</span>
          <select value={filters.topic_id} onChange={e => change({ topic_id: e.target.value })}>
            <option value="">Any topic</option>
            {!topics && filters.topic_id && <option value={filters.topic_id}>Topic {filters.topic_id}</option>}
            {topics?.map(t => <option key={t.topic_id} value={t.topic_id}>{t.topic_name}</option>)}
          </select>
        </label>
        <YearField label="From year" placeholder={String(corpus?.first_year ?? '')} value={filters.start_year} onChange={start_year => change({ start_year })} />
        <YearField label="To year" placeholder="Today" value={filters.end_year} onChange={end_year => change({ end_year })} />
        <label className="field"><span>Order</span>
          <select value={sort} onChange={e => { const [by, dir] = e.target.value.split('-'); change({ sort_by: by, sort_order: dir }) }}>
            {Object.entries(SORTS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      <div className="results-line">
        <p aria-live="polite">{state.data ? count(state.data.total, 'paper') : reversed || state.error ? '' : 'Searching'}</p>
        {filtered && <button type="button" className="plain" onClick={() => change({ q: '', author: '', author_id: '', venue: '', venue_id: '', record_group: '', topic_id: '', start_year: '', end_year: '' })}>Clear filters</button>}
      </div>
      {reversed ? <Empty><p>The first year is after the last year.</p></Empty>
        : !page ? <Loading {...state} lines={10} />
        : page.total > 0 && offset >= page.total ? <PastLastPage onFirstPage={() => change({})} />
        : !page.items.length ? <Empty><p>No paper matches all of these filters. Titles must contain every word. Use double quotes, as in "query optimization", for words that belong together.</p></Empty>
        : <div aria-busy={!state.data}>
          <RecordList papers={page.items} highlight={params.author_id} />
          <Pagination label="papers" total={page.total} offset={offset} limit={limit} onChange={(o, l) => { setFilters({ offset: String(o), limit: String(l) }); window.scrollTo(0, 0) }} />
        </div>}
    </>
  )
}
