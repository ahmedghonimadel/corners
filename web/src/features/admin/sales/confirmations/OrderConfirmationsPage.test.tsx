import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import type { OrderConfirmationRow } from '../../api/salesConfirmations'
import { ToastProvider } from '../../components/ToastContext'
import OrderConfirmationsPage from '../../pages/OrderConfirmationsPage'

const mockUseOrderConfirmationsQuery = vi.fn()
const mockMutateAsync = vi.fn()

vi.mock('../../api/salesConfirmations', async () => {
  const actual =
    await vi.importActual<typeof import('../../api/salesConfirmations')>(
      '../../api/salesConfirmations',
    )
  return {
    ...actual,
    useOrderConfirmationsQuery: (filters: unknown) => mockUseOrderConfirmationsQuery(filters),
    useLogContactAttempt: () => ({
      isPending: false,
      mutateAsync: mockMutateAsync,
    }),
  }
})

const sampleRows: OrderConfirmationRow[] = [
  {
    id: 101,
    number: 'SH-100042',
    status: 'pending',
    customer_name: 'Noura Al Maktoum',
    email: 'noura@example.com',
    phone: '0501234567',
    emirate: 'Dubai',
    city: 'Dubai',
    total: { amount: 47000, currency: 'AED' },
    item_count: 3,
    created_at: '2026-11-28T09:00:00Z',
    age_hours: 30,
    attempts_count: 1,
    latest_attempt: {
      id: 9,
      channel: 'call',
      outcome: 'no_answer',
      note: 'No reply on first ring',
      callback_at: null,
      staff_name: 'Salma Sales',
      created_at: '2026-11-29T10:00:00Z',
    },
  },
  {
    id: 102,
    number: 'SH-100043',
    status: 'pending',
    customer_name: 'Tariq Saeed',
    email: 'tariq@example.com',
    phone: '+971529876543',
    emirate: 'Abu Dhabi',
    city: 'Al Ain',
    total: { amount: 82000, currency: 'AED' },
    item_count: 2,
    created_at: '2026-11-30T06:00:00Z',
    age_hours: 3,
    attempts_count: 0,
    latest_attempt: null,
  },
]

function renderQueue(initialEntry = '/admin/order-confirmations') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <ToastProvider>
            <Routes>
              <Route path="/admin/order-confirmations" element={<OrderConfirmationsPage />} />
              <Route path="/ar/admin/order-confirmations" element={<OrderConfirmationsPage />} />
              <Route path="/admin/orders/:id" element={<div>Order detail</div>} />
            </Routes>
          </ToastProvider>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

describe('OrderConfirmationsPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
    mockMutateAsync.mockResolvedValue({ ...sampleRows[0], status: 'confirmed' })
    mockUseOrderConfirmationsQuery.mockReturnValue({
      isLoading: false,
      data: {
        data: sampleRows,
        meta: { current_page: 1, last_page: 1, per_page: 15, total: 2 },
      },
    })
  })

  it('renders mocked queue rows with customer, emirate, age >24h highlight, attempts, and WhatsApp link including order number', () => {
    renderQueue()

    expect(screen.getByText('SH-100042')).toBeInTheDocument()
    expect(screen.getByText('Noura Al Maktoum')).toBeInTheDocument()
    expect(screen.getByText('Dubai')).toBeInTheDocument()
    expect(screen.getByText('>24h')).toBeInTheDocument()
    expect(screen.getByText('SH-100043')).toBeInTheDocument()
    expect(screen.getByText('Abu Dhabi — Al Ain')).toBeInTheDocument()
    expect(screen.getByText('Never contacted')).toBeInTheDocument()

    const waLinks = screen.getAllByRole('link', { name: 'WhatsApp' })
    expect(waLinks).toHaveLength(2)
    const firstHref = waLinks[0].getAttribute('href') ?? ''
    expect(firstHref).toContain('https://wa.me/971501234567?text=')
    expect(decodeURIComponent(firstHref)).toContain('SH-100042')

    const callLinks = screen.getAllByRole('link', { name: 'Call' })
    expect(callLinks[0]).toHaveAttribute('href', 'tel:+971501234567')
  })

  it('requires callback_at when outcome is callback_requested before submitting', async () => {
    renderQueue()

    const logButtons = screen.getAllByRole('button', { name: 'Log Result' })
    fireEvent.click(logButtons[0])

    expect(screen.getByRole('dialog')).toBeInTheDocument()

    const outcomeSelect = screen.getByLabelText('Outcome')
    fireEvent.change(outcomeSelect, { target: { value: 'callback_requested' } })

    const callbackInput = screen.getByLabelText(/Callback Date & Time/)
    expect(callbackInput).toBeRequired()

    // Submit without filling callback_at -> blocked with validation error
    fireEvent.click(screen.getByRole('button', { name: 'Save Result' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Please choose a callback date and time.',
      )
    })
    expect(mockMutateAsync).not.toHaveBeenCalled()

    // Fill a future datetime -> submits successfully
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000)
    const localIso = new Date(futureDate.getTime() - futureDate.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16)
    fireEvent.change(callbackInput, { target: { value: localIso } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Result' }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: 101,
          channel: 'call',
          outcome: 'callback_requested',
          callback_at: expect.any(String),
        }),
      )
    })
  })

  it('posts the right payload when clicking quick Confirmed button', async () => {
    renderQueue()

    const confirmButtons = screen.getAllByRole('button', { name: 'Confirmed' })
    fireEvent.click(confirmButtons[0])

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        orderId: 101,
        channel: 'call',
        outcome: 'confirmed',
      })
    })
  })

  it('opens cancel confirm dialog, requires reason note, and posts cancelled payload', async () => {
    renderQueue()

    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel Order' })
    fireEvent.click(cancelButtons[0])

    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Cancellation' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('A cancellation reason is required.')
    })
    expect(mockMutateAsync).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/Cancellation Reason/), {
      target: { value: 'Customer unreachable after 3 attempts' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Cancellation' }))

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        orderId: 101,
        channel: 'call',
        outcome: 'cancelled',
        note: 'Customer unreachable after 3 attempts',
      })
    })
  })

  it('switches filter chips and passes corresponding query params', async () => {
    renderQueue()

    fireEvent.click(screen.getByRole('button', { name: 'Never Contacted' }))
    await waitFor(() => {
      expect(mockUseOrderConfirmationsQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ outcome: 'none', due: undefined, page: 1 }),
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Callbacks Due' }))
    await waitFor(() => {
      expect(mockUseOrderConfirmationsQuery).toHaveBeenLastCalledWith(
        expect.objectContaining({ outcome: undefined, due: 'callbacks_due', page: 1 }),
      )
    })
  })

  it('builds localized Arabic WhatsApp message when language is ar', async () => {
    await i18n.changeLanguage('ar')
    renderQueue('/ar/admin/order-confirmations')

    const waLinks = screen.getAllByRole('link', { name: 'واتساب' })
    const decoded = decodeURIComponent(waLinks[0].getAttribute('href') ?? '')
    expect(decoded).toContain('SH-100042')
    expect(decoded).toContain('شغف هوم')
  })
})
