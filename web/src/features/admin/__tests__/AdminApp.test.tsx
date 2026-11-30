import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import type { User } from '@/lib/api/types'
import AdminApp from '../AdminApp'

const mockUseMe = vi.fn()

vi.mock('@/features/account/hooks', () => ({
  useMe: () => mockUseMe(),
  useLogout: () => ({
    isPending: false,
    mutateAsync: vi.fn(),
  }),
}))

vi.mock('@/lib/queries/storefront', () => ({
  useSettings: () => ({
    data: {
      brand: { name: 'SHAGHAF HOME', logo: '', logo_white: null },
    },
  }),
}))

vi.mock('../api/useAdminQueries', async () => {
  const actual = await vi.importActual<typeof import('../api/useAdminQueries')>(
    '../api/useAdminQueries',
  )
  return {
    ...actual,
    useDashboardQuery: () => ({
      isLoading: false,
      isError: false,
      data: {
        orders_today: 2,
        orders_month: 14,
        revenue_month: 450000,
        pending_orders: 1,
        top_products: [],
        latest_orders: [],
      },
    }),
  }
})

function LoginLocationSpy() {
  const location = useLocation()
  return (
    <div data-testid="login-redirect">
      {location.pathname}
      {location.search}
    </div>
  )
}

function renderAdmin(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/account/login" element={<LoginLocationSpy />} />
            <Route path="/ar/account/login" element={<LoginLocationSpy />} />
            <Route path="/admin/*" element={<AdminApp />} />
            <Route path="/ar/admin/*" element={<AdminApp />} />
          </Routes>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

describe('AdminApp guard and permissions', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
  })

  it('redirects guests to /account/login with redirect query param', async () => {
    mockUseMe.mockReturnValue({ data: null, isLoading: false })

    renderAdmin('/admin/products')

    await waitFor(() => {
      expect(screen.getByTestId('login-redirect')).toHaveTextContent(
        '/account/login?redirect=%2Fadmin%2Fproducts',
      )
    })
  })

  it('redirects Arabic guests to /ar/account/login with redirect query param', async () => {
    mockUseMe.mockReturnValue({ data: null, isLoading: false })

    renderAdmin('/ar/admin/orders')

    await waitFor(() => {
      expect(screen.getByTestId('login-redirect')).toHaveTextContent(
        '/ar/account/login?redirect=%2Far%2Fadmin%2Forders',
      )
    })
  })

  it('shows 403 screen when user lacks dashboard.view permission', async () => {
    const customer: User = {
      id: 10,
      name: 'Customer User',
      email: 'customer@example.com',
      phone: null,
      roles: ['customer'],
      permissions: [],
    }
    mockUseMe.mockReturnValue({ data: customer, isLoading: false })

    renderAdmin('/admin')

    await waitFor(() => {
      expect(screen.getByText('403')).toBeInTheDocument()
      expect(screen.getByText('Access Denied')).toBeInTheDocument()
      expect(screen.getByText(/dashboard\.view/)).toBeInTheDocument()
    })
  })

  it('renders permitted nav items and enforces per-route permission gate', async () => {
    const catalogUser: User = {
      id: 2,
      name: 'Catalog Staff',
      email: 'catalog@example.com',
      phone: null,
      roles: ['catalog-manager'],
      permissions: ['dashboard.view', 'products.view', 'products.update'],
    }
    mockUseMe.mockReturnValue({ data: catalogUser, isLoading: false })

    renderAdmin('/admin/users')

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Products' })).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'Roles & Permissions' })).not.toBeInTheDocument()
      expect(screen.getByText('403')).toBeInTheDocument()
      expect(screen.getByText(/users\.view/)).toBeInTheDocument()
    })
  })
})
