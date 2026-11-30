import type { ReactNode } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, renderHook, waitFor, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/i18n'
import type { Cart } from '@/lib/api/types'
import { api } from '@/lib/api/client'
import { CART_TOKEN_KEY, useAddToCart, useCart, useUpdateCartItem } from './hooks'
import CartDrawerContent from './CartDrawerContent'

vi.mock('@/lib/api/client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  ensureCsrf: vi.fn().mockResolvedValue(undefined),
}))

function makeCart(overrides: Partial<Cart> = {}): Cart {
  return {
    token: 'tok-123-abc',
    items: [
      {
        id: 10,
        product: {
          id: 1,
          handle: 'marble-tray',
          title: 'Marble Tray',
          vendor: 'Shaghaf Home',
          price: { amount: 20000, currency: 'AED' },
          compare_at_price: null,
          available: true,
          images: [{ url: '/cdn/shop/products/tray.jpg', alt: 'Marble Tray' }],
          rating: { average: 5, count: 2 },
        },
        variant: null,
        quantity: 1,
        unit_price: { amount: 20000, currency: 'AED' },
        line_total: { amount: 20000, currency: 'AED' },
      },
    ],
    item_count: 1,
    subtotal: { amount: 20000, currency: 'AED' },
    ...overrides,
  }
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return {
    queryClient,
    Wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <MemoryRouter>{children}</MemoryRouter>
        </I18nextProvider>
      </QueryClientProvider>
    ),
  }
}

describe('cart hooks and CartDrawerContent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
  })

  it('saves data.token to localStorage shaghaf_cart_token on useCart and useAddToCart', async () => {
    const mockedGet = vi.mocked(api.get)
    const mockedPost = vi.mocked(api.post)

    mockedGet.mockResolvedValueOnce({ data: { data: makeCart({ token: 'cart-token-initial' }) } })

    const { Wrapper } = createWrapper()
    const { result: cartResult } = renderHook(() => useCart(), { wrapper: Wrapper })

    await waitFor(() => expect(cartResult.current.isSuccess).toBe(true))
    expect(window.localStorage.getItem(CART_TOKEN_KEY)).toBe('cart-token-initial')

    mockedPost.mockResolvedValueOnce({ data: { data: makeCart({ token: 'cart-token-updated' }) } })
    const { result: addResult } = renderHook(() => useAddToCart(), { wrapper: Wrapper })

    await act(async () => {
      await addResult.current.mutateAsync({ product_id: 1, quantity: 1 })
    })

    expect(window.localStorage.getItem(CART_TOKEN_KEY)).toBe('cart-token-updated')
  })

  it('optimistically updates item quantity and rolls back on error', async () => {
    const mockedGet = vi.mocked(api.get)
    const mockedPatch = vi.mocked(api.patch)

    const initialCart = makeCart()
    mockedGet.mockResolvedValue({ data: { data: initialCart } })

    let rejectPatch!: (err: unknown) => void
    mockedPatch.mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectPatch = reject
        }),
    )

    const { queryClient, Wrapper } = createWrapper()
    const { result: cartResult } = renderHook(() => useCart(), { wrapper: Wrapper })
    await waitFor(() => expect(cartResult.current.isSuccess).toBe(true))

    const { result: updateResult } = renderHook(() => useUpdateCartItem(), { wrapper: Wrapper })

    act(() => {
      updateResult.current.mutate({ id: 10, quantity: 3 })
    })

    await waitFor(() => {
      const cached = queryClient.getQueryData<Cart>(['cart'])
      expect(cached?.items[0].quantity).toBe(3)
      expect(cached?.subtotal.amount).toBe(60000)
    })

    await act(async () => {
      rejectPatch(new Error('Network error'))
    })

    await waitFor(() => {
      const cached = queryClient.getQueryData<Cart>(['cart'])
      expect(cached?.items[0].quantity).toBe(1)
    })
  })

  it('renders free shipping progress toward AED 500 in CartDrawerContent', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { data: makeCart() } })

    const { Wrapper } = createWrapper()
    render(
      <Wrapper>
        <CartDrawerContent />
      </Wrapper>,
    )

    await waitFor(() => {
      expect(screen.getByText('Marble Tray')).toBeInTheDocument()
    })
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40')
    expect(screen.getByText(/300\.00/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Checkout/i })).toHaveAttribute('href', '/checkout')
  })
})
