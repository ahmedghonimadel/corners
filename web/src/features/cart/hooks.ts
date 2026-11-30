import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import type { Cart } from '@/lib/api/types'

export const CART_TOKEN_KEY = 'shaghaf_cart_token'
export const CART_QUERY_KEY = ['cart'] as const

export function saveCartToken(token: string | undefined | null): void {
  if (!token || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CART_TOKEN_KEY, token)
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function getStoredCartToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(CART_TOKEN_KEY)
  } catch {
    return null
  }
}

function recalculateCart(cart: Cart, items: Cart['items']): Cart {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotalAmount = items.reduce((sum, item) => sum + item.line_total.amount, 0)
  return {
    ...cart,
    items,
    item_count: itemCount,
    subtotal: {
      ...cart.subtotal,
      amount: subtotalAmount,
    },
  }
}

export type AddToCartInput = {
  product_id: number
  variant_id?: number | null
  quantity?: number
}

export type UpdateCartItemInput = {
  id: number
  quantity: number
}

type CartMutationContext = {
  previous?: Cart
}

export function useCart(): UseQueryResult<Cart> {
  return useQuery<Cart>({
    queryKey: CART_QUERY_KEY,
    queryFn: async () => {
      const { data } = await api.get<{ data: Cart }>('/cart')
      saveCartToken(data.data.token)
      return data.data
    },
  })
}

export function useAddToCart(): UseMutationResult<Cart, unknown, AddToCartInput> {
  const queryClient = useQueryClient()

  return useMutation<Cart, unknown, AddToCartInput>({
    mutationFn: async ({ product_id, variant_id, quantity = 1 }) => {
      const payload: { product_id: number; variant_id?: number | null; quantity: number } = {
        product_id,
        quantity,
      }
      if (variant_id !== undefined) {
        payload.variant_id = variant_id
      }
      const { data } = await api.post<{ data: Cart }>('/cart/items', payload)
      return data.data
    },
    onSuccess: (cart) => {
      saveCartToken(cart.token)
      queryClient.setQueryData(CART_QUERY_KEY, cart)
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY })
    },
  })
}

export function useUpdateCartItem(): UseMutationResult<
  Cart,
  unknown,
  UpdateCartItemInput,
  CartMutationContext
> {
  const queryClient = useQueryClient()

  return useMutation<Cart, unknown, UpdateCartItemInput, CartMutationContext>({
    mutationFn: async ({ id, quantity }) => {
      const { data } = await api.patch<{ data: Cart }>(`/cart/items/${id}`, { quantity })
      return data.data
    },
    onMutate: async ({ id, quantity }) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY })
      const previous = queryClient.getQueryData<Cart>(CART_QUERY_KEY)
      if (!previous) return { previous }

      const nextItems =
        quantity <= 0
          ? previous.items.filter((item) => item.id !== id)
          : previous.items.map((item) =>
              item.id === id
                ? {
                    ...item,
                    quantity,
                    line_total: {
                      ...item.line_total,
                      amount: item.unit_price.amount * quantity,
                    },
                  }
                : item,
            )

      queryClient.setQueryData<Cart>(CART_QUERY_KEY, recalculateCart(previous, nextItems))
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(CART_QUERY_KEY, context.previous)
      }
    },
    onSuccess: (cart) => {
      saveCartToken(cart.token)
      queryClient.setQueryData(CART_QUERY_KEY, cart)
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY })
    },
  })
}

export function useRemoveCartItem(): UseMutationResult<
  Cart,
  unknown,
  number,
  CartMutationContext
> {
  const queryClient = useQueryClient()

  return useMutation<Cart, unknown, number, CartMutationContext>({
    mutationFn: async (id) => {
      const { data } = await api.delete<{ data: Cart }>(`/cart/items/${id}`)
      return data.data
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY })
      const previous = queryClient.getQueryData<Cart>(CART_QUERY_KEY)
      if (!previous) return { previous }

      const nextItems = previous.items.filter((item) => item.id !== id)
      queryClient.setQueryData<Cart>(CART_QUERY_KEY, recalculateCart(previous, nextItems))
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(CART_QUERY_KEY, context.previous)
      }
    },
    onSuccess: (cart) => {
      saveCartToken(cart.token)
      queryClient.setQueryData(CART_QUERY_KEY, cart)
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY })
    },
  })
}

export function useClearCart(): UseMutationResult<Cart, unknown, void> {
  const queryClient = useQueryClient()

  return useMutation<Cart, unknown, void>({
    mutationFn: async () => {
      const { data } = await api.delete<{ data: Cart }>('/cart')
      return data.data
    },
    onSuccess: (cart) => {
      saveCartToken(cart.token)
      queryClient.setQueryData(CART_QUERY_KEY, cart)
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY })
    },
  })
}
