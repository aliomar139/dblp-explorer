import { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { pageNumber, pageSizes } from '../lib/pagination'
import { Empty } from './Page'

export type Column<T> = {
  key: string
  label: string
  render: (row: T, index: number) => ReactNode
  /** Makes the column sortable. */
  value?: (row: T) => string | number | null
  numeric?: boolean
  /** Hidden on phones, where the table would otherwise scroll sideways. */
  wide?: boolean
  /** Extra class on the heading and cells of this column. */
  className?: string
}
type Sort = { key: string; order: 'asc' | 'desc' }

export function nextSortOrder(current: Sort | undefined, key: string, numeric = false): Sort['order'] {
  if (current?.key === key) return current.order === 'asc' ? 'desc' : 'asc'
  return numeric ? 'desc' : 'asc'
}

export function PastLastPage({ onFirstPage }: { onFirstPage: () => void }) {
  return (
    <Empty>
      <p>This page is past the end of the results.</p>
      <button type="button" onClick={onFirstPage}>Go to the first page</button>
    </Empty>
  )
}

export function Pagination({ label, total, offset, limit, onChange }: { label: string; total: number; offset: number; limit: number; onChange: (offset: number, limit: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / limit))
  const page = Math.floor(offset / limit) + 1
  const pageField = useRef<HTMLInputElement>(null)
  const hintId = useId()
  const [invalid, setInvalid] = useState(false)
  useLayoutEffect(() => {
    if (pageField.current) pageField.current.value = String(page)
    setInvalid(false)
  }, [page, offset, limit, pages])
  const jump = (input: HTMLInputElement) => {
    const n = pageNumber(input.value, pages)
    setInvalid(n === undefined)
    if (n !== undefined && n !== page) onChange((n - 1) * limit, limit)
  }
  // The buttons use aria-disabled because the browser takes the focus away from a disabled button.
  return (
    <nav className="pagination" aria-label={`Pages of ${label}`}>
      <span aria-live="polite">{total ? offset + 1 : 0} to {Math.min(offset + limit, total)} of {total.toLocaleString('en-US')}</span>
      <label>Per page
        <select value={limit} onChange={e => onChange(0, Number(e.target.value))}>{pageSizes.map(n => <option key={n}>{n}</option>)}</select>
      </label>
      <button type="button" aria-disabled={offset === 0} onClick={() => { if (offset > 0) onChange(Math.max(0, offset - limit), limit) }}>Previous</button>
      <label>Page
        <input ref={pageField} type="number" min={1} max={pages} defaultValue={page}
          aria-invalid={invalid} aria-describedby={invalid ? hintId : undefined}
          onChange={e => { if (invalid && pageNumber(e.target.value, pages) !== undefined) setInvalid(false) }}
          onBlur={e => jump(e.target)} onKeyDown={e => { if (e.key === 'Enter') jump(e.currentTarget) }} />
      </label>
      <span>of {pages.toLocaleString('en-US')}</span>
      <button type="button" aria-disabled={offset + limit >= total} onClick={() => { if (offset + limit < total) onChange(offset + limit, limit) }}>Next</button>
      <span id={hintId} role="status" className={invalid ? undefined : 'sr-only'}>
        {invalid && `Use a page from 1 to ${pages.toLocaleString('en-US')}.`}
      </span>
    </nav>
  )
}

export function DataTable<T>({ rows, columns, rowKey, caption, sort, onSort }: {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string | number
  caption: string
  /** Give both when the server sorts. */
  sort?: Sort
  onSort?: (key: string, order: Sort['order']) => void
}) {
  const [local, setLocal] = useState<Sort>()
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const current = sort ?? local

  const ordered = useMemo(() => {
    const value = columns.find(c => c.key === local?.key)?.value
    if (onSort || !local || !value) return rows
    const direction = local.order === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const x = value(a), y = value(b)
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
      return direction * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y)))
    })
  }, [rows, columns, local, onSort])

  const change = (column: Column<T>) => {
    const { key, numeric } = column
    const order = nextSortOrder(current, key, numeric)
    setPage(0)
    if (onSort) onSort(key, order)
    else setLocal({ key, order })
  }

  const paged = !onSort && rows.length > 20
  const offset = Math.min(page * size, Math.max(0, Math.ceil(rows.length / size) - 1) * size)
  const visible = paged ? ordered.slice(offset, offset + size) : ordered
  const cell = (c: Column<T>) => [c.numeric && 'numeric', c.wide && 'wide', c.className].filter(Boolean).join(' ') || undefined

  return (
    <>
      <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}>
        <table>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map(c => (
                <th key={c.key} scope="col" className={cell(c)} aria-sort={current?.key === c.key ? (current.order === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {c.value ? (
                    <button type="button" className="sort" onClick={() => change(c)}>
                      {c.label}<svg aria-hidden="true" viewBox="0 0 8 12" width="8" height="12"><path d="M4 1 7 5H1z" /><path d="M4 11 1 7h6z" /></svg>
                    </button>
                  ) : c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r, i) => (
              <tr key={rowKey(r)}>{columns.map(c => <td key={c.key} className={cell(c)}>{c.render(r, i + (paged ? offset : 0))}</td>)}</tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="note table-empty">Nothing matches.</p>}
      </div>
      {paged && <Pagination label={caption} total={rows.length} offset={offset} limit={size} onChange={(next, newSize) => { setSize(newSize); setPage(Math.floor(next / newSize)) }} />}
    </>
  )
}
