import { api, type SortKey, type Venue } from '../api'
import { CopyLinkButton, CsvButton, PrintButton } from '../components/Actions'
import { GrowthScatter, VenueHeatmap } from '../components/Charts'
import { DataTable, Pagination, PastLastPage, type Column } from '../components/DataTable'
import { Choice, Loading, PageHeader, Section } from '../components/Page'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useResource } from '../hooks/useResource'
import { useVisiblePage } from '../hooks/useVisiblePage'
import { nameFilter } from '../lib/filterValues'
import { full, percent } from '../lib/format'
import { navigate } from '../lib/navigate'
import { useLastCompleteYear } from '../lib/corpus'
import { readGrowthState } from '../lib/venueGrowth'
import { useUrlState } from '../lib/urlState'

type View = 'largest' | 'growth' | 'years'
const VIEWS: { value: View; label: string }[] = [{ value: 'largest', label: 'Largest' }, { value: 'growth', label: 'Growth' }, { value: 'years', label: 'Year by year' }]
const DEFAULTS = { q: '', view: 'largest', sort: '', order: '', limit: '', offset: '' }
const NO_GROWTH = { sort: '', order: '', limit: '', offset: '' }

export default function Venues() {
  const [state, setState] = useUrlState(DEFAULTS)
  const { q, view } = state
  const { query, showHint } = nameFilter(q)
  const search = useDebouncedValue(query)
  return (
    <>
      <PageHeader title="Venues" note="Conferences, journals and preprint servers, under the short names DBLP uses">
        <CopyLinkButton />
      </PageHeader>
      <div className="search" data-large>
        <input type="search" aria-label="Venue name" placeholder="Venue name, such as ICML or IEEE Trans." value={q} maxLength={120} onChange={e => setState({ q: e.target.value })}
          aria-describedby={showHint ? 'venue-name-hint' : undefined} />
        <p id="venue-name-hint" className="note" role="status">{showHint && 'Type two or more letters to filter by name.'}</p>
      </div>
      {query && search ? <Found query={search} /> : <>
        <div className="view-choice"><Choice label="View" value={(VIEWS.some(v => v.value === view) ? view : 'largest') as View} options={VIEWS} onChange={next => setState({ view: next, ...NO_GROWTH })} /></div>
        {view === 'growth' ? <Growth filters={state} onChange={setState} /> : view === 'years' ? <YearByYear /> : <Largest />}
      </>}
    </>
  )
}

const venueColumns = [
  { key: 'name', label: 'Venue', render: v => <a href={`/venues/${v.venue_id}`}>{v.name}</a>, value: v => v.name },
  { key: 'papers', label: 'Papers', render: v => full(v.papers), value: v => v.papers, numeric: true },
] satisfies Column<Venue>[]

function Found({ query }: { query: string }) {
  const state = useResource(`venues:search:${query}`, s => api.venueSearch(query, s))
  if (!state.data) return <Loading {...state} lines={8} />
  return (
    <Section title={state.data.length === 50 ? 'The 50 largest matches' : 'Matches'}
      action={<CsvButton name="matching venues" label="Export matching venues as CSV" rows={state.data} columns={venueColumns} />}>
      <DataTable rows={state.data} rowKey={v => v.venue_id} caption="Matching venues" columns={venueColumns} />
    </Section>
  )
}

function Largest() {
  const state = useResource('venues:top:50', s => api.venuesTop(50, 'papers', 'desc', s))
  if (!state.data) return <Loading {...state} lines={10} />
  return (
    <Section title="The 50 largest venues" note="Papers in DBLP, all years" action={<div className="actions"><CsvButton name="largest venues" rows={state.data} columns={venueColumns} /><PrintButton /></div>}>
      <DataTable rows={state.data} rowKey={v => v.venue_id} caption="Largest venues" columns={venueColumns} />
    </Section>
  )
}

// With fewer earlier papers than this, a percentage says more about the small start than about growth.
const MINIMUM_EARLIER = 100

function Growth({ filters, onChange }: { filters: typeof DEFAULTS; onChange: (change: Partial<typeof DEFAULTS>) => void }) {
  const growth = readGrowthState(filters)
  const sort = { key: growth.sort, order: growth.order }
  const { offset, limit } = growth
  const largest = useResource('venues:growth:chart', s => api.venueGrowth({ sort: 'recent_publications', order: 'desc', limit: 100, minimum_historical: MINIMUM_EARLIER }, s))
  const state = useResource(`venues:growth:${sort.key}:${sort.order}:${offset}:${limit}`, s => api.venueGrowth({ sort: sort.key, order: sort.order, offset, limit, minimum_historical: MINIMUM_EARLIER }, s))
  const page = useVisiblePage('venues:growth', state)
  const d = largest.data
  if (!d) return <Loading {...largest} lines={10} />
  const recent = `${d.recent_start} to ${d.recent_end}`, earlier = `before ${d.recent_start}`
  return (
    <>
      <Section title="The last ten years against all years before" note="The 100 venues with the most recent papers. Above the dashed line, a venue published more in the last ten years than in its whole history before.">
        <GrowthScatter data={d.items} recent={recent} earlier={earlier} onSelect={id => navigate(`/venues/${id}`)} />
      </Section>
      <Section title="All venues by growth" note={`Only venues with at least ${MINIMUM_EARLIER} papers ${earlier}, so a tiny start does not look like huge growth`}
        action={state.data && <CsvButton name="venues by growth" label="Export this page as CSV" rows={state.data.items} columns={[
          { label: 'Venue', value: r => r.name },
          { label: `Papers ${earlier}`, value: r => r.historical_publications },
          { label: recent, value: r => r.recent_publications },
          { label: 'Change (%)', value: r => r.growth_rate },
        ]} />}>
        {!page ? <Loading {...state} lines={10} />
          : page.total > 0 && offset >= page.total ? <PastLastPage onFirstPage={() => onChange({ offset: '0' })} />
          : <div aria-busy={!state.data}>
          <DataTable rows={page.items} rowKey={r => r.id} caption="Venues by growth" sort={sort}
            onSort={key => onChange({ sort: key as SortKey, order: sort.key === key && sort.order === 'desc' ? 'asc' : 'desc', offset: '0' })}
            columns={[
              { key: 'name', label: 'Venue', render: r => <a href={`/venues/${r.id}`}>{r.name}</a>, value: r => r.name },
              { key: 'historical_publications', label: `Papers ${earlier}`, wide: true, render: r => full(r.historical_publications), value: r => r.historical_publications, numeric: true },
              { key: 'recent_publications', label: recent, render: r => full(r.recent_publications), value: r => r.recent_publications, numeric: true },
              { key: 'growth_rate', label: 'Change', render: r => percent(r.growth_rate), value: r => r.growth_rate, numeric: true },
            ]} />
          <Pagination label="venues by growth" total={page.total} offset={offset} limit={limit} onChange={(o, l) => onChange({ offset: String(o), limit: String(l) })} />
        </div>}
      </Section>
    </>
  )
}

function YearByYear() {
  const end = useLastCompleteYear()
  const state = useResource(`venues:heatmap:${end}`, s => api.venueHeatmap({ start_year: end - 20, end_year: end }, s))
  const top = useResource('venues:top:50', s => api.venuesTop(50, 'papers', 'desc', s))
  if (!state.data) return <Loading {...state} lines={10} />
  return (
    <Section title="The 12 largest venues, year by year" note={`Papers, ${end - 20} to ${end}`}>
      <VenueHeatmap data={state.data} href={name => { const venue = top.data?.find(v => v.name === name); return venue && `/venues/${venue.venue_id}` }} />
    </Section>
  )
}
