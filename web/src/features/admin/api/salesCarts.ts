import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ensureCsrf } from '@/lib/api/client'
import type { PaginatedResponse } from '../types'

export type FollowUpOutcome =
  | 'contacted'
  | 'no_answer'
  | 'not_interested'
  | 'converted'
  | 'invalid_number'

export type AbandonedCartStatusFilter = 'all' | 'new' | 'followed_up'

export interface MoneyValue {
  amount: number
  currency: 'AED'
}

export interface AbandonedCartCustomer {
  name: string
  email: string
  phone: string | null
}

export interface AbandonedCartPreviewItem {
  title: string
  image_url: string | null
  quantity: number
}

export interface CartFollowUp {
  id: number
  outcome: FollowUpOutcome
  note: string | null
  staff_name: string | null
  created_at: string
}

export interface AbandonedCart {
  id: number
  customer: AbandonedCartCustomer | null
  item_count: number
  value: MoneyValue
  last_activity_at: string
  items_preview: AbandonedCartPreviewItem[]
  follow_up_count: number
  latest_follow_up: CartFollowUp | null
}

export interface AbandonedCartItem {
  id: number
  product_id: number
  product_handle: string | null
  title: string
  variant_title: string | null
  image_url: string | null
  quantity: number
  unit_price: MoneyValue
  line_total: MoneyValue
}

export interface AbandonedCartDetail extends Omit<AbandonedCart, 'items_preview'> {
  created_at: string
  items: AbandonedCartItem[]
  follow_ups: CartFollowUp[]
}

export interface AbandonedCartFilters {
  search?: string
  status?: string
  min_value?: number
  page?: number
}

export interface CreateCartFollowUpPayload {
  outcome: FollowUpOutcome
  note?: string | null
}

export const salesCartsKeys = {
  all: ['admin', 'abandoned-carts'] as const,
  lists: () => [...salesCartsKeys.all, 'list'] as const,
  list: (filters: AbandonedCartFilters) => [...salesCartsKeys.lists(), filters] as const,
  details: () => [...salesCartsKeys.all, 'detail'] as const,
  detail: (id: number | string) => [...salesCartsKeys.details(), String(id)] as const,
}

export function useAbandonedCartsQuery(filters: AbandonedCartFilters, enabled = true) {
  return useQuery({
    queryKey: salesCartsKeys.list(filters),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<AbandonedCart>>('/admin/abandoned-carts', {
        params: {
          search: filters.search || undefined,
          status: filters.status || undefined,
          min_value:
            typeof filters.min_value === 'number' && filters.min_value > 0
              ? filters.min_value
              : undefined,
          page: filters.page ?? 1,
        },
      })
      return data
    },
  })
}

export function useAbandonedCartQuery(id: number | string | undefined, enabled = true) {
  return useQuery({
    queryKey: salesCartsKeys.detail(id ?? ''),
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: AbandonedCartDetail }>(
        `/admin/abandoned-carts/${id}`,
      )
      return data.data
    },
  })
}

export function useCreateCartFollowUp(cartId: number | string) {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (payload: CreateCartFollowUpPayload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: CartFollowUp }>(
        `/admin/abandoned-carts/${cartId}/follow-ups`,
        payload,
      )
      return data.data
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: salesCartsKeys.all })
    },
  })
}
