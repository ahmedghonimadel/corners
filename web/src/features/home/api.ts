import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import type { ApiResponse, HomeSection } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'

export const homeKeys = {
  all: ['home'] as const,
  detail: (locale: string) => [...homeKeys.all, locale] as const,
}

/**
 * Fetches ordered, localized home page sections from GET /api/v1/home.
 */
export function useHome(): UseQueryResult<HomeSection[]> {
  const { locale } = useLocale()

  return useQuery<HomeSection[]>({
    queryKey: homeKeys.detail(locale),
    queryFn: async ({ signal }): Promise<HomeSection[]> => {
      const { data } = await api.get<ApiResponse<HomeSection[]>>('/home', { signal })
      return Array.isArray(data.data) ? data.data : []
    },
    staleTime: 1000 * 60 * 5,
  })
}
