import { useState } from 'react'
import { api, type PublicationAuthor } from '../api'
import { BoardButton, PrintButton } from '../components/Actions'
import { RecordList, TypeMark } from '../components/Lists'
import { Loading, MissingRecord, Name, Section, usePageTitle } from '../components/Page'
import { useResource } from '../hooks/useResource'
import { paperTitle } from '../lib/format'
import { recordLabel } from '../lib/recordTypes'

export default function PaperDetail({ id }: { id: string }) {
  const state = useResource(`paper:${id}`, s => api.publication(id, s))
  const paper = state.data
  usePageTitle(state.status === 404 ? undefined : paper ? paperTitle(paper.title) : state.error ? 'Could not load paper' : 'Loading paper')
  if (state.status === 404) return <MissingRecord kind="Paper" />
  if (!paper) return <Loading {...state} />

  const source = [paper.venue_name, paper.year].filter(Boolean).join(', ')
  const key = paper.dblp_url?.replace('https://dblp.org/rec/', '')
  return (
    <>
      <header className="page-header paper-header">
        <p className="paper-kind"><TypeMark type={paper.type} />{recordLabel(paper.type, paper.venue_name)}{paper.venue_name && <>, <a href={`/venues/${paper.venue_id}`}>{paper.venue_name}</a></>}{paper.year && `, ${paper.year}`}</p>
        <h1>{paperTitle(paper.title)}</h1>
        <PaperAuthors key={paper.publication_id} authors={paper.authors} />
        <div className="actions">
          <BoardButton item={{ key: `paper:${paper.publication_id}`, type: 'paper', id: paper.publication_id, title: paperTitle(paper.title), subtitle: source, recordType: paper.type, href: `/papers/${paper.publication_id}` }} />
          {paper.dblp_url && <a className="button" href={paper.dblp_url} target="_blank" rel="noopener noreferrer">Open in DBLP</a>}
          {paper.dblp_url && <a className="button" href={`${paper.dblp_url}.html?view=bibtex`} target="_blank" rel="noopener noreferrer">BibTeX</a>}
          <a className="button" href={`https://scholar.google.com/scholar?q=${encodeURIComponent(paper.title)}`} target="_blank" rel="noopener noreferrer">Find in Google Scholar</a>
          <PrintButton />
        </div>
      </header>
      <dl className="details">
        <div><dt>Topics</dt><dd>{paper.topics?.length ? paper.topics.map((t, i) => <span key={t.topic_id}>{i > 0 && ', '}<a href={`/topics/${t.topic_id}`}>{t.topic_name}</a></span>) : 'No words in the title match a topic'}</dd></div>
        {key && <div><dt>DBLP key</dt><dd><code>{key}</code></dd></div>}
      </dl>
      {paper.related_papers?.length > 0 && (
        <Section title="Related papers" note={paper.topics?.length ? 'Papers that share the most topics with this one' : `Other papers from ${paper.venue_name}`}>
          <RecordList papers={paper.related_papers} />
        </Section>
      )}
    </>
  )
}

const SHOWN_AUTHORS = 20

function PaperAuthors({ authors }: { authors: PublicationAuthor[] }) {
  const [all, setAll] = useState(false)
  const visible = all ? authors : authors.slice(0, SHOWN_AUTHORS)
  return (
    <div>
      <p className="paper-authors">
        {visible.length ? visible.map((a, i) => <span key={a.author_id}>{i > 0 && ', '}<a href={`/authors/${a.author_id}`}><Name>{a.name}</Name></a></span>) : 'DBLP lists no authors for this record.'}
      </p>
      {authors.length > SHOWN_AUTHORS && <button type="button" className="plain more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${authors.length}`}</button>}
    </div>
  )
}
