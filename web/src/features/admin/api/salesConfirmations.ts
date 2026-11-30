import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ensureCsrf } from '@/lib/api/client'
import type { Money } from '@/lib/api/types'
import type { PaginatedResponse } from '../types'
import { adminKeys } from './adminKeys'

export type ContactChannel = 'whatsapp' | 'call'

export type ContactOutcome =
  | 'confirmed'
  | 'no_answer'
  | 'callback_requested'
  | 'wrong_number'
  | 'cancelled'

export interface ContactAttempt {
  id?: number
  channel: ContactChannel
  outcome: ContactOutcome
  note: string | null
  callback_at: string | null
  staff_name: string | null
  created_at: string
}

export interface OrderConfirmationRow {
  id: number
  number: string
  status: string
  customer_name: string
  email: string
  phone: string
  emirate: string | null
  city: string | null
  total: Money
  item_count: number
  created_at: string
  age_hours: number
  attempts_count: number
  latest_attempt: ContactAttempt | null
}

export interface OrderConfirmationsFilters {
  search?: string
  outcome?: string
  due?: string
  page?: number
}

export interface LogContactAttemptPayload {
  orderId: number
  channel: ContactChannel
  outcome: ContactOutcome
  note?: string
  callback_at?: string
}

export const confirmationKeys = {
  all: ['admin', 'order-confirmations'] as const,
  list: (filters: OrderConfirmationsFilters) =>
    [...confirmationKeys.all, 'list', filters] as const,
}

export function useOrderConfirmationsQuery(filters: OrderConfirmationsFilters, enabled = true) {
  return useQuery({
    queryKey: confirmationKeys.list({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<OrderConfirmationRow>>(
        '/admin/order-confirmations',
        {
          params: {
            search: filters.search || undefined,
            outcome: filters.outcome || undefined,
            due: filters.due || undefined,
            page: filters.page ?? 1,
          },
        },
      )
      return data
    },
  })
}

export function useLogContactAttempt() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async ({ orderId, channel, outcome, note, callback_at }: LogContactAttemptPayload) => {
      await ensureCsrf()
      const body: Record<string, string> = {
        channel,
        outcome,
      }
      if (note !== undefined && note.trim() !== '') {
        body.note = note.trim()
      }
      if (callback_at !== undefined && callback_at !== '') {
        body.callback_at = callback_at
      }

      const { data } = await api.post<{ data: OrderConfirmationRow }>(
        `/admin/orders/${orderId}/contact-attempts`,
        body,
      )
      return data.data
    },
    onSuccess: async (_updated, variables) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: confirmationKeys.all }),
        qc.invalidateQueries({ queryKey: adminKeys.orders() }),
        qc.invalidateQueries({ queryKey: adminKeys.orderDetail(variables.orderId) }),
        qc.invalidateQueries({ queryKey: adminKeys.dashboard() }),
      ])
    },
  })
}
