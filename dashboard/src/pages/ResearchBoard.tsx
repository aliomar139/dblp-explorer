import { useEffect, useRef, useState } from 'react'
import { CsvButton } from '../components/Actions'
import { TypeMark } from '../components/Lists'
import { Choice, Empty, Name, PageHeader, Section } from '../components/Page'
import { BOARD_EVENT, clearBoard, readBoard, removeBoardItem, restoreBoardItems, type BoardItem, type BoardItemType } from '../lib/researchBoard'

const GROUPS: { type: BoardItemType; label: string }[] = [
  { type: 'paper', label: 'Papers' }, { type: 'researcher', label: 'Researchers' }, { type: 'venue', label: 'Venues' }, { type: 'topic', label: 'Topics' },
]

export default function ResearchBoard() {
  const [items, setItems] = useState<BoardItem[]>(readBoard)
  const [filter, setFilter] = useState<'all' | BoardItemType>('all')
  const [clearedItems, setClearedItems] = useState<BoardItem[] | null>(null)
  const undoButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const refresh = () => setItems(readBoard())
    window.addEventListener(BOARD_EVENT, refresh)
    return () => window.removeEventListener(BOARD_EVENT, refresh)
  }, [])

  useEffect(() => {
    if (clearedItems) undoButtonRef.current?.focus({ preventScroll: true })
  }, [clearedItems])

  const handleClear = () => {
    const removed = clearBoard()
    setClearedItems(removed.length > 0 ? removed : null)
  }

  const handleUndo = () => {
    if (!clearedItems) return
    restoreBoardItems(clearedItems)
    setClearedItems(null)
    document.getElementById('page-content')?.focus({ preventScroll: true })
  }

  const groups = GROUPS.map(g => ({ ...g, items: items.filter(i => i.type === g.type) })).filter(g => g.items.length)
  const shown = filter !== 'all' && groups.some(g => g.type === filter) ? groups.filter(g => g.type === filter) : groups

  return (
    <>
      <PageHeader title="Research board" note="Records you saved. They are kept until you close this browser tab.">
        {items.length > 0 && (
          <CsvButton
            name="research-board"
            rows={items}
            columns={[
              { label: 'kind', value: item => item.type },
              { label: 'title', value: item => item.title },
              { label: 'details', value: item => item.subtitle },
              { label: 'link', value: item => location.origin + item.href },
            ]}
          />
        )}{items.length > 0 && <button type="button" onClick={handleClear}>Clear board</button>}
      </PageHeader>
      {clearedItems && (
        <div className="message board-undo print-hide" role="status">
          <p>Removed {clearedItems.length} {clearedItems.length === 1 ? 'record' : 'records'} from the board.</p>
          <button ref={undoButtonRef} type="button" onClick={handleUndo}>Undo</button>
        </div>
      )}
      {!items.length && (
        <Empty>
          <p>Nothing saved yet. Open a paper, researcher, venue or topic and choose “Save to board”.</p>
          <a className="button" href="/papers">Browse papers</a>
        </Empty>
      )}
      {groups.length > 1 && <div className="view-choice"><Choice label="Show" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, ...groups.map(g => ({ value: g.type, label: g.label }))]} /></div>}
      {shown.map(g => (
        <Section key={g.type} title={g.label}>
          <ul className="board">
            {g.items.map(item => (
              <li key={item.key}>
                {item.type === 'paper' && <TypeMark type={item.recordType} />}
                <div><a className={item.type === 'paper' ? 'record-title' : undefined} href={item.href}><Name>{item.title}</Name></a>{item.subtitle && <p className="note">{item.subtitle}</p>}</div>
                <button type="button" className="plain" aria-label={`Remove ${item.title}`} onClick={() => { removeBoardItem(item.key); document.getElementById('page-content')?.focus({ preventScroll: true }) }}>Remove</button>
              </li>
            ))}
          </ul>
        </Section>
      ))}
    </>
  )
}
