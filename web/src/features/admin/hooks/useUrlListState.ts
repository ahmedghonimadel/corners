import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'

const DEFAULT_DEBOUNCE_MS = 300

export interface UseUrlListStateOptions {
  /** Names of select/dropdown filter params this list supports (e.g. ['status']). */
  filterKeys?: string[]
  /** Debounce delay (ms) before the search box value is written to the URL. */
  debounceMs?: number
}

export interface UseUrlListStateResult {
  /** The search value currently in the URL — use this as the TanStack Query param/key. */
  search: string
  /** Local, immediately-responsive value to bind to the search `<input>`. */
  searchInput: string
  /** Update the search input; writes to the URL after the debounce delay. */
  setSearchInput: (value: string) => void
  /** Current filter values read from the URL (empty string when absent). */
  filters: Record<string, string>
  /** Set one filter value immediately (updates the URL, resets page to 1). */
  setFilter: (key: string, value: string) => void
  /** Current page, read from the URL (defaults to 1). */
  page: number
  /** Navigate to a different page (pushes a new history entry). */
  setPage: (page: number) => void
}

/**
 * Keeps admin list-screen state (search, filters, page) in the URL's search params
 * instead of only in React state, so filters/search/page survive a reload, work with
 * Back/Forward, and can be shared as a link.
 *
 * - Typing in the search box updates immediately (local state) for a responsive input,
 *   then writes to the URL (`replace`) after `debounceMs` so it doesn't flood history.
 * - Filter changes (selects) write to the URL immediately (`replace`).
 * - Search/filter changes reset the page back to 1 (dropped from the URL).
 * - Page changes push a new history entry so Back steps through pages.
 * - Empty values are dropped from the URL rather than written as `key=`.
 */
export function useUrlListState(options: UseUrlListStateOptions = {}): UseUrlListStateResult {
  const { filterKeys = [], debounceMs = DEFAULT_DEBOUNCE_MS } = options
  const [searchParams, setSearchParams] = useSearchParams()

  const urlSearch = searchParams.get('search') ?? ''
  const [searchInput, setSearchInputState] = useState(urlSearch)
  const lastWrittenSearch = useRef(urlSearch)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Keep the local input in sync when the URL changes from elsewhere (Back/Forward,
  // a pasted/shared link, or any other navigation) rather than from our own debounced write.
  useEffect(() => {
    if (urlSearch !== lastWrittenSearch.current) {
      lastWrittenSearch.current = urlSearch
      setSearchInputState(urlSearch)
    }
  }, [urlSearch])

  useEffect(
    () => () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    },
    [],
  )

  const writeParams = useCallback(
    (updates: Record<string, string | undefined>, pushHistory: boolean) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries(updates)) {
            if (value === undefined || value === '') {
              next.delete(key)
            } else {
              next.set(key, value)
            }
          }
          return next
        },
        { replace: !pushHistory },
      )
    },
    [setSearchParams],
  )

  const setSearchInput = useCallback(
    (value: string) => {
      setSearchInputState(value)
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      debounceTimer.current = setTimeout(() => {
        lastWrittenSearch.current = value
        writeParams({ search: value, page: undefined }, false)
      }, debounceMs)
    },
    [debounceMs, writeParams],
  )

  const filters: Record<string, string> = {}
  for (const key of filterKeys) {
    filters[key] = searchParams.get(key) ?? ''
  }

  const setFilter = useCallback(
    (key: string, value: string) => {
      writeParams({ [key]: value, page: undefined }, false)
    },
    [writeParams],
  )

  const pageParam = Number.parseInt(searchParams.get('page') ?? '1', 10)
  const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1

  const setPage = useCallback(
    (nextPage: number) => {
      writeParams({ page: nextPage > 1 ? String(nextPage) : undefined }, true)
    },
    [writeParams],
  )

  return { search: urlSearch, searchInput, setSearchInput, filters, setFilter, page, setPage }
}
