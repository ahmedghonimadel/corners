import { useQuery, useMutation } from '@tanstack/react-query'
import { api, ensureCsrf } from '@/lib/api/client'
import type {
  ApiResponse,
  MenuItem,
  SearchSuggestResult,
  Settings,
} from '@/lib/api/types'
import { useLocale } from '@/lib/locale'

export const storefrontKeys = {
  all: ['storefront'] as const,
  settings: (locale: string) => [...storefrontKeys.all, 'settings', locale] as const,
  menu: (handle: string, locale: string) =>
    [...storefrontKeys.all, 'menu', handle, locale] as const,
  searchSuggest: (query: string, locale: string) =>
    [...storefrontKeys.all, 'search-suggest', query, locale] as const,
}

export function useSettings() {
  const { locale } = useLocale()

  return useQuery({
    queryKey: storefrontKeys.settings(locale),
    queryFn: async (): Promise<Settings> => {
      const { data } = await api.get<ApiResponse<Settings>>('/settings')
      return data.data
    },
    staleTime: 1000 * 60 * 10,
  })
}

export function useMenu(handle: string) {
  const { locale } = useLocale()

  return useQuery({
    queryKey: storefrontKeys.menu(handle, locale),
    queryFn: async (): Promise<MenuItem[]> => {
      const { data } = await api.get<
        ApiResponse<MenuItem[] | { handle: string; items: MenuItem[] }>
      >(`/menus/${encodeURIComponent(handle)}`)
      const payload = data.data
      if (Array.isArray(payload)) {
        return payload
      }
      return payload?.items ?? []
    },
    staleTime: 1000 * 60 * 10,
    enabled: Boolean(handle),
  })
}

export function useSearchSuggest(query: string) {
  const { locale } = useLocale()
  const trimmed = query.trim()

  return useQuery({
    queryKey: storefrontKeys.searchSuggest(trimmed, locale),
    queryFn: async ({ signal }): Promise<SearchSuggestResult> => {
      const { data } = await api.get<ApiResponse<SearchSuggestResult>>('/search/suggest', {
        params: { q: trimmed },
        signal,
      })
      return data.data
    },
    enabled: trimmed.length >= 2,
    staleTime: 1000 * 30,
  })
}

export type NewsletterPayload = {
  email: string
  website?: string
}

export function useNewsletterSubscribe() {
  return useMutation({
    mutationFn: async (payload: NewsletterPayload) => {
      await ensureCsrf()
      const { data } = await api.post('/forms/newsletter', payload)
      return data
    },
  })
}
