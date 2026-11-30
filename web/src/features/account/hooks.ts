import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import { api, ensureCsrf } from '@/lib/api/client'
import type { Order, Paginated, User } from '@/lib/api/types'
import { CART_QUERY_KEY } from '@/features/cart/hooks'

export const ME_QUERY_KEY = ['me'] as const
export const ACCOUNT_ORDERS_QUERY_KEY = ['account', 'orders'] as const

export type LoginInput = {
  email: string
  password: string
  remember?: boolean
  website?: string
}

export type RegisterInput = {
  name: string
  email: string
  phone?: string
  password: string
  password_confirmation: string
  website?: string
}

export type ForgotPasswordInput = {
  email: string
  website?: string
}

export type ResetPasswordInput = {
  token: string
  email: string
  password: string
  password_confirmation: string
  website?: string
}

export type UpdateProfileInput = {
  name: string
  email: string
  phone?: string | null
  website?: string
}

export type UpdatePasswordInput = {
  current_password: string
  password: string
  password_confirmation: string
  website?: string
}

function getHttpStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const maybeResponse = (error as { response?: { status?: number } }).response
  return maybeResponse?.status
}

export function useMe(): UseQueryResult<User | null> {
  return useQuery<User | null>({
    queryKey: ME_QUERY_KEY,
    retry: false,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      try {
        const { data } = await api.get<{ data: User }>('/auth/me')
        return data.data
      } catch (error) {
        const status = getHttpStatus(error)
        if (status === 401 || status === 419) {
          return null
        }
        throw error
      }
    },
  })
}

export function useLogin(): UseMutationResult<User, unknown, LoginInput> {
  const queryClient = useQueryClient()

  return useMutation<User, unknown, LoginInput>({
    mutationFn: async (payload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: User }>('/auth/login', payload)
      return data.data
    },
    onSuccess: async (user) => {
      queryClient.setQueryData(ME_QUERY_KEY, user)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY }),
      ])
    },
  })
}

export function useRegister(): UseMutationResult<User, unknown, RegisterInput> {
  const queryClient = useQueryClient()

  return useMutation<User, unknown, RegisterInput>({
    mutationFn: async (payload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: User }>('/auth/register', payload)
      return data.data
    },
    onSuccess: async (user) => {
      queryClient.setQueryData(ME_QUERY_KEY, user)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY }),
      ])
    },
  })
}

export function useLogout(): UseMutationResult<void, unknown, void> {
  const queryClient = useQueryClient()

  return useMutation<void, unknown, void>({
    mutationFn: async () => {
      await ensureCsrf()
      await api.post('/auth/logout')
    },
    onSuccess: async () => {
      queryClient.setQueryData(ME_QUERY_KEY, null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY }),
        queryClient.removeQueries({ queryKey: ACCOUNT_ORDERS_QUERY_KEY }),
      ])
    },
  })
}

export function useForgotPassword(): UseMutationResult<{ message?: string }, unknown, ForgotPasswordInput> {
  return useMutation<{ message?: string }, unknown, ForgotPasswordInput>({
    mutationFn: async (payload) => {
      await ensureCsrf()
      const { data } = await api.post<{ message?: string }>('/auth/forgot-password', payload)
      return data
    },
  })
}

export function useResetPassword(): UseMutationResult<{ message?: string }, unknown, ResetPasswordInput> {
  return useMutation<{ message?: string }, unknown, ResetPasswordInput>({
    mutationFn: async (payload) => {
      await ensureCsrf()
      const { data } = await api.post<{ message?: string }>('/auth/reset-password', payload)
      return data
    },
  })
}

export function useUpdateProfile(): UseMutationResult<User, unknown, UpdateProfileInput> {
  const queryClient = useQueryClient()

  return useMutation<User, unknown, UpdateProfileInput>({
    mutationFn: async (payload) => {
      await ensureCsrf()
      const { data } = await api.put<{ data: User }>('/auth/profile', payload)
      return data.data
    },
    onSuccess: async (user) => {
      queryClient.setQueryData(ME_QUERY_KEY, user)
      await queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY })
    },
  })
}

export function useUpdatePassword(): UseMutationResult<{ message?: string }, unknown, UpdatePasswordInput> {
  return useMutation<{ message?: string }, unknown, UpdatePasswordInput>({
    mutationFn: async (payload) => {
      await ensureCsrf()
      const { data } = await api.put<{ message?: string }>('/auth/password', payload)
      return data
    },
  })
}

export function useAccountOrders(page = 1, enabled = true): UseQueryResult<Paginated<Order>> {
  return useQuery<Paginated<Order>>({
    queryKey: [...ACCOUNT_ORDERS_QUERY_KEY, page],
    enabled,
    queryFn: async () => {
      const { data } = await api.get<Paginated<Order>>('/account/orders', {
        params: { page },
      })
      return data
    },
  })
}

export function useAccountOrder(orderNumber: string | undefined, enabled = true): UseQueryResult<Order> {
  return useQuery<Order>({
    queryKey: [...ACCOUNT_ORDERS_QUERY_KEY, orderNumber],
    enabled: enabled && Boolean(orderNumber),
    queryFn: async () => {
      const { data } = await api.get<{ data: Order }>(`/account/orders/${orderNumber}`)
      return data.data
    },
  })
}
