import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/i18n'
import { api } from '@/lib/api/client'
import StaticPage from './StaticPage'
import ContactPage from './ContactPage'

vi.mock('@/lib/api/client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
  ensureCsrf: vi.fn().mockResolvedValue(undefined),
}))

function renderWithRouter(initialPath: string, element: React.ReactNode, routePath: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path={routePath} element={element} />
          </Routes>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

describe('content pages and forms', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sanitizes HTML and renders the complaint form for have-a-complaint handle', async () => {
    vi.mocked(api.get).mockImplementation((url) => {
      if (url === '/settings') {
        return Promise.resolve({ data: { data: { brand: { name: 'SHAGHAF HOME' } } } })
      }
      return Promise.resolve({
        data: {
          data: {
            handle: 'have-a-complaint',
            title: 'Have a complaint?',
            body_html: '<p>We are here to help.</p><script>window.__xss = true</script>',
            seo: { title: null, description: null },
          },
        },
      })
    })

    const { container } = renderWithRouter(
      '/pages/have-a-complaint',
      <StaticPage />,
      '/pages/:handle',
    )

    expect(await screen.findByText('Have a complaint?')).toBeInTheDocument()
    expect(screen.getByText('We are here to help.')).toBeInTheDocument()
    expect(container.querySelector('script')).toBeNull()
    expect(screen.getByText('Submit a complaint')).toBeInTheDocument()
    expect(container.querySelector('input[name="website"]')).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: /website|leave this field/i }),
    ).not.toBeInTheDocument()
  })

  it('submits ContactPage form to /forms/contact with honeypot field', async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: {
        data: {
          brand: { name: 'SHAGHAF HOME', logo: '', logo_white: null },
          announcement: { messages: [] },
          contact: {
            email: 'sales@shaghafhome.com',
            phone: '+971500000000',
            whatsapp: null,
            address: 'Dubai, UAE',
          },
          social: {},
          text_with_icons: [],
          newsletter: { title: '', text: '' },
        },
      },
    })
    vi.mocked(api.post).mockResolvedValueOnce({ data: { message: 'Received' } })

    const { container } = renderWithRouter('/pages/contact', <ContactPage />, '/pages/contact')

    expect(await screen.findByText('sales@shaghafhome.com')).toBeInTheDocument()
    expect(container.querySelector('input[name="website"]')).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: /website|leave this field/i }),
    ).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Name/i), { target: { value: 'Omar' } })
    fireEvent.change(screen.getByLabelText(/E-mail/i), { target: { value: 'omar@example.com' } })
    fireEvent.change(screen.getByLabelText(/Message/i), { target: { value: 'Hello there' } })
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }))

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/forms/contact',
        expect.objectContaining({
          name: 'Omar',
          email: 'omar@example.com',
          message: 'Hello there',
          website: '',
        }),
      )
    })

    expect(
      await screen.findByText(/Thank you for contacting us/i),
    ).toBeInTheDocument()
  })

  it('renders careers and influencer forms in StaticPage by handle', async () => {
    vi.mocked(api.get).mockImplementation((url) => {
      if (url === '/settings') {
        return Promise.resolve({ data: { data: { brand: { name: 'SHAGHAF HOME' } } } })
      }
      if (url === '/pages/careers') {
        return Promise.resolve({
          data: {
            data: {
              handle: 'careers',
              title: 'Careers',
              body_html: '<p>Join our team.</p>',
              seo: { title: null, description: null },
            },
          },
        })
      }
      return Promise.resolve({
        data: {
          data: {
            handle: 'influencers-collaborations',
            title: 'Influencers & Collaborations',
            body_html: '<p>Partner with us.</p>',
            seo: { title: null, description: null },
          },
        },
      })
    })

    const { unmount } = renderWithRouter('/pages/careers', <StaticPage />, '/pages/:handle')
    expect(await screen.findByText('Apply for a role')).toBeInTheDocument()
    expect(document.querySelector('input[name="website"]')).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: /website|leave this field/i }),
    ).not.toBeInTheDocument()
    unmount()

    renderWithRouter('/pages/influencers-collaborations', <StaticPage />, '/pages/:handle')
    expect(await screen.findByText('Collaboration inquiry')).toBeInTheDocument()
    expect(document.querySelector('input[name="website"]')).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: /website|leave this field/i }),
    ).not.toBeInTheDocument()
  })
})
