import { useState } from 'react'
import { api } from '../api'
import { CsvButton } from '../components/Actions'
import { BarList } from '../components/Charts'
import { DataTable } from '../components/DataTable'
import { NetworkGraph } from '../components/NetworkGraph'
import { Empty, Loading, Name, PageHeader, Section } from '../components/Page'
import { SearchBar } from '../components/SearchBar'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useResource } from '../hooks/useResource'
import { useCorpus } from '../lib/corpus'
import { compact, count, full } from '../lib/format'
import { menuValue, positiveId, yearValue } from '../lib/filterValues'
import { navigate } from '../lib/navigate'
import { papersWithCenter } from '../lib/network'
import { useUrlState } from '../lib/urlState'

const DEFAULTS = { author: '', limit: '50', min_weight: '1', start_year: '', end_year: '', highlight: '' }
const LIMITS = ['25', '50', '100', '250', '500']
const MIN_WEIGHTS = ['1', '2', '5', '10', '25', '50']

// A new center starts a fresh page state, read from the address.
export default function Network({ search }: { search: string }) {
  const author = new URLSearchParams(search).get('author') ?? ''
  return <NetworkPage key={author} />
}

function NetworkPage() {
  const [filters, setFilters] = useUrlState(DEFAULTS)
  const corpus = useCorpus()
  const [showTable, setShowTable] = useState(false)
  const typedYears = useDebouncedValue(`${filters.start_year}|${filters.end_year}`, 500)
  const [start, end] = typedYears.split('|').map(y => yearValue(y) ?? '')
  const reversed = Boolean(start && end && Number(start) > Number(end))

  const limit = menuValue(filters.limit, LIMITS, '50')
  const minWeight = menuValue(filters.min_weight, MIN_WEIGHTS, '1')
  const author = positiveId(filters.author)
  const params = new URLSearchParams({ limit, min_weight: minWeight })
  if (author) params.set('author_id', author)
  if (start) params.set('start_year', start)
  if (end) params.set('end_year', end)
  const state = useResource(`graph:${params}`, s => api.graph(params, s))
  const g = state.data
  const center = g?.nodes.find(n => n.id === g.center_id)

  const centerOn = (id: string) => {
    const next = new URLSearchParams(location.search)
    next.set('author', id)
    next.delete('highlight')
    navigate(`/network?${next}`)
  }
  const highlight = filters.highlight.toLowerCase()
  const matchingPeople = g?.nodes.filter(n => n.name.toLowerCase().includes(highlight)) ?? []
  const shared = showTable && g ? papersWithCenter(g) : undefined
  const found = highlight && g ? matchingPeople.length : undefined

  return (
    <>
      <PageHeader title="Network" note="Who writes with whom. Search a researcher to put them in the center." />
      <SearchBar large label="Researcher" onAuthor={a => centerOn(String(a.author_id))} />
      <div className="filters">
        <label className="field"><span>Papers together</span>
          <select value={minWeight} onChange={e => setFilters({ min_weight: e.target.value })}>{MIN_WEIGHTS.map(n => <option key={n} value={n}>{n} or more</option>)}</select>
        </label>
        <label className="field"><span>People shown</span>
          <select value={limit} onChange={e => setFilters({ limit: e.target.value })}>{LIMITS.map(n => <option key={n} value={n}>Up to {n}</option>)}</select>
        </label>
        <label className="field year"><span>From year</span><input type="number" inputMode="numeric" min={1800} max={2100} placeholder={String(corpus?.first_year ?? '')} value={filters.start_year} onChange={e => setFilters({ start_year: e.target.value })} /></label>
        <label className="field year"><span>To year</span><input type="number" inputMode="numeric" min={1800} max={2100} placeholder="Today" value={filters.end_year} onChange={e => setFilters({ end_year: e.target.value })} /></label>
        <label className="field"><span>Find in the network{found !== undefined && `, ${found} found`}</span><input type="search" placeholder="Name" value={filters.highlight} onChange={e => setFilters({ highlight: e.target.value })} /></label>
      </div>

      {reversed ? <Empty><p>The first year is after the last year.</p></Empty> : !g ? <Loading {...state} lines={10} /> : (
        <Section
          title={center ? `Around ${center.name.replace(/ \d{4}$/, '')}` : 'Coauthor network'}
          note={`${g.truncated ? `The ${g.nodes.length - 1} closest of ${full(g.matching_collaborators)} coauthors` : count(g.nodes.length - 1, 'coauthor')}${start || end ? `, papers from ${start || 'the first year'} to ${end || 'today'}` : ''}. Paper counts per person cover all years.`}
          action={<a href={`/authors/${g.center_id}`}>Open profile</a>}
        >
          {g.edges.length ? <NetworkGraph graph={g} highlight={filters.highlight} onCenterNode={centerOn} />
            : <Empty><p>No coauthor matches these filters. Lower the number of papers together, or widen the years.</p></Empty>}
          <details open={showTable} onToggle={e => setShowTable(e.currentTarget.open)}>
            <summary>Everyone in this network as a table</summary>
            {showTable && <>
              <div className="actions">
                <CsvButton name="people in this network" label="Export matching people as CSV" rows={matchingPeople} columns={[
                  { label: 'Name', value: n => n.name },
                  { label: 'Papers', value: n => n.publications },
                  { label: 'Coauthors', value: n => n.collaborators },
                  { label: 'Center', value: n => n.id === g.center_id ? 'Now' : null },
                  { label: 'Papers with the center', value: n => shared?.get(n.id) },
                ]} />
              </div>
              <DataTable rows={matchingPeople} rowKey={n => n.id} caption="People in this network" columns={[
                { key: 'name', label: 'Name', render: n => <a href={`/authors/${n.id}`}><Name>{n.name}</Name></a>, value: n => n.name },
                { key: 'papers', label: 'Papers', render: n => full(n.publications), value: n => n.publications, numeric: true },
                { key: 'coauthors', label: 'Coauthors', wide: true, render: n => full(n.collaborators), value: n => n.collaborators, numeric: true },
                { key: 'center', label: 'Center', render: n => n.id === g.center_id ? 'Now' : <button type="button" className="plain" onClick={() => centerOn(n.id)}>Move here</button> },
              ]} />
            </>}
          </details>
        </Section>
      )}
      <WholeNetwork />
    </>
  )
}

function WholeNetwork() {
  const state = useResource('network:stats', api.networkStats)
  const s = state.data
  if (!s) return <Section title="All researchers together"><Loading {...state} /></Section>
  const pair = s.strongest_pair
  return (
    <Section title="All researchers together" note={`${compact(s.total_collaborations)} pairs of people have written together, ${s.avg_collaborators_per_researcher.toFixed(1)} coauthors per person on average${pair ? `. The closest pair is ${pair.author1} and ${pair.author2}, with ${full(pair.weight)} papers` : ''}.`}>
      <h3>Papers each pair wrote together</h3>
      <BarList items={s.weight_distribution.map(b => ({ label: b.bucket.replace('-', ' to ').replace('11+ papers', '11 papers or more'), value: `${b.percentage ?? 0}%, ${compact(b.count)} pairs`, share: b.percentage ?? 0 }))} />
    </Section>
  )
}
