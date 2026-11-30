import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { api, ensureCsrf } from '@/lib/api/client'
import type {
  ApiResponse,
  Collection,
  CollectionWithProducts,
  Page,
  Paginated,
  Product,
  ProductCard,
  Review,
  SearchSuggestResult,
} from '@/lib/api/types'
import { useLocale } from '@/lib/locale'

export const COLLECTION_SORT_OPTIONS = [
  'manual',
  'best-selling',
  'title-asc',
  'title-desc',
  'price-asc',
  'price-desc',
  'created-desc',
  'created-asc',
] as const

export type CollectionSortOption = (typeof COLLECTION_SORT_OPTIONS)[number]

export type AvailabilityFilter = '' | 'in' | 'out'

export type CollectionQueryParams = {
  sort: CollectionSortOption
  page: number
  perPage?: number
  availability: AvailabilityFilter
  priceMin?: number | null
  priceMax?: number | null
  productTypes?: string[]
}

export type ProductTypeFacetOption = {
  value: string
  label?: string
  count?: number
}

export type CollectionWithFacets = CollectionWithProducts & {
  facets?: {
    product_types?: Array<string | ProductTypeFacetOption>
    price_range?: {
      min: number
      max: number
    }
  }
}

export type SearchResponse = {
  products: Paginated<ProductCard>
  collections: Collection[]
  pages: Pick<Page, 'handle' | 'title'>[]
}

export type CreateReviewInput = {
  author_name: string
  rating: number
  title?: string
  body: string
  website?: string
}

export const catalogKeys = {
  all: ['catalog'] as const,
  collections: (locale: string) => [...catalogKeys.all, 'collections', locale] as const,
  collection: (
    handle: string,
    locale: string,
    params: {
      sort: CollectionSortOption
      page: number
      perPage?: number
      availability: AvailabilityFilter
      priceMin?: number | null
      priceMax?: number | null
      productTypes?: string[]
    },
  ) => [...catalogKeys.all, 'collection', handle, locale, params] as const,
  product: (handle: string, locale: string) =>
    [...catalogKeys.all, 'product', handle, locale] as const,
  reviewsBase: (handle: string) => [...catalogKeys.all, 'reviews', handle] as const,
  reviews: (handle: string, locale: string, page: number) =>
    [...catalogKeys.reviewsBase(handle), locale, page] as const,
  search: (query: string, page: number, locale: string) =>
    [...catalogKeys.all, 'search', query, page, locale] as const,
}

function normalizeCollectionsResponse(
  payload: Collection[] | Paginated<Collection> | undefined,
): Collection[] {
  if (!payload) return []
  if (Array.isArray(payload)) return payload
  return Array.isArray(payload.data) ? payload.data : []
}

function emptyPaginated<T>(page = 1, perPage = 24): Paginated<T> {
  return {
    data: [],
    meta: {
      current_page: page,
      last_page: 1,
      per_page: perPage,
      total: 0,
    },
  }
}

type RawPaginatedProductsSearchPayload = {
  data: ProductCard[]
  meta: Paginated<ProductCard>['meta']
  collections?: Collection[]
  pages?: Pick<Page, 'handle' | 'title'>[]
}

type RawSearchPayload =
  | SearchResponse
  | { data: SearchResponse }
  | RawPaginatedProductsSearchPayload

function isPaginatedProductsSearchPayload(
  raw: RawSearchPayload,
): raw is RawPaginatedProductsSearchPayload {
  return 'data' in raw && Array.isArray(raw.data)
}

function normalizeSearchResponse(raw: RawSearchPayload, page: number): SearchResponse {
  if ('data' in raw && !Array.isArray(raw.data) && raw.data && 'products' in raw.data) {
    return {
      products: raw.data.products ?? emptyPaginated<ProductCard>(page),
      collections: Array.isArray(raw.data.collections) ? raw.data.collections : [],
      pages: Array.isArray(raw.data.pages) ? raw.data.pages : [],
    }
  }

  if ('products' in raw) {
    return {
      products: raw.products ?? emptyPaginated<ProductCard>(page),
      collections: Array.isArray(raw.collections) ? raw.collections : [],
      pages: Array.isArray(raw.pages) ? raw.pages : [],
    }
  }

  if (isPaginatedProductsSearchPayload(raw)) {
    return {
      products: {
        data: raw.data,
        meta: raw.meta ?? emptyPaginated<ProductCard>(page).meta,
      },
      collections: Array.isArray(raw.collections) ? raw.collections : [],
      pages: Array.isArray(raw.pages) ? raw.pages : [],
    }
  }

  return {
    products: emptyPaginated<ProductCard>(page),
    collections: [],
    pages: [],
  }
}

/**
 * Fetch all published storefront collections.
 */
export function useCollections(): UseQueryResult<Collection[]> {
  const { locale } = useLocale()

  return useQuery<Collection[]>({
    queryKey: catalogKeys.collections(locale),
    queryFn: async ({ signal }): Promise<Collection[]> => {
      const { data } = await api.get<ApiResponse<Collection[] | Paginated<Collection>>>(
        '/collections',
        { signal },
      )
      return normalizeCollectionsResponse(data.data)
    },
    staleTime: 1000 * 60 * 5,
  })
}

/**
 * Fetch a single collection with sorted, filtered, and paginated products.
 * Price bounds passed in AED major units are converted to minor units (fils) for the API.
 */
export function useCollection(
  handle: string,
  params: CollectionQueryParams,
): UseQueryResult<CollectionWithFacets> {
  const { locale } = useLocale()
  const perPage = params.perPage ?? 24

  const normalizedProductTypes = Array.from(
    new Set((params.productTypes ?? []).map((t) => t.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b))

  const normalizedParams = {
    sort: params.sort,
    page: params.page,
    perPage,
    availability: params.availability,
    priceMin: params.priceMin ?? null,
    priceMax: params.priceMax ?? null,
    productTypes: normalizedProductTypes,
  }

  return useQuery<CollectionWithFacets>({
    queryKey: catalogKeys.collection(handle, locale, normalizedParams),
    queryFn: async ({ signal }): Promise<CollectionWithFacets> => {
      const queryParams: Record<string, string | number> = {
        sort: normalizedParams.sort,
        page: normalizedParams.page,
        per_page: normalizedParams.perPage,
      }

      if (normalizedParams.availability === 'in' || normalizedParams.availability === 'out') {
        queryParams['filter[availability]'] = normalizedParams.availability
      }
      if (normalizedParams.priceMin !== null && normalizedParams.priceMin >= 0) {
        queryParams['filter[price_min]'] = Math.round(normalizedParams.priceMin * 100)
      }
      if (normalizedParams.priceMax !== null && normalizedParams.priceMax >= 0) {
        queryParams['filter[price_max]'] = Math.round(normalizedParams.priceMax * 100)
      }
      if (normalizedParams.productTypes.length > 0) {
        queryParams['filter[product_type]'] = normalizedParams.productTypes.join(',')
      }

      const { data } = await api.get<ApiResponse<CollectionWithFacets>>(
        `/collections/${encodeURIComponent(handle)}`,
        {
          params: queryParams,
          signal,
        },
      )
      return data.data
    },
    enabled: Boolean(handle),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
  })
}

/**
 * Fetch full product details, variants, images, collections, and related products.
 */
export function useProduct(handle: string): UseQueryResult<Product> {
  const { locale } = useLocale()

  return useQuery<Product>({
    queryKey: catalogKeys.product(handle, locale),
    queryFn: async ({ signal }): Promise<Product> => {
      const { data } = await api.get<ApiResponse<Product>>(
        `/products/${encodeURIComponent(handle)}`,
        { signal },
      )
      return data.data
    },
    enabled: Boolean(handle),
    staleTime: 1000 * 60 * 2,
  })
}

/**
 * Fetch paginated published customer reviews for a product.
 */
export function useProductReviews(
  handle: string,
  page = 1,
): UseQueryResult<Paginated<Review>> {
  const { locale } = useLocale()

  return useQuery<Paginated<Review>>({
    queryKey: catalogKeys.reviews(handle, locale, page),
    queryFn: async ({ signal }): Promise<Paginated<Review>> => {
      const { data } = await api.get<Paginated<Review>>(
        `/products/${encodeURIComponent(handle)}/reviews`,
        {
          params: { page },
          signal,
        },
      )
      return {
        data: Array.isArray(data.data) ? data.data : [],
        meta: data.meta ?? emptyPaginated<Review>(page, 10).meta,
      }
    },
    enabled: Boolean(handle),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60,
  })
}

/**
 * Submit a new product review and invalidate cached product & review queries.
 */
export function useCreateReview(
  handle: string,
): UseMutationResult<Review | null, unknown, CreateReviewInput> {
  const queryClient = useQueryClient()
  const { locale } = useLocale()

  return useMutation<Review | null, unknown, CreateReviewInput>({
    mutationFn: async (payload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data?: Review }>(
        `/products/${encodeURIComponent(handle)}/reviews`,
        payload,
      )
      return data.data ?? null
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: catalogKeys.reviewsBase(handle) }),
        queryClient.invalidateQueries({ queryKey: catalogKeys.product(handle, locale) }),
      ])
    },
  })
}

/**
 * Search products, collections, and pages.
 * Runs /search (paginated products) and /search/suggest (matching collections & pages) in parallel.
 */
export function useSearch(query: string, page = 1): UseQueryResult<SearchResponse> {
  const { locale } = useLocale()
  const trimmed = query.trim()

  return useQuery<SearchResponse>({
    queryKey: catalogKeys.search(trimmed, page, locale),
    queryFn: async ({ signal }): Promise<SearchResponse> => {
      const [searchRes, suggestRes] = await Promise.all([
        api.get<RawSearchPayload>('/search', {
          params: { q: trimmed, page },
          signal,
        }),
        api
          .get<ApiResponse<SearchSuggestResult>>('/search/suggest', {
            params: { q: trimmed },
            signal,
          })
          .catch(() => null),
      ])

      const normalized = normalizeSearchResponse(searchRes.data, page)
      const suggestData = suggestRes?.data?.data

      if (suggestData) {
        return {
          products: normalized.products,
          collections:
            normalized.collections.length > 0
              ? normalized.collections
              : (suggestData.collections ?? []),
          pages:
            normalized.pages.length > 0
              ? normalized.pages
              : (suggestData.pages ?? []),
        }
      }

      return normalized
    },
    enabled: trimmed.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
  })
}
