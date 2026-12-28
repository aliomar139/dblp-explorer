import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent, MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { api, type AssistantResponse, type AssistantStatus } from '../api'
import { askAssistant } from '../lib/assistant'
import { readLastAnswer, writeLastAnswer } from '../lib/lastAnswer'
import { Loading, Name, PageHeader, Section } from '../components/Page'

const STATUS: Record<AssistantStatus, string> = {
  answered: 'Answer', ambiguous: 'Which one do you mean?', not_found: 'Not in this DBLP data',
  insufficient_evidence: 'DBLP does not have enough to answer this', outside_scope: 'The assistant cannot answer this', unavailable: 'Not available'
}
// The second click of a double-click on "Ask" lands on "Stop". This is the usual longest time between the two.
const DOUBLE_CLICK_MS = 500
const KINDS = { author: 'Researcher', venue: 'Venue', paper: 'Paper', topic: 'Topic' }
// These work with and without a language model, and with the sample data.
const EXAMPLES = [
  'How many papers did Michael Stonebraker publish?',
  'Who are the coauthors of Michael Stonebraker?',
  'Show the publication trend for VLDB',
]

function renderAnswerLine(line: string) {
  return line.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={index}>{part.slice(2, -2)}</strong>
      : part
  )
}

export default function Assistant() {
  const [initial] = useState(readLastAnswer)
  const [query, setQuery] = useState(initial?.question ?? '')
  const [result, setResult] = useState<AssistantResponse | null>(initial?.result ?? null)
  const active = useRef<AbortController | null>(null)
  const askedAt = useRef(0)
  const field = useRef<HTMLTextAreaElement>(null)
  const [phase, setPhase] = useState<'idle' | 'asking' | 'stopped'>('idle')
  const loading = phase === 'asking'
  const [statusMessage, setStatusMessage] = useState('')
  const [error, setError] = useState('')
  const [exportError, setExportError] = useState('')
  const [downloadingFormat, setDownloadingFormat] = useState<'xlsx' | 'csv' | null>(null)
  const sourceByRef = useMemo(() => new Map((result?.sources ?? []).map(source => [`${source.kind}:${source.id}`, source])), [result])

  // When every statement cites the same records, the list of records already says it.
  const separateClaims = new Set(result?.claims.map(c => c.source_refs.join())).size > 1

  async function downloadCatalog(format: 'xlsx' | 'csv') {
    const q = result?.export_query || query
    if (!q || downloadingFormat) return
    setDownloadingFormat(format)
    setExportError('')
    try {
      await api.exportAssistantCatalog(q, format)
    } catch {
      setExportError('The file could not be made. Try again.')
    } finally {
      setDownloadingFormat(null)
    }
  }

  function startAgain() {
    writeLastAnswer(null)
    setQuery('')
    setResult(null)
    setPhase('idle')
    setError('')
    setExportError('')
    field.current?.focus()
  }

  function stop() {
    if (!active.current) return
    active.current.abort()
    active.current = null
    setPhase('stopped')
  }

  // Also cancel when navigation hides the page while the next one loads.
  useLayoutEffect(() => stop, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (active.current) stop()
    else ask(query.trim())
  }

  function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    // The field stays usable while a question runs, but Enter must not stop that question or send it again.
    if (!active.current && !event.repeat) event.currentTarget.form?.requestSubmit()
  }

  function ignoreDoubleClick(event: MouseEvent<HTMLButtonElement>) {
    // A double tap can count as two single clicks, so the time matters too.
    const soon = performance.now() - askedAt.current < DOUBLE_CLICK_MS
    if (active.current && (event.detail > 1 || soon)) event.preventDefault()
  }

  function askExample(question: string) {
    // The field is read-only before it gets the focus, so a phone does not open its keyboard.
    flushSync(() => {
      setQuery(question)
      ask(question)
    })
    field.current?.focus()
  }

  async function ask(question: string) {
    if (!question || active.current) return
    const controller = new AbortController()
    active.current = controller
    askedAt.current = performance.now()
    setPhase('asking')
    setStatusMessage('Reading your question')
    setExportError('')
    setError('')
    setResult(null)
    try {
      await askAssistant(question, controller.signal, setResult, setStatusMessage)
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : 'The assistant request failed. Please try again.')
      }
    } finally {
      if (active.current === controller) {
        active.current = null
        setPhase('idle')
      }
    }
  }

  return (
    <>
      <PageHeader title="Assistant" note="Ask in your own words about papers, people, venues and trends. Answers come only from DBLP records." />
      <form className="ask" onSubmit={submit}>
        <label htmlFor="question" className="sr-only">Your question</label>
        <textarea ref={field} id="question" value={query} onChange={event => setQuery(event.target.value)} placeholder="Your question" maxLength={1000} minLength={3} required rows={3} readOnly={loading} onKeyDown={sendOnEnter} />
        <div>
          <span className="note">{query.length > 800 ? `${query.length} of 1000 characters` : 'Enter sends, Shift and Enter starts a new line'}</span>
          <div className="actions">
            {!loading && (result || error || phase === 'stopped') && <button type="button" className="plain" onClick={startAgain}>Start again</button>}
            <button type="submit" className="primary" disabled={!loading && query.trim().length < 3} onClick={ignoreDoubleClick}>{loading ? 'Stop' : 'Ask'}</button>
          </div>
        </div>
      </form>

      {phase === 'stopped' && <p className="assistant-stopped" role="status">Question stopped.</p>}
      {!result && !loading && !error && (
        <Section title="Questions to start with">
          <ul className="examples">{EXAMPLES.map(q => <li key={q}><button type="button" className="plain" onClick={() => askExample(q)}>{q}</button></li>)}</ul>
        </Section>
      )}
      {loading && !result && <div className="assistant-wait"><p role="status">{statusMessage || 'Reading the records'}</p><Loading lines={4} /></div>}
      {error && <Loading error={error} />}

      {result && (
        <section className="answer" aria-live="polite">
          <h2>{STATUS[result.status]}</h2>
          <div className="prose">{result.answer.split('\n').map((line, index) => <p key={index}>{line ? renderAnswerLine(line) : '\u00a0'}</p>)}</div>

          {result.is_all_papers && (
            <div className="answer-export">
              <p className="note">The full list with titles, years, venues and the abstracts that were found</p>
              <div className="actions">
                <button type="button" onClick={() => downloadCatalog('xlsx')} disabled={downloadingFormat !== null}>{downloadingFormat === 'xlsx' ? 'Preparing' : 'Export Excel'}</button>
                <button type="button" onClick={() => downloadCatalog('csv')} disabled={downloadingFormat !== null}>{downloadingFormat === 'csv' ? 'Preparing' : 'Export CSV'}</button>
              </div>
              {exportError && <p role="alert">{exportError}</p>}
            </div>
          )}

          {separateClaims && (
            <Section title="Where each statement comes from">
              <ul className="claims">{result.claims.map(claim => (
                <li key={claim.claim_id}>
                  <p>{claim.text}</p>
                  <p className="note">
                    {claim.source_refs.map(ref => sourceByRef.get(ref)).filter(s => s !== undefined).map(source => <a key={source.id} href={source.href}>{source.title}</a>)}
                    {claim.calculation_refs.filter(index => result.calculations[index]).map(index => <span key={index}>Calculation {index + 1}</span>)}
                  </p>
                </li>
              ))}</ul>
            </Section>
          )}

          {result.sources.length > 0 && (
            <Section title="Records used">
              <ul className="sources">{result.sources.map(source => (
                <li key={`${source.kind}:${source.id}`}>
                  <a className={source.kind === 'paper' ? 'record-title' : undefined} href={source.href}><Name>{source.title}</Name></a>
                  <p className="note">{KINDS[source.kind]}{source.detail && `. ${source.detail}`}</p>
                </li>
              ))}</ul>
            </Section>
          )}

          {result.calculations.length > 0 && (
            <details>
              <summary>How the numbers were calculated</summary>
              {result.calculations.map((calculation, index) => (
                <div className="calculation" key={index}>
                  <h3>{index + 1}. {calculation.description}</h3>
                  <dl className="details">
                    <div><dt>Filters</dt><dd><pre>{JSON.stringify(calculation.filters, null, 2)}</pre></dd></div>
                    <div><dt>Result</dt><dd><pre>{JSON.stringify(calculation.result, null, 2)}</pre></dd></div>
                    <div><dt>Database version</dt><dd><code>{calculation.database_version}</code></dd></div>
                  </dl>
                </div>
              ))}
            </details>
          )}
          <p className="note answer-foot">DBLP has titles, authors, venues and years, not the text of papers. A matching title does not show what a paper found. Request <code>{result.request_id}</code></p>
        </section>
      )}
    </>
  )
}
