import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import i18n from '@/i18n'
import { Header } from '@/components/layout/Header'

vi.mock('@/lib/queries/storefront', () => ({
  useMenu: vi.fn(() => ({
    data: [
      {
        title: 'New',
        url: '/collections/new-arrivals',
        children: [],
      },
      {
        title: 'Mirrors',
        url: '/collections/mirrors',
        image: { url: '/cdn/shop/collections/mirrors.jpg', alt: 'Mirrors' },
        children: [
          {
            title: 'Round Mirrors',
            url: '/collections/round-mirrors',
            children: [],
          },
          {
            title: 'Arch Mirrors',
            url: '/collections/arch-mirrors',
            children: [],
          },
        ],
      },
      {
        title: 'Sale',
        url: '/collections/sale',
        children: [],
      },
    ],
  })),
  useSettings: vi.fn(() => ({
    data: {
      brand: {
        name: 'SHAGHAF HOME',
        logo: '/cdn/shop/files/black_logo.png',
        logo_white: null,
      },
      announcement: { messages: [] },
      contact: { email: '', phone: '', whatsapp: null, address: null },
      social: {},
      text_with_icons: [],
      newsletter: { title: '', text: '' },
    },
  })),
}))

vi.mock('@/features/cart/hooks', () => ({
  useCart: vi.fn(() => ({
    data: {
      token: 'test-token',
      items: [],
      item_count: 3,
      subtotal: { amount: 0, currency: 'AED' },
    },
  })),
}))

function renderHeader(initialEntry = '/collections/all') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Header onOpenMobileMenu={vi.fn()} onOpenSearch={vi.fn()} />
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

describe('Header', () => {
  it('renders mocked main-menu items and cart count', () => {
    renderHeader()

    expect(screen.getByRole('link', { name: 'New' })).toHaveAttribute(
      'href',
      '/collections/new-arrivals',
    )
    expect(screen.getByRole('button', { name: 'Mirrors' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sale' })).toHaveAttribute(
      'href',
      '/collections/sale',
    )
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('opens mega menu children and promo image when clicking a menu item with children', () => {
    renderHeader()

    fireEvent.click(screen.getByRole('button', { name: 'Mirrors' }))

    expect(screen.getByRole('link', { name: 'Round Mirrors' })).toHaveAttribute(
      'href',
      '/collections/round-mirrors',
    )
    expect(screen.getByRole('link', { name: 'Arch Mirrors' })).toHaveAttribute(
      'href',
      '/collections/arch-mirrors',
    )
    expect(screen.getByAltText('Mirrors')).toHaveAttribute(
      'src',
      '/cdn/shop/collections/mirrors.jpg',
    )
  })

  it('prefixes menu links with /ar when rendered on an Arabic route', () => {
    renderHeader('/ar/collections/all')

    expect(screen.getByRole('link', { name: 'New' })).toHaveAttribute(
      'href',
      '/ar/collections/new-arrivals',
    )
    expect(screen.getByRole('link', { name: 'Sale' })).toHaveAttribute(
      'href',
      '/ar/collections/sale',
    )
  })
})
