import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import type { User } from '@/lib/api/types'
import { ToastProvider } from '../components/ToastContext'
import ProductsPage from '../pages/ProductsPage'

const mockUseMe = vi.fn()
const mockUseProductsQuery = vi.fn()

vi.mock('@/features/account/hooks', () => ({
  useMe: () => mockUseMe(),
}))

vi.mock('../api/useAdminQueries', async () => {
  const actual =
    await vi.importActual<typeof import('../api/useAdminQueries')>('../api/useAdminQueries')
  return {
    ...actual,
    useProductsQuery: (filters: unknown) => mockUseProductsQuery(filters),
    useDeleteProduct: () => ({
      isPending: false,
      mutateAsync: vi.fn(),
    }),
  }
})

const adminUser: User = {
  id: 1,
  name: 'Admin User',
  email: 'admin@example.com',
  phone: null,
  roles: ['super-admin'],
  permissions: [],
}

function CurrentUrl() {
  const location = useLocation()
  return <div data-testid="current-url">{`${location.pathname}${location.search}`}</div>
}

function renderProductsPage(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <CurrentUrl />
          <ToastProvider>
            <Routes>
              <Route path="/admin/products" element={<ProductsPage />} />
            </Routes>
          </ToastProvider>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

const basePaginatedResponse = {
  data: [],
  meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
}

describe('ProductsPage URL list state', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
    mockUseMe.mockReturnValue({ data: adminUser })
    mockUseProductsQuery.mockReturnValue({ data: basePaginatedResponse, isLoading: false })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('fills the search box and requests params from the initial URL', async () => {
    renderProductsPage('/admin/products?search=lamp&status=draft&page=2')

    const searchInput = screen.getByPlaceholderText(
      i18n.t('admin:products.searchPlaceholder'),
    ) as HTMLInputElement
    expect(searchInput.value).toBe('lamp')

    await waitFor(() => {
      expect(mockUseProductsQuery).toHaveBeenCalledWith(
        expect.objectContaining({ q: 'lamp', status: 'draft', page: 2, per_page: 15 }),
      )
    })
  })

  it('updates the URL after a debounced delay when typing, and resets the page', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })

    renderProductsPage('/admin/products?search=lamp&status=draft&page=2')

    const searchInput = screen.getByPlaceholderText(
      i18n.t('admin:products.searchPlaceholder'),
    ) as HTMLInputElement

    fireEvent.change(searchInput, { target: { value: 'qa-test' } })
    // The input itself updates immediately (responsive typing), before the debounce fires.
    expect(searchInput.value).toBe('qa-test')
    expect(screen.getByTestId('current-url').textContent).toContain('search=lamp')

    vi.advanceTimersByTime(350)

    await vi.waitFor(() => {
      expect(screen.getByTestId('current-url').textContent).toContain('search=qa-test')
    })
    // Page is reset (dropped back to the default) once the search term changes.
    expect(screen.getByTestId('current-url').textContent).not.toContain('page=2')

    await vi.waitFor(() => {
      expect(mockUseProductsQuery).toHaveBeenCalledWith(
        expect.objectContaining({ q: 'qa-test', status: 'draft', page: 1, per_page: 15 }),
      )
    })
  })
})
