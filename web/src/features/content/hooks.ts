import {
  useMutation,
  useQuery,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { api, ensureCsrf } from '@/lib/api/client'
import type { BlogPost, BlogPostCard, Page, Paginated } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'

export type FormType = 'contact' | 'complaint' | 'careers' | 'influencer' | 'newsletter'

export type FormSubmissionPayload = {
  name?: string
  email?: string
  phone?: string
  message?: string
  website?: string
  payload?: Record<string, string>
  [key: string]: unknown
}

export function usePage(handle: string | undefined): UseQueryResult<Page> {
  const { locale } = useLocale()

  return useQuery<Page>({
    queryKey: ['content', 'page', handle, locale],
    enabled: Boolean(handle),
    retry: false,
    queryFn: async () => {
      const { data } = await api.get<{ data: Page }>(
        `/pages/${encodeURIComponent(handle ?? '')}`,
      )
      return data.data
    },
  })
}

export function usePolicy(handle: string | undefined): UseQueryResult<Page> {
  const { locale } = useLocale()

  return useQuery<Page>({
    queryKey: ['content', 'policy', handle, locale],
    enabled: Boolean(handle),
    retry: false,
    queryFn: async () => {
      const { data } = await api.get<{ data: Page }>(
        `/policies/${encodeURIComponent(handle ?? '')}`,
      )
      return data.data
    },
  })
}

export function useBlogPosts(page = 1): UseQueryResult<Paginated<BlogPostCard>> {
  const { locale } = useLocale()

  return useQuery<Paginated<BlogPostCard>>({
    queryKey: ['content', 'blog', 'news', page, locale],
    queryFn: async () => {
      const { data } = await api.get<Paginated<BlogPostCard>>('/blogs/news/articles', {
        params: { page },
      })
      return data
    },
  })
}

export function useBlogPost(handle: string | undefined): UseQueryResult<BlogPost> {
  const { locale } = useLocale()

  return useQuery<BlogPost>({
    queryKey: ['content', 'article', handle, locale],
    enabled: Boolean(handle),
    retry: false,
    queryFn: async () => {
      const { data } = await api.get<{ data: BlogPost }>(
        `/blogs/news/articles/${encodeURIComponent(handle ?? '')}`,
      )
      return data.data
    },
  })
}

export function useSubmitForm(
  type: FormType,
): UseMutationResult<{ message?: string }, unknown, FormSubmissionPayload> {
  return useMutation<{ message?: string }, unknown, FormSubmissionPayload>({
    mutationFn: async (payload) => {
      await ensureCsrf()
      const { data } = await api.post<{ message?: string }>(`/forms/${type}`, payload)
      return data
    },
  })
}
