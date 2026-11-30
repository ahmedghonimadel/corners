import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/i18n'
import type { Cart, Order } from '@/lib/api/types'
import { api } from '@/lib/api/client'
import CheckoutPage from './CheckoutPage'
import ThankYouPage from './ThankYouPage'

vi.mock('@/lib/api/client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  ensureCsrf: vi.fn().mockResolvedValue(undefined),
}))

const sampleCart: Cart = {
  token: 'tok-checkout',
  items: [
    {
      id: 1,
      product: {
        id: 5,
        handle: 'ceramic-vase',
        title: 'Ceramic Vase',
        vendor: null,
        price: { amount: 25000, currency: 'AED' },
        compare_at_price: null,
        available: true,
        images: [],
        rating: { average: 5, count: 1 },
      },
      variant: null,
      quantity: 1,
      unit_price: { amount: 25000, currency: 'AED' },
      line_total: { amount: 25000, currency: 'AED' },
    },
  ],
  item_count: 1,
  subtotal: { amount: 25000, currency: 'AED' },
}

function renderCheckout() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={['/checkout']}>
          <Routes>
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/checkout/thank-you/:number" element={<ThankYouPage />} />
          </Routes>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

describe('CheckoutPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.sessionStorage.clear()
    vi.mocked(api.get).mockImplementation((url) => {
      if (url === '/cart') return Promise.resolve({ data: { data: sampleCart } })
      return Promise.reject({ response: { status: 401 } })
    })
  })

  it('shows client-side validation errors when required fields are missing', async () => {
    renderCheckout()

    await waitFor(() => {
      expect(screen.getByText('Ceramic Vase')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /Place order/i }))

    expect(await screen.findByText('Please enter a valid email address.')).toBeInTheDocument()
    expect(screen.getByText('Please enter your phone number.')).toBeInTheDocument()
    expect(screen.getByText('Please enter your full name.')).toBeInTheDocument()
    expect(screen.getByText('Please select an emirate.')).toBeInTheDocument()
    expect(screen.getByText('Please enter your city or area.')).toBeInTheDocument()
    expect(screen.getByText('Please enter your street address.')).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()
  })

  it('displays server 422 field errors and includes UAE emirates select & honeypot', async () => {
    vi.mocked(api.post).mockRejectedValueOnce({
      response: {
        status: 422,
        data: {
          message: 'The given data was invalid.',
          errors: {
            phone: ['The phone number format is invalid.'],
            'shipping_address.emirate': ['Selected emirate is invalid.'],
          },
        },
      },
    })

    renderCheckout()
    await waitFor(() => expect(screen.getByLabelText(/Emirate/i)).toBeInTheDocument())

    const honeypot = document.querySelector('input[name="website"]')
    expect(honeypot).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: /website|leave this field/i }),
    ).toBeNull()

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'sara@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/Phone number/i), {
      target: { value: '123' },
    })
    fireEvent.change(screen.getByLabelText(/Full name/i), {
      target: { value: 'Sara Ali' },
    })
    fireEvent.change(screen.getByLabelText(/Emirate/i), {
      target: { value: 'Dubai' },
    })
    fireEvent.change(screen.getByLabelText(/City/i), {
      target: { value: 'Jumeirah' },
    })
    fireEvent.change(screen.getByLabelText(/Street address/i), {
      target: { value: 'Villa 12' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Place order/i }))

    expect(await screen.findByText('The phone number format is invalid.')).toBeInTheDocument()
    expect(screen.getByText('Selected emirate is invalid.')).toBeInTheDocument()
  })

  it('submits COD checkout and navigates to ThankYouPage', async () => {
    const order: Order = {
      number: 'SH-100042',
      status: 'pending',
      payment_method: 'cod',
      email: 'sara@example.com',
      phone: '+971501234567',
      items: [
        {
          title: 'Ceramic Vase',
          variant_title: null,
          quantity: 1,
          unit_price: { amount: 25000, currency: 'AED' },
          line_total: { amount: 25000, currency: 'AED' },
        },
      ],
      subtotal: { amount: 25000, currency: 'AED' },
      shipping: { amount: 3000, currency: 'AED' },
      total: { amount: 28000, currency: 'AED' },
      shipping_address: {
        full_name: 'Sara Ali',
        emirate: 'Dubai',
        city: 'Jumeirah',
        address_line1: 'Villa 12',
      },
      created_at: '2026-11-30T10:00:00Z',
    }

    vi.mocked(api.post).mockResolvedValueOnce({ data: { data: order } })

    renderCheckout()
    await waitFor(() => expect(screen.getByLabelText(/Email address/i)).toBeInTheDocument())

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'sara@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/Phone number/i), {
      target: { value: '+971501234567' },
    })
    fireEvent.change(screen.getByLabelText(/Full name/i), {
      target: { value: 'Sara Ali' },
    })
    fireEvent.change(screen.getByLabelText(/Emirate/i), {
      target: { value: 'Dubai' },
    })
    fireEvent.change(screen.getByLabelText(/City/i), {
      target: { value: 'Jumeirah' },
    })
    fireEvent.change(screen.getByLabelText(/Street address/i), {
      target: { value: 'Villa 12' },
    })

    fireEvent.click(screen.getByRole('button', { name: /Place order/i }))

    expect(await screen.findByText(/Thank you for your order!/i)).toBeInTheDocument()
    expect(screen.getByText(/SH-100042/)).toBeInTheDocument()
  })
})
