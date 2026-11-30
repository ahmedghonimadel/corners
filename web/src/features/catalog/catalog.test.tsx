import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/i18n'
import { api } from '@/lib/api/client'
import type { CollectionWithProducts, Product } from '@/lib/api/types'
import { cartDrawerStore } from '@/components/layout/cart-drawer-store'
import CollectionPage from './CollectionPage'
import CollectionsPage from './CollectionsPage'
import ProductPage from './ProductPage'
import SearchPage from './SearchPage'

vi.mock('@/lib/api/client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  ensureCsrf: vi.fn().mockResolvedValue(undefined),
}))

function LocationProbe() {
  const location = useLocation()
  return <div data-testid="location-search">{location.search}</div>
}

function renderCatalogRoute(
  initialEntry: string,
  routePath: string,
  element: React.ReactNode,
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route
              path={routePath}
              element={
                <>
                  {element}
                  <LocationProbe />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

const sampleCollection: CollectionWithProducts = {
  id: 1,
  handle: 'lighting',
  title: 'Lighting',
  description_html: '<p>Modern UAE lighting.</p>',
  image: null,
  products_count: 1,
  products: {
    data: [
      {
        id: 10,
        handle: 'brass-pendant',
        title: 'Brass Pendant',
        vendor: 'SHAGHAF HOME',
        price: { amount: 26000, currency: 'AED' },
        compare_at_price: null,
        available: true,
        images: [{ url: '/cdn/shop/files/lamp.jpg', alt: 'Brass Pendant' }],
        rating: { average: 4.5, count: 2 },
      },
    ],
    meta: {
      current_page: 1,
      last_page: 2,
      per_page: 24,
      total: 25,
    },
  },
}

const sampleProduct: Product = {
  id: 10,
  handle: 'brass-pendant',
  title: 'Brass Pendant Light',
  vendor: 'SHAGHAF HOME',
  product_type: 'Pendant Light',
  price: { amount: 26000, currency: 'AED' },
  compare_at_price: { amount: 32000, currency: 'AED' },
  available: true,
  description_html: '<p>Handcrafted finish.</p><script>window.__xss=1</script>',
  tags: ['lighting'],
  images: [
    { url: '/cdn/shop/files/lamp-1.jpg', alt: 'Front view' },
    { url: '/cdn/shop/files/lamp-2.jpg', alt: 'Side view' },
  ],
  variants: [
    {
      id: 201,
      title: 'Navy',
      sku: 'LMP-NAVY',
      price: { amount: 26000, currency: 'AED' },
      compare_at_price: { amount: 32000, currency: 'AED' },
      available: true,
      options: { Finish: 'Navy' },
    },
    {
      id: 202,
      title: 'Gold',
      sku: 'LMP-GOLD',
      price: { amount: 34000, currency: 'AED' },
      compare_at_price: null,
      available: true,
      options: { Finish: 'Gold' },
    },
  ],
  collections: [{ handle: 'lighting', title: 'Lighting' }],
  related: [],
  rating: { average: 4.5, count: 2 },
}

describe('Catalog feature', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    cartDrawerStore.close()
  })

  it('syncs sort and filters (including product_type) with URL search params on CollectionPage', async () => {
    vi.mocked(api.get).mockImplementation((url) => {
      if (url === '/settings') {
        return Promise.resolve({
          data: { data: { brand: { name: 'SHAGHAF HOME', logo: '', logo_white: null } } },
        })
      }
      if (url === '/collections/lighting') {
        return Promise.resolve({ data: { data: sampleCollection } })
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`))
    })

    renderCatalogRoute(
      '/collections/lighting?sort=price-asc&availability=in&price_min=100&price_max=500&product_type=Chandelier&page=2',
      '/collections/:handle',
      <CollectionPage />,
    )

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/collections/lighting',
        expect.objectContaining({
          params: {
            sort: 'price-asc',
            page: 2,
            per_page: 24,
            'filter[availability]': 'in',
            'filter[price_min]': 10000,
            'filter[price_max]': 50000,
            'filter[product_type]': 'Chandelier',
          },
        }),
      )
    })

    expect(await screen.findByText('Brass Pendant')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Lighting' })).toHaveClass('h3')

    // Change sort select -> updates URL and resets page to 1
    const sortSelect = screen.getByLabelText('Sort by')
    fireEvent.change(sortSelect, { target: { value: 'price-desc' } })

    await waitFor(() => {
      const search = screen.getByTestId('location-search').textContent ?? ''
      expect(search).toContain('sort=price-desc')
      expect(search).not.toContain('page=2')
    })

    // Toggle product type checkbox in desktop sidebar -> updates URL & API param
    fireEvent.click(screen.getByLabelText('ceiling light'))
    await waitFor(() => {
      const search = screen.getByTestId('location-search').textContent ?? ''
      expect(search).toContain('product_type=Chandelier%2Cceiling+light')
    })

    // Open mobile filter drawer and apply new filters
    fireEvent.click(screen.getByRole('button', { name: /Filter and sort/i }))
    const dialog = screen.getByRole('dialog')
    const drawerInStockSwitch = dialog.querySelector('input[role="switch"]') as HTMLInputElement
    fireEvent.click(drawerInStockSwitch) // turns off 'in'
    const drawerFromInputs = screen.getAllByLabelText(/From \(AED\)/i)
    const drawerToInputs = screen.getAllByLabelText(/To \(AED\)/i)
    fireEvent.change(drawerFromInputs[drawerFromInputs.length - 1], {
      target: { value: '200' },
    })
    fireEvent.change(drawerToInputs[drawerToInputs.length - 1], {
      target: { value: '900' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))

    await waitFor(() => {
      const search = screen.getByTestId('location-search').textContent ?? ''
      expect(search).not.toContain('availability=')
      expect(search).toContain('price_min=200')
      expect(search).toContain('price_max=900')
    })

    // Clear all filters
    const clearButtons = screen.getAllByRole('button', { name: 'Clear all' })
    fireEvent.click(clearButtons[0])
    await waitFor(() => {
      const search = screen.getByTestId('location-search').textContent ?? ''
      expect(search).not.toContain('availability=')
      expect(search).not.toContain('price_min=')
      expect(search).not.toContain('price_max=')
      expect(search).not.toContain('product_type=')
    })
  })

  it('updates price, save badge, and SKU when selecting a variant on ProductPage and adds selected variant to cart', async () => {
    vi.mocked(api.get).mockImplementation((url) => {
      if (url === '/settings') {
        return Promise.resolve({
          data: { data: { brand: { name: 'SHAGHAF HOME', logo: '', logo_white: null } } },
        })
      }
      if (url === '/products/brass-pendant') {
        return Promise.resolve({ data: { data: sampleProduct } })
      }
      if (url === '/products/brass-pendant/reviews') {
        return Promise.resolve({
          data: {
            data: [],
            meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
          },
        })
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`))
    })

    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        data: {
          token: 'cart-tok',
          items: [],
          item_count: 1,
          subtotal: { amount: 34000, currency: 'AED' },
        },
      },
    })

    const { container } = renderCatalogRoute(
      '/products/brass-pendant',
      '/products/:handle',
      <ProductPage />,
    )

    expect(
      await screen.findByRole('heading', { name: 'Brass Pendant Light' }),
    ).toBeInTheDocument()
    // Sanitized description stripped script
    expect(screen.getByText('Handcrafted finish.')).toBeInTheDocument()
    expect(container.querySelector('script')).toBeNull()

    // Initial variant Navy -> 260.00 AED & Save 19%
    expect(screen.getByText('260.00')).toBeInTheDocument()
    expect(screen.getByText('Save 19%')).toBeInTheDocument()
    expect(screen.getByText('LMP-NAVY')).toBeInTheDocument()

    // Select Gold variant -> 340.00 AED, no Save badge, updated SKU
    fireEvent.click(screen.getByRole('button', { name: 'Gold' }))

    expect(screen.getByText('340.00')).toBeInTheDocument()
    expect(screen.queryByText('Save 19%')).not.toBeInTheDocument()
    expect(screen.getByText('LMP-GOLD')).toBeInTheDocument()

    // Add to cart -> sends variant_id: 202 and opens cart drawer
    fireEvent.click(screen.getByRole('button', { name: 'Add to cart' }))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/cart/items', {
        product_id: 10,
        variant_id: 202,
        quantity: 1,
      })
      expect(cartDrawerStore.getSnapshot().isOpen).toBe(true)
    })
  })

  it('validates the review form before submitting and posts valid reviews', async () => {
    vi.mocked(api.get).mockImplementation((url) => {
      if (url === '/settings') {
        return Promise.resolve({
          data: { data: { brand: { name: 'SHAGHAF HOME', logo: '', logo_white: null } } },
        })
      }
      if (url === '/products/brass-pendant') {
        return Promise.resolve({ data: { data: sampleProduct } })
      }
      if (url === '/products/brass-pendant/reviews') {
        return Promise.resolve({
          data: {
            data: [],
            meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
          },
        })
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`))
    })

    vi.mocked(api.post).mockResolvedValueOnce({
      data: {
        data: {
          id: 1,
          author_name: 'Amina',
          rating: 5,
          title: 'Beautiful light',
          body: 'Looks amazing over our dining table.',
          created_at: '2026-11-30T08:00:00Z',
        },
      },
    })

    renderCatalogRoute(
      '/products/brass-pendant',
      '/products/:handle',
      <ProductPage />,
    )

    expect(
      await screen.findByRole('heading', { name: 'Brass Pendant Light' }),
    ).toBeInTheDocument()

    // Open review form
    fireEvent.click(screen.getByRole('button', { name: 'Write a review' }))

    // Honeypot field is not exposed to the accessibility tree
    expect(
      screen.queryByRole('textbox', { name: /website|leave this field/i }),
    ).toBeNull()

    // Submit empty form -> shows required validation errors
    fireEvent.click(screen.getByRole('button', { name: 'Submit Review' }))

    expect(
      await screen.findByText('Please select a rating between 1 and 5 stars.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Display name is required.')).toBeInTheDocument()
    expect(screen.getByText('Review content is required.')).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()

    // Fill invalid short body -> shows min length error
    fireEvent.click(screen.getByRole('radio', { name: '5 star' }))
    fireEvent.change(screen.getByLabelText('Display name'), {
      target: { value: 'Amina' },
    })
    fireEvent.change(screen.getByLabelText('Review content'), {
      target: { value: 'Too short' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit Review' }))

    expect(
      await screen.findByText('Review content must be at least 10 characters.'),
    ).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()

    // Fill valid body -> submits successfully
    fireEvent.change(screen.getByLabelText('Review title'), {
      target: { value: 'Beautiful light' },
    })
    fireEvent.change(screen.getByLabelText('Review content'), {
      target: { value: 'Looks amazing over our dining table.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit Review' }))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/products/brass-pendant/reviews', {
        rating: 5,
        author_name: 'Amina',
        title: 'Beautiful light',
        body: 'Looks amazing over our dining table.',
        website: '',
      })
    })

    expect(
      await screen.findByText(
        'Thank you! Your review has been submitted and will appear once approved.',
      ),
    ).toBeInTheDocument()
  })

  it('renders search results for products, collections, and pages on SearchPage', async () => {
    vi.mocked(api.get).mockImplementation((url) => {
      if (url === '/settings') {
        return Promise.resolve({
          data: { data: { brand: { name: 'SHAGHAF HOME', logo: '', logo_white: null } } },
        })
      }
      if (url === '/search') {
        return Promise.resolve({
          data: {
            data: {
              products: sampleCollection.products,
              collections: [
                {
                  id: 1,
                  handle: 'lighting',
                  title: 'Lighting',
                  description_html: null,
                  image: null,
                  products_count: 10,
                },
              ],
              pages: [{ handle: 'about-shaghaf-home', title: 'About Shaghaf Home' }],
            },
          },
        })
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`))
    })

    renderCatalogRoute('/search?q=lamp', '/search', <SearchPage />)

    expect(await screen.findByText('Brass Pendant')).toBeInTheDocument()
    expect(screen.getByText('Lighting')).toBeInTheDocument()
    expect(screen.getByText('About Shaghaf Home')).toBeInTheDocument()
  })

  it('merges collections and pages from /search/suggest when /search returns paginated products and syncs pagination to URL', async () => {
    vi.mocked(api.get).mockImplementation((url, config) => {
      if (url === '/settings') {
        return Promise.resolve({
          data: { data: { brand: { name: 'SHAGHAF HOME', logo: '', logo_white: null } } },
        })
      }
      if (url === '/search') {
        const params = config?.params as { page?: number } | undefined
        return Promise.resolve({
          data: {
            data: sampleCollection.products.data,
            meta: {
              current_page: Number(params?.page ?? 1),
              last_page: 2,
              per_page: 24,
              total: 25,
            },
          },
        })
      }
      if (url === '/search/suggest') {
        return Promise.resolve({
          data: {
            data: {
              products: [],
              collections: [
                {
                  id: 1,
                  handle: 'lighting',
                  title: 'Lighting',
                  description_html: null,
                  image: null,
                  products_count: 10,
                },
              ],
              pages: [{ handle: 'shipping-delivery', title: 'Shipping & Delivery' }],
            },
          },
        })
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`))
    })

    renderCatalogRoute('/search?q=brass', '/search', <SearchPage />)

    expect(await screen.findByText('Brass Pendant')).toBeInTheDocument()
    expect(screen.getByText('Lighting')).toBeInTheDocument()
    expect(screen.getByText('Shipping & Delivery')).toBeInTheDocument()

    // Navigate to page 2 -> updates URL search params and fetches page 2
    fireEvent.click(screen.getByRole('button', { name: 'Page 2' }))
    await waitFor(() => {
      expect(screen.getByTestId('location-search').textContent).toBe('?q=brass&page=2')
      expect(api.get).toHaveBeenCalledWith(
        '/search',
        expect.objectContaining({ params: { q: 'brass', page: 2 } }),
      )
    })
  })

  it('renders 3-column desktop grid with sidebar filters on CollectionPage and opens lightbox on ProductPage', async () => {
    vi.mocked(api.get).mockImplementation((url) => {
      if (url === '/settings') {
        return Promise.resolve({
          data: { data: { brand: { name: 'SHAGHAF HOME', logo: '', logo_white: null } } },
        })
      }
      if (url === '/collections/lighting') {
        return Promise.resolve({ data: { data: sampleCollection } })
      }
      if (url === '/products/brass-pendant') {
        return Promise.resolve({ data: { data: sampleProduct } })
      }
      if (url === '/products/brass-pendant/reviews') {
        return Promise.resolve({
          data: {
            data: [],
            meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
          },
        })
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`))
    })

    const { container: collectionContainer, unmount } = renderCatalogRoute(
      '/collections/lighting',
      '/collections/:handle',
      <CollectionPage />,
    )

    expect(await screen.findByText('Brass Pendant')).toBeInTheDocument()
    const grid = collectionContainer.querySelector('.product-list')
    expect(grid).toHaveClass('min-[1200px]:!grid-cols-3')
    expect(screen.getByRole('complementary', { name: 'Filters' })).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'In stock only' })).toBeInTheDocument()

    unmount()

    renderCatalogRoute('/products/brass-pendant', '/products/:handle', <ProductPage />)
    expect(
      await screen.findByRole('heading', { name: 'Brass Pendant Light' }),
    ).toBeInTheDocument()

    // Switch gallery thumbnail and open zoom lightbox
    fireEvent.click(screen.getByRole('button', { name: 'View image 2' }))
    const zoomButtons = screen.getAllByRole('button', { name: 'Zoom image' })
    fireEvent.click(zoomButtons[0])
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('2 / 2')).toBeInTheDocument()
  })

  it('renders collections list on CollectionsPage', async () => {
    vi.mocked(api.get).mockImplementation((url) => {
      if (url === '/settings') {
        return Promise.resolve({
          data: { data: { brand: { name: 'SHAGHAF HOME', logo: '', logo_white: null } } },
        })
      }
      if (url === '/collections') {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 1,
                handle: 'lighting',
                title: 'Lighting',
                description_html: null,
                image: { url: '/cdn/shop/collections/lighting.jpg', alt: 'Lighting' },
                products_count: 12,
              },
            ],
          },
        })
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`))
    })

    renderCatalogRoute('/collections', '/collections', <CollectionsPage />)

    expect(await screen.findByRole('heading', { name: 'All collections' })).toBeInTheDocument()
    expect(await screen.findByText('Lighting')).toBeInTheDocument()
    expect(screen.getByText('12 products')).toBeInTheDocument()
  })
})
