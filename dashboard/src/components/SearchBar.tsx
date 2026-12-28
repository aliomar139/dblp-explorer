import { useEffect, useId, useRef, useState } from 'react'
import type { Author, Venue } from '../api'
import { suggestions, type Hit } from '../lib/suggestions'
import { navigate } from '../lib/navigate'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { Name } from './Page'
import { TypeMark } from './Lists'

type Props = { label: string; large?: boolean; shortcut?: boolean } & (
  | { onAuthor?: (author: Author) => void; onVenue?: never; excludeVenue?: never }
  | { onAuthor?: never; onVenue: (venue: Venue) => void; excludeVenue?: string }
)

type SearchState = { query: string; hits?: Hit[]; error?: boolean }

export function searchAnnouncement(shown: boolean, text: string, query: string, state: SearchState): string {
  // Announce only the debounced search for the current text, not each keystroke.
  if (!shown || query !== text.trim()) return ''
  if (state.query !== query) return 'Searching'
  if (state.error || !state.hits) return '' // The existing alert announces errors.
  const n = state.hits.length
  return n === 0 ? 'Nothing found. Try fewer words or another spelling.' : `${n} ${n === 1 ? 'result' : 'results'} found.`
}

/** Global search links to records. A filter returns the chosen researcher or venue. */
export function SearchBar({ onAuthor, onVenue, excludeVenue, label, large = false, shortcut = false }: Props) {
  const mode = onAuthor ? 'author' : onVenue ? 'venue' : 'all'
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [activeKey, setActiveKey] = useState<string>()
  const [state, setState] = useState<SearchState>({ query: '' })
  const query = useDebouncedValue(text.trim())
  const input = useRef<HTMLInputElement>(null)
  const id = useId()

  useEffect(() => {
    if (query.length < 2) return
    const controller = new AbortController()
    suggestions(query, mode, controller.signal, excludeVenue)
      .then(hits => { if (!controller.signal.aborted) setState({ query, hits }) })
      .catch(() => { if (!controller.signal.aborted) setState({ query, error: true }) })
    return () => controller.abort()
  }, [query, mode, excludeVenue])

  const ready = state.query === text.trim()
  const hits = ready ? state.hits ?? [] : []
  // Keep the keyboard selection when a repeated query refreshes the same results.
  const active = hits.findIndex(hit => hit.key === activeKey)
  const shown = open && text.trim().length >= 2
  const announcement = searchAnnouncement(shown, text, query, state)

  const choose = (hit: Hit) => {
    setOpen(false)
    if (onAuthor && hit.author) { setText(''); onAuthor(hit.author) }
    if (onVenue && hit.venue) { setText(''); onVenue(hit.venue) }
  }
  const link = (i: number) => document.getElementById(`${id}-${i}`)

  return (
    <div className="search" data-large={large} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}>
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label={label}
        aria-expanded={shown}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        maxLength={120}
        placeholder={label}
        value={text}
        onFocus={() => setOpen(true)}
        onChange={e => { setText(e.target.value); setOpen(true); setActiveKey(undefined) }}
        onKeyDown={e => {
          if (e.key === 'Escape') setOpen(false)
          if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && hits.length) {
            e.preventDefault()
            setOpen(true)
            const next = active < 0 && e.key === 'ArrowUp' ? hits.length - 1 : (active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length
            setActiveKey(hits[next].key)
            link(next)?.scrollIntoView({ block: 'nearest' })
          }
          if (e.key === 'Enter' && shown) {
            e.preventDefault()
            if (active >= 0 || (hits.length && (hits.length === 1 || mode !== 'all'))) link(Math.max(active, 0))?.click()
            else if (mode === 'all') navigate(`/papers?q=${encodeURIComponent(text.trim())}`)
          }
        }}
      />
      {shortcut && <kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>}
      <span className="sr-only" role="status">{announcement}</span>
      {shown && (
        <div className="search-results" id={`${id}-list`} role="listbox" aria-label={label} onMouseDown={e => e.preventDefault()}>
          {!ready && <p className="note">Searching</p>}
          {ready && state.error && <p className="note" role="alert">Search did not work. Check that the backend is running, then type again.</p>}
          {ready && state.hits && !hits.length && <p className="note">Nothing found. Try fewer words or another spelling.</p>}
          {hits.map((hit, i) => {
            const body = <><span>{hit.type !== undefined && <TypeMark type={hit.type} />}<span className={hit.type !== undefined ? 'paper' : undefined}><Name>{hit.label}</Name></span></span><small>{hit.detail}</small></>
            const props = { id: `${id}-${i}`, role: 'option', 'aria-selected': i === active, tabIndex: -1, onClick: () => choose(hit) }
            return (
              <div key={hit.key} role="presentation">
                {hits[i - 1]?.group !== hit.group && <p className="search-group">{hit.group}</p>}
                {mode === 'all' ? <a href={hit.href} {...props}>{body}</a> : <button type="button" {...props}>{body}</button>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
