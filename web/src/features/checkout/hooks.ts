import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query'
import { api, ensureCsrf } from '@/lib/api/client'
import type { Order } from '@/lib/api/types'
import { CART_QUERY_KEY } from '@/features/cart/hooks'
import { ORDER_NOTE_STORAGE_KEY } from '@/features/cart/constants'
import { ACCOUNT_ORDERS_QUERY_KEY } from '@/features/account/hooks'

export const LAST_ORDER_STORAGE_KEY = 'shaghaf_last_order'

export const UAE_EMIRATES = [
  'Abu Dhabi',
  'Dubai',
  'Sharjah',
  'Ajman',
  'Umm Al Quwain',
  'Ras Al Khaimah',
  'Fujairah',
] as const

export type UaeEmirate = (typeof UAE_EMIRATES)[number]

export type CheckoutPayload = {
  email: string
  phone: string
  payment_method: 'cod'
  shipping_address: {
    full_name: string
    emirate: string
    city: string
    address_line1: string
    address_line2?: string
  }
  notes?: string
  website?: string
}

export function saveLastOrder(order: Order): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(order))
  } catch {
    // Ignore storage errors
  }
}

export function readLastOrder(orderNumber?: string): Order | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.sessionStorage.getItem(LAST_ORDER_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Order
    if (orderNumber && parsed?.number !== orderNumber) return null
    return parsed
  } catch {
    return null
  }
}

export function useCheckout(): UseMutationResult<Order, unknown, CheckoutPayload> {
  const queryClient = useQueryClient()

  return useMutation<Order, unknown, CheckoutPayload>({
    mutationFn: async (payload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: Order }>('/checkout', payload)
      return data.data
    },
    onSuccess: async (order) => {
      saveLastOrder(order)
      try {
        window.sessionStorage.removeItem(ORDER_NOTE_STORAGE_KEY)
      } catch {
        // Ignore storage errors
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ACCOUNT_ORDERS_QUERY_KEY }),
      ])
    },
  })
}
