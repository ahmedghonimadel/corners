import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter } from 'react-router'
import i18n from '@/i18n'
import type { HomeSection, HomeSectionType } from '@/lib/api/types'
import { useHome } from './api'
import HomePage from './HomePage'
import { HomeSectionRenderer } from './HomeSectionRenderer'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

vi.mock('./api', () => ({
  useHome: vi.fn(),
  homeKeys: { all: ['home'], detail: (locale: string) => ['home', locale] },
}))

vi.mock('@/features/cart/hooks', () => ({
  useAddToCart: vi.fn(() => ({
    mutate: vi.fn(),
    isPending: false,
  })),
}))

vi.mock('@/lib/queries/storefront', () => ({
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
  useMenu: vi.fn(() => ({ data: [] })),
}))

function renderWithProviders(ui: React.ReactElement, initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>{ui}</MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

const sampleProduct = {
  id: 101,
  handle: 'marble-tray',
  title: 'Marble Tray',
  vendor: 'Shaghaf Home',
  price: { amount: 25000, currency: 'AED' as const },
  compare_at_price: null,
  available: true,
  images: [{ url: '/cdn/shop/products/110-marble-tray-360260.jpg', alt: 'Marble Tray' }],
  rating: { average: 4.8, count: 12 },
}

const sampleCollection = {
  id: 1,
  handle: 'lighting',
  title: 'Home Lighting',
  description_html: null,
  image: { url: '/cdn/shop/files/lighting.jpg', alt: 'Lighting' },
  products_count: 18,
}

const samplePost = {
  id: 55,
  handle: 'dining-mirror-ideas',
  title: 'Small Dining Room Mirror Ideas',
  excerpt: 'Reflect light and add visual depth to your dining room.',
  image: { url: '/cdn/shop/articles/mirror.jpg', alt: 'Mirror article' },
  published_at: '2026-11-27T10:00:00Z',
  author: 'Shaghaf Editorial',
}

describe('Home section registry', () => {
  it('renders known section types and skips unknown types without crashing', () => {
    const sections: Array<Omit<HomeSection, 'type'> & { type: HomeSectionType | 'unknown_widget' }> = [
      {
        id: 1,
        type: 'slideshow',
        settings: {
          slides: [
            {
              image: '/cdn/shop/files/slide1.jpg',
              mobile_image: '/cdn/shop/files/slide1-mobile.jpg',
              heading: 'Hero Headline',
              subheading: 'Hero Subtitle',
              button_text: 'Shop Now',
              button_url: '/collections',
            },
            {
              image: '/cdn/shop/files/slide2.jpg',
              mobile_image: '/cdn/shop/files/slide2-mobile.jpg',
              heading: 'Second Slide',
              subheading: '',
              button_text: '',
              button_url: '',
            },
          ],
        },
      },
      {
        id: 2,
        type: 'collection_list',
        settings: { title: 'Shop by Category', view_all_text: 'View all', view_all_url: '/collections' },
        collections: [sampleCollection],
      },
      {
        id: 3,
        type: 'featured_collection',
        settings: { title: 'Fresh Arrivals', subheading: 'New in', collection_handle: 'new-arrivals' },
        products: [sampleProduct],
      },
      {
        id: 4,
        type: 'image_with_text',
        settings: {
          image: '/cdn/shop/files/story.jpg',
          heading: 'Curated Design',
          text: '<p>Handpicked decor pieces.</p>',
          button_text: 'Explore',
          button_url: '/collections',
          image_position: 'start',
        },
      },
      {
        id: 5,
        type: 'scrolling_text',
        settings: { items: ['FREE SHIPPING on all orders'] },
      },
      {
        id: 6,
        type: 'hot_spots',
        settings: {
          image: '/cdn/shop/files/room.png',
          heading: 'Explore the Room',
          spots: [{ x: 25, y: 50, product_handle: 'marble-tray' }],
        },
        products: [sampleProduct],
      },
      {
        id: 7,
        type: 'shop_the_look',
        settings: {
          heading: 'Tap & Shop',
          looks: [{ image: '/cdn/shop/files/look.jpg', spots: [{ x: 40, y: 60, product_handle: 'marble-tray' }] }],
        },
        products: [sampleProduct],
      },
      {
        id: 8,
        type: 'images_with_text_scrolling',
        settings: {
          items: [
            { image: '/cdn/shop/files/craft.jpg', heading: 'Crafted for You', text: 'Designed with care.' },
          ],
        },
      },
      {
        id: 9,
        type: 'revealed_image_on_scroll',
        settings: {
          image: '/cdn/shop/files/reveal.jpg',
          mobile_image: '/cdn/shop/files/reveal-mobile.jpg',
          heading: 'Every Corner Tells a Story',
        },
      },
      {
        id: 10,
        type: 'blog_posts',
        settings: { title: 'Journal', limit: 3 },
        posts: [samplePost],
      },
      {
        id: 11,
        type: 'rich_text',
        settings: {
          heading: 'Let customers speak for us',
          text: '<p>4.82 average rating</p>',
          rating_average: 4.82,
          rating_count: 131,
        },
      },
      {
        id: 99,
        type: 'unknown_widget',
        settings: { title: 'Should Not Render' },
      },
    ]

    renderWithProviders(
      <>
        {sections.map((section) => (
          <HomeSectionRenderer key={section.id} section={section as HomeSection} />
        ))}
      </>,
    )

    expect(screen.getByText('Hero Headline')).toBeInTheDocument()
    expect(screen.getByText('Shop by Category')).toBeInTheDocument()
    expect(screen.getByText('Fresh Arrivals')).toBeInTheDocument()
    expect(screen.getByText('Curated Design')).toBeInTheDocument()
    expect(screen.getAllByText('FREE SHIPPING on all orders').length).toBeGreaterThan(0)
    expect(screen.getByText('Explore the Room')).toBeInTheDocument()
    expect(screen.getByText('Tap & Shop')).toBeInTheDocument()
    expect(screen.getAllByText('Crafted for You').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Every Corner Tells a Story').length).toBeGreaterThan(0)
    expect(screen.getByText('Journal')).toBeInTheDocument()
    expect(screen.getByText('Let customers speak for us')).toBeInTheDocument()
    expect(screen.queryByText('Should Not Render')).not.toBeInTheDocument()

    // First slide images use eager + high fetchPriority; second slide images are lazy
    const heroImgs = screen.getAllByAltText('Hero Headline')
    expect(heroImgs[0]).toHaveAttribute('loading', 'eager')
    expect(heroImgs[0]).toHaveAttribute('fetchpriority', 'high')

    const secondImgs = screen.getAllByAltText('Second Slide')
    expect(secondImgs[0]).toHaveAttribute('loading', 'lazy')
  })

  it('toggles FAQ accordion items open and closed', () => {
    const faqSection: HomeSection = {
      id: 22,
      type: 'faq',
      settings: {
        title: 'Most Asked Questions',
        items: [
          {
            question: 'Do you offer free delivery?',
            answer: 'Yes, we offer free delivery all over UAE.',
          },
          {
            question: 'Do you offer COD?',
            answer: 'Absolutely, cash on delivery is available.',
          },
        ],
      },
    }

    renderWithProviders(<HomeSectionRenderer section={faqSection} />)

    const firstToggle = screen.getByRole('button', {
      name: /Do you offer free delivery\?/i,
    })
    expect(firstToggle).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByText('Yes, we offer free delivery all over UAE.'),
    ).not.toBeInTheDocument()

    fireEvent.click(firstToggle)
    expect(firstToggle).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByText('Yes, we offer free delivery all over UAE.'),
    ).toBeInTheDocument()

    fireEvent.click(firstToggle)
    expect(firstToggle).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByText('Yes, we offer free delivery all over UAE.'),
    ).not.toBeInTheDocument()
  })

  it('toggles HotSpots popover on click and closes on Escape', () => {
    const hotSpotsSection: HomeSection = {
      id: 7,
      type: 'hot_spots',
      settings: {
        image: '/cdn/shop/files/room.png',
        spots: [
          {
            x: 20,
            y: 45,
            product_handle: null,
            title: 'Verde Side Table',
            text: 'A sleek green accent table.',
          },
        ],
      },
    }

    renderWithProviders(<HomeSectionRenderer section={hotSpotsSection} />)

    const dot = screen.getByRole('button', { name: 'Verde Side Table' })
    expect(dot).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(dot)
    expect(dot).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByText('A sleek green accent table.').length).toBeGreaterThan(0)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(dot).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders loading skeleton while fetching home sections', () => {
    vi.mocked(useHome).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useHome>)

    const { container } = renderWithProviders(<HomePage />)
    expect(container.querySelector('[aria-busy="true"]')).toBeInTheDocument()
  })

  it('renders sections from useHome and skips unknown types', () => {
    vi.mocked(useHome).mockReturnValue({
      data: [
        {
          id: 1,
          type: 'scrolling_text',
          settings: { items: ['FREE SHIPPING on all orders'] },
        },
        {
          id: 2,
          type: 'mystery_section' as HomeSectionType,
          settings: { heading: 'Hidden Unknown' },
        },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useHome>)

    renderWithProviders(<HomePage />)

    expect(screen.getAllByText('FREE SHIPPING on all orders').length).toBeGreaterThan(0)
    expect(screen.queryByText('Hidden Unknown')).not.toBeInTheDocument()
  })
})
