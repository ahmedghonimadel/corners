import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import type { User } from '@/lib/api/types'
import type { AbandonedCart, AbandonedCartDetail } from '../../api/salesCarts'
import { ToastProvider } from '../../components/ToastContext'
import AbandonedCartsPage from '../../pages/AbandonedCartsPage'
import type { PaginatedResponse } from '../../types'

const mockUseMe = vi.fn()
const mockApiGet = vi.fn()
const mockApiPost = vi.fn()

vi.mock('@/features/account/hooks', () => ({
  useMe: () => mockUseMe(),
}))

vi.mock('@/lib/api/client', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/client')>('@/lib/api/client')
  return {
    ...actual,
    ensureCsrf: vi.fn().mockResolvedValue(undefined),
    api: {
      get: (...args: unknown[]) => mockApiGet(...args),
      post: (...args: unknown[]) => mockApiPost(...args),
    },
  }
})

const salesUser: User = {
  id: 5,
  name: 'Sales Rep',
  email: 'sales@shaghaf.test',
  phone: null,
  roles: ['sales'],
  permissions: ['dashboard.view', 'carts.view', 'carts.follow_up'],
}

const viewOnlyUser: User = {
  id: 6,
  name: 'Viewer',
  email: 'viewer@shaghaf.test',
  phone: null,
  roles: [],
  permissions: ['dashboard.view', 'carts.view'],
}

const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()

const customerCart: AbandonedCart = {
  id: 101,
  customer: {
    name: 'Layla Al Maktoum',
    email: 'layla@example.com',
    phone: '050 123 4567',
  },
  item_count: 3,
  value: { amount: 45000, currency: 'AED' },
  last_activity_at: twoHoursAgo,
  items_preview: [
    {
      title: 'Luxury Marble Tray',
      image_url: '/cdn/shop/products/tray.jpg',
      quantity: 2,
    },
    {
      title: 'Gold Incense Burner',
      image_url: null,
      quantity: 1,
    },
  ],
  follow_up_count: 0,
  latest_follow_up: null,
}

const guestCart: AbandonedCart = {
  id: 102,
  customer: null,
  item_count: 1,
  value: { amount: 12500, currency: 'AED' },
  last_activity_at: twoHoursAgo,
  items_preview: [
    {
      title: 'Velvet Cushion',
      image_url: '/cdn/shop/products/cushion.jpg',
      quantity: 1,
    },
  ],
  follow_up_count: 1,
  latest_follow_up: {
    id: 11,
    outcome: 'no_answer',
    note: 'Left voicemail',
    staff_name: 'Sales Rep',
    created_at: twoHoursAgo,
  },
}

const listPayload: PaginatedResponse<AbandonedCart> = {
  data: [customerCart, guestCart],
  meta: { current_page: 1, last_page: 1, per_page: 15, total: 2 },
}

const detailPayload: AbandonedCartDetail = {
  id: 101,
  customer: customerCart.customer,
  item_count: 3,
  value: { amount: 45000, currency: 'AED' },
  last_activity_at: twoHoursAgo,
  created_at: twoHoursAgo,
  follow_up_count: 1,
  latest_follow_up: {
    id: 21,
    outcome: 'contacted',
    note: 'Sent payment reminder',
    staff_name: 'Sales Rep',
    created_at: twoHoursAgo,
  },
  items: [
    {
      id: 1,
      product_id: 10,
      product_handle: 'luxury-marble-tray',
      title: 'Luxury Marble Tray',
      variant_title: 'Large / White',
      image_url: '/cdn/shop/products/tray.jpg',
      quantity: 2,
      unit_price: { amount: 15000, currency: 'AED' },
      line_total: { amount: 30000, currency: 'AED' },
    },
    {
      id: 2,
      product_id: 11,
      product_handle: 'gold-incense-burner',
      title: 'Gold Incense Burner',
      variant_title: null,
      image_url: null,
      quantity: 1,
      unit_price: { amount: 15000, currency: 'AED' },
      line_total: { amount: 15000, currency: 'AED' },
    },
  ],
  follow_ups: [
    {
      id: 21,
      outcome: 'contacted',
      note: 'Sent payment reminder',
      staff_name: 'Sales Rep',
      created_at: twoHoursAgo,
    },
  ],
}

function renderAbandonedCarts(initialEntry = '/admin/abandoned-carts') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <ToastProvider>
            <Routes>
              <Route path="/admin/abandoned-carts/*" element={<AbandonedCartsPage />} />
              <Route path="/ar/admin/abandoned-carts/*" element={<AbandonedCartsPage />} />
            </Routes>
          </ToastProvider>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

describe('AbandonedCartsPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
    mockUseMe.mockReturnValue({ data: salesUser })
    mockApiGet.mockImplementation((url: string) => {
      if (url === '/admin/abandoned-carts') {
        return Promise.resolve({ data: listPayload })
      }
      if (url === '/admin/abandoned-carts/101') {
        return Promise.resolve({ data: { data: detailPayload } })
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`))
    })
    mockApiPost.mockResolvedValue({
      data: {
        data: {
          id: 99,
          outcome: 'converted',
          note: 'Placed order over phone',
          staff_name: 'Sales Rep',
          created_at: new Date().toISOString(),
        },
      },
    })
  })

  it('renders abandoned cart rows from mocked API', async () => {
    renderAbandonedCarts()

    await waitFor(() => {
      expect(screen.getByText('Layla Al Maktoum')).toBeInTheDocument()
    })

    expect(screen.getByText('layla@example.com')).toBeInTheDocument()
    expect(screen.getByText('050 123 4567')).toBeInTheDocument()
    expect(screen.getByText('Luxury Marble Tray')).toBeInTheDocument()
    expect(screen.getByText('Velvet Cushion')).toBeInTheDocument()
    expect(screen.getByText('Guest')).toBeInTheDocument()
    expect(screen.getByText('No Answer')).toBeInTheDocument()
    expect(screen.getByText(/450\.00/)).toBeInTheDocument()
  })

  it('encodes WhatsApp message with product title and store URL, and disables contact buttons for guests', async () => {
    renderAbandonedCarts()

    await waitFor(() => {
      expect(screen.getByText('Layla Al Maktoum')).toBeInTheDocument()
    })

    const rows = screen.getAllByRole('row')
    const customerRow = rows[1]
    const guestRow = rows[2]

    // Customer row has enabled WhatsApp link with UAE normalized number + encoded product name + store URL
    const waLink = within(customerRow).getByRole('link', { name: 'WhatsApp' })
    const href = waLink.getAttribute('href') ?? ''
    expect(href).toMatch(/^https:\/\/wa\.me\/971501234567\?text=/)
    const decodedMessage = decodeURIComponent(href.split('?text=')[1] ?? '')
    expect(decodedMessage).toContain('Luxury Marble Tray')
    expect(decodedMessage).toContain(window.location.origin)
    expect(waLink).toHaveAttribute('target', '_blank')

    const callLink = within(customerRow).getByRole('link', { name: 'Call' })
    expect(callLink).toHaveAttribute('href', 'tel:+971501234567')

    // Guest row has disabled WhatsApp & Call buttons with tooltip
    const disabledWa = within(guestRow).getByRole('button', { name: /WhatsApp/i })
    const disabledCall = within(guestRow).getByRole('button', { name: /Call/i })
    expect(disabledWa).toBeDisabled()
    expect(disabledCall).toBeDisabled()
    expect(disabledWa).toHaveAttribute(
      'title',
      'Unavailable for guest carts without contact details',
    )
  })

  it('encodes Arabic WhatsApp message and /ar store link when in Arabic locale', async () => {
    await i18n.changeLanguage('ar')
    renderAbandonedCarts('/ar/admin/abandoned-carts')

    await waitFor(() => {
      expect(screen.getByText('Layla Al Maktoum')).toBeInTheDocument()
    })

    const rows = screen.getAllByRole('row')
    const waLink = within(rows[1]).getByRole('link', { name: 'واتساب' })
    const href = waLink.getAttribute('href') ?? ''
    const decodedMessage = decodeURIComponent(href.split('?text=')[1] ?? '')
    expect(decodedMessage).toContain('Luxury Marble Tray')
    expect(decodedMessage).toContain(`${window.location.origin}/ar`)
  })

  it('opens follow-up dialog and posts the selected outcome and note', async () => {
    renderAbandonedCarts()

    await waitFor(() => {
      expect(screen.getByText('Layla Al Maktoum')).toBeInTheDocument()
    })

    const logButtons = screen.getAllByRole('button', { name: 'Log follow-up' })
    expect(logButtons).toHaveLength(2)

    fireEvent.click(logButtons[0])

    const dialog = screen.getByRole('dialog')
    const select = within(dialog).getByLabelText(/Outcome/i)
    const noteInput = within(dialog).getByLabelText(/Note/i)

    fireEvent.change(select, { target: { value: 'converted' } })
    fireEvent.change(noteInput, { target: { value: 'Placed order over phone' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Follow-up' }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/admin/abandoned-carts/101/follow-ups', {
        outcome: 'converted',
        note: 'Placed order over phone',
      })
    })
  })

  it('hides log follow-up button when user lacks carts.follow_up permission', async () => {
    mockUseMe.mockReturnValue({ data: viewOnlyUser })
    renderAbandonedCarts()

    await waitFor(() => {
      expect(screen.getByText('Layla Al Maktoum')).toBeInTheDocument()
    })

    expect(screen.queryByRole('button', { name: 'Log follow-up' })).not.toBeInTheDocument()
  })

  it('renders cart detail view with full items and follow-up history timeline', async () => {
    renderAbandonedCarts('/admin/abandoned-carts/101')

    await waitFor(() => {
      expect(screen.getByText('Abandoned Cart #101')).toBeInTheDocument()
    })

    expect(screen.getByText('Large / White')).toBeInTheDocument()
    expect(screen.getByText('Sent payment reminder')).toBeInTheDocument()
    expect(screen.getByText('By Sales Rep')).toBeInTheDocument()
    expect(screen.getByText(/300\.00/)).toBeInTheDocument()
  })
})
