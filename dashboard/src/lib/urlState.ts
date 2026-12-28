import { useEffect, useState } from 'react'

type Filters = Record<string, string>

export function filterQuery(defaults: Filters, state: Filters, search = '') {
  const params = new URLSearchParams(search)
  const fields = Object.entries(state)
  // Keep a shared link's original encoding until the reader changes a filter.
  if (search && fields.every(([key, value]) => (params.get(key) ?? defaults[key]) === value)) return search
  for (const [key, value] of fields) {
    if (value && value !== defaults[key]) params.set(key, value)
    else params.delete(key)
  }
  return params.size ? `?${params}` : ''
}

/**
 * Page filters that live in the address, so a view can be shared and the back button restores it.
 * Values equal to their default are left out of the address.
 */
export function useUrlState<T extends Filters>(defaults: T, { preserveOtherParams = false } = {}): [T, (change: Partial<T>) => void] {
  const read = () => {
    const params = new URLSearchParams(location.search)
    return Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, params.get(key) ?? value])) as T
  }
  const [state, setState] = useState<T>(read)

  useEffect(() => {
    const restore = () => setState(read())
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
    // The defaults never change while a page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const query = filterQuery(defaults, state, preserveOtherParams ? location.search : '')
    if (query !== location.search) history.replaceState({}, '', location.pathname + query + (preserveOtherParams ? location.hash : ''))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, preserveOtherParams])

  return [state, change => setState(current => ({ ...current, ...change }))]
}
