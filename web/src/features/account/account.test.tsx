import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, renderHook, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/i18n'
import { api, ensureCsrf } from '@/lib/api/client'
import { useMe, useRegister } from './hooks'
import { safeRedirectPath } from './form-utils'
import LoginPage from './LoginPage'
import AccountPage from './AccountPage'

vi.mock('@/lib/api/client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
  ensureCsrf: vi.fn().mockResolvedValue(undefined),
}))

function createTestSetup(initialEntries = ['/account/login']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return {
    queryClient,
    Wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
        </I18nextProvider>
      </QueryClientProvider>
    ),
  }
}

describe('account hooks and pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.get).mockRejectedValue({ response: { status: 401 } })
  })

  it('useMe returns null on 401', async () => {
    const { Wrapper } = createTestSetup()
    const { result } = renderHook(() => useMe(), { wrapper: Wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBeNull()
  })

  it('calls ensureCsrf before login and displays error message on invalid credentials', async () => {
    vi.mocked(api.post).mockRejectedValueOnce({
      response: {
        status: 401,
        data: {
          message: 'These credentials do not match our records.',
        },
      },
    })

    const { Wrapper } = createTestSetup()
    render(
      <Wrapper>
        <Routes>
          <Route path="/account/login" element={<LoginPage />} />
        </Routes>
      </Wrapper>,
    )

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'wrong@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'wrong-pass' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Sign in/i }))

    expect(
      await screen.findByText('These credentials do not match our records.'),
    ).toBeInTheDocument()
    expect(ensureCsrf).toHaveBeenCalledTimes(1)
  })

  it('redirects guest users from AccountPage to login', async () => {
    const { Wrapper } = createTestSetup(['/account'])
    render(
      <Wrapper>
        <Routes>
          <Route path="/account" element={<AccountPage />} />
          <Route path="/account/login" element={<LoginPage />} />
        </Routes>
      </Wrapper>,
    )

    expect(await screen.findByRole('heading', { name: /Sign in/i })).toBeInTheDocument()
  })

  it('calls ensureCsrf and invalidates me and cart queries on register', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        data: {
          id: 9,
          name: 'Nadia',
          email: 'nadia@example.com',
          phone: null,
          roles: ['customer'],
          permissions: [],
        },
      },
    })

    const { queryClient, Wrapper } = createTestSetup()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useRegister(), { wrapper: Wrapper })

    await act(async () => {
      await result.current.mutateAsync({
        name: 'Nadia',
        email: 'nadia@example.com',
        password: 'Password123!',
        password_confirmation: 'Password123!',
      })
    })

    expect(ensureCsrf).toHaveBeenCalledTimes(1)
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['me'] })
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['cart'] })
  })

  it('navigates to the redirect query param after a successful login', async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        data: {
          id: 1,
          name: 'Admin',
          email: 'admin@example.com',
          phone: null,
          roles: ['admin'],
          permissions: [],
        },
      },
    })

    const { Wrapper } = createTestSetup(['/account/login?redirect=%2Fadmin'])
    render(
      <Wrapper>
        <Routes>
          <Route path="/account/login" element={<LoginPage />} />
          <Route path="/admin" element={<div>Admin Dashboard</div>} />
        </Routes>
      </Wrapper>,
    )

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'admin@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'Password123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Sign in/i }))

    expect(await screen.findByText('Admin Dashboard')).toBeInTheDocument()
  })
})

describe('safeRedirectPath', () => {
  it('accepts same-site relative paths', () => {
    expect(safeRedirectPath('/admin')).toBe('/admin')
    expect(safeRedirectPath('/ar/admin/products?x=1')).toBe('/ar/admin/products?x=1')
  })

  it('rejects unsafe or cross-origin values', () => {
    expect(safeRedirectPath('//evil.com')).toBeNull()
    expect(safeRedirectPath('https://evil.com')).toBeNull()
    expect(safeRedirectPath('/\\evil.com')).toBeNull()
    expect(safeRedirectPath('javascript:alert(1)')).toBeNull()
    expect(safeRedirectPath('')).toBeNull()
  })
})
