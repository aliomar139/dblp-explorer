import { api, type ResearcherCatalogItem } from '../api'
import { CopyLinkButton, CsvButton, PrintButton } from '../components/Actions'
import { DataTable, Pagination, PastLastPage } from '../components/DataTable'
import { Loading, Name, PageHeader } from '../components/Page'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useResource } from '../hooks/useResource'
import { useVisiblePage } from '../hooks/useVisiblePage'
import { count, full } from '../lib/format'
import { menuValue, positiveId, nameFilter } from '../lib/filterValues'
import { readPagination } from '../lib/pagination'
import { useUrlState } from '../lib/urlState'

const DEFAULTS = { q: '', career_stage: 'All', min_publications: '1', topic_id: '', sort_by: 'papers', order: 'desc', limit: '20', offset: '0' }

// The API calls these career stages, but they are only the years between first and last paper.
const SPANS = { All: 'Any length', 'Early-Career': 'Up to 7 years', 'Mid-Career': '8 to 15 years', Senior: '16 years or more' }
const MIN_PUBLICATIONS = ['1', '5', '10', '25', '50']

export default function Researchers() {
  const [filters, setFilters] = useUrlState(DEFAULTS)
  const change = (next: Partial<typeof DEFAULTS>) => setFilters({ offset: '0', ...next })
  const { query, showHint } = nameFilter(filters.q)
  const q = useDebouncedValue(query)
  const { limit, offset } = readPagination(filters, 10_000_000)
  const minPublications = menuValue(filters.min_publications, MIN_PUBLICATIONS, '1')
  const topics = useResource('topics:all', s => api.topics({ sort: 'topic_name', order: 'asc', limit: 100 }, s))
  const requestedTopic = positiveId(filters.topic_id)
  const topic = topics.data?.find(t => String(t.topic_id) === requestedTopic)
  // Check a shared topic against the menu before fetching the first page.
  const waitingForTopic = requestedTopic && !topics.data
  const search = {
    q,
    career_stage: filters.career_stage in SPANS ? filters.career_stage : 'All',
    min_publications: Number(minPublications),
    topic_id: topic?.topic_id,
  }
  const params = {
    ...search,
    sort_by: filters.sort_by === 'name' ? 'name' as const : 'papers' as const,
    order: filters.order === 'asc' ? 'asc' as const : 'desc' as const,
    limit, offset,
  }
  const state = useResource(waitingForTopic ? 'researchers:waiting' : `researchers:${JSON.stringify(params)}`,
    s => waitingForTopic ? Promise.resolve(undefined) : api.researchersCatalog(params, s))
  const loading = waitingForTopic ? topics : state
  const page = useVisiblePage(JSON.stringify({ ...search, requestedTopic }), state)
  const shown = state.data && offset < state.data.total ? state.data.items : []
  const filtered = filters.q || filters.career_stage !== 'All' || minPublications !== '1' || topic

  return (
    <>
      <PageHeader title="Researchers" note="Everyone with a paper in DBLP. A number after a name tells people with the same name apart.">
        <CopyLinkButton />
        <CsvButton name="researchers shown" label="Export shown rows as CSV" rows={shown} columns={[
          { label: 'Name', value: p => p.name },
          { label: 'Most frequent topic', value: p => p.primary_topic },
          { label: 'Years publishing', value: p => p.career_span },
          { label: 'Papers', value: p => p.papers },
        ]} />
        <PrintButton />
      </PageHeader>
      <div className="search" data-large>
        <input type="search" aria-label="Name" placeholder="Name" value={filters.q} maxLength={120} onChange={e => change({ q: e.target.value })}
          aria-describedby={showHint ? 'researcher-name-hint' : undefined} />
        <p id="researcher-name-hint" className="note" role="status">{showHint && 'Type two or more letters to filter by name.'}</p>
      </div>
      <div className="filters">
        <label className="field"><span>Most frequent topic</span>
          <select value={params.topic_id ?? ''} disabled={!topics.data} onChange={e => change({ topic_id: e.target.value })}>
            <option value="">{topics.error ? 'Topics unavailable' : 'Any topic'}</option>
            {topics.data?.map(t => <option key={t.topic_id} value={t.topic_id}>{t.topic_name}</option>)}
          </select>
        </label>
        <label className="field"><span>Years between first and last paper</span>
          <select value={params.career_stage} onChange={e => change({ career_stage: e.target.value })}>
            {Object.entries(SPANS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="field"><span>Papers</span>
          <select value={minPublications} onChange={e => change({ min_publications: e.target.value })}>
            {MIN_PUBLICATIONS.map(n => <option key={n} value={n}>{n} or more</option>)}
          </select>
        </label>
      </div>
      <div className="results-line">
        <p aria-live="polite">{state.data ? count(state.data.total, 'researcher') : loading.error ? '' : 'Searching'}</p>
        {filtered && <button type="button" className="plain" onClick={() => change({ q: '', career_stage: 'All', min_publications: '1', topic_id: '' })}>Clear filters</button>}
      </div>
      {!page ? <Loading {...loading} lines={10} />
        : page.total > 0 && offset >= page.total ? <PastLastPage onFirstPage={() => change({})} />
        : <div aria-busy={!state.data}>
        <DataTable<ResearcherCatalogItem>
          rows={page.items}
          rowKey={r => r.author_id}
          caption="Researchers"
          sort={{ key: params.sort_by, order: params.order }}
          onSort={key => change({ sort_by: key, order: params.sort_by === key ? (params.order === 'desc' ? 'asc' : 'desc') : key === 'name' ? 'asc' : 'desc' })}
          columns={[
            { key: 'name', label: 'Name', value: r => r.name, render: r => <a href={`/authors/${r.author_id}`}><Name>{r.name}</Name></a> },
            { key: 'topic', label: 'Most frequent topic', wide: true, render: r => r.primary_topic ?? <span className="note">No topic found</span> },
            { key: 'span', label: 'Years publishing', wide: true, numeric: true, render: r => r.career_span ?? <span className="note">Not calculated</span> },
            { key: 'papers', label: 'Papers', numeric: true, value: r => r.papers, render: r => full(r.papers) },
          ]}
        />
        {page.total > 0 && <Pagination label="researchers" total={page.total} offset={offset} limit={limit} onChange={(o, l) => { setFilters({ offset: String(o), limit: String(l) }); window.scrollTo(0, 0) }} />}
      </div>}
    </>
  )
}
