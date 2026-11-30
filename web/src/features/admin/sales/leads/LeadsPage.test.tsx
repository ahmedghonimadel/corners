import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/i18n'
import type { User } from '@/lib/api/types'
import type { Lead, LeadAssignee, LeadDetail, LeadSummary } from '../../api/salesLeads'
import { ToastProvider } from '../../components/ToastContext'
import FormSubmissionsPage from '../../pages/FormSubmissionsPage'
import LeadsPage from '../../pages/LeadsPage'
import type { AdminFormSubmission, PaginatedResponse } from '../../types'

const mockUseMe = vi.fn()
const mockApiGet = vi.fn()
const mockApiPost = vi.fn()
const mockApiPatch = vi.fn()
const mockApiDelete = vi.fn()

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
      patch: (...args: unknown[]) => mockApiPatch(...args),
      delete: (...args: unknown[]) => mockApiDelete(...args),
    },
  }
})

const adminUser: User = {
  id: 1,
  name: 'Admin User',
  email: 'admin@shaghaf.test',
  phone: null,
  roles: ['admin'],
  permissions: [
    'dashboard.view',
    'leads.view',
    'leads.create',
    'leads.update',
    'leads.assign',
    'leads.delete',
    'forms.view',
    'forms.update',
  ],
}

const salesRepUser: User = {
  id: 3,
  name: 'Sara',
  email: 'sara@shaghaf.test',
  phone: null,
  roles: ['sales'],
  permissions: ['dashboard.view', 'leads.view', 'leads.create', 'leads.update'],
}

const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

const assigneesList: LeadAssignee[] = [
  { id: 3, name: 'Sara' },
  { id: 4, name: 'Omar' },
]

const newLeadItem: Lead = {
  id: 11,
  name: 'Ahmad Hassan',
  phone: '+971509998877',
  email: 'ahmad@example.com',
  source: 'instagram',
  status: 'new',
  interest: 'Marble coffee table',
  estimated_value: { amount: 250000, currency: 'AED' },
  next_follow_up_at: tomorrow,
  is_overdue: false,
  lost_reason: null,
  assignee: { id: 3, name: 'Sara' },
  form_submission_id: null,
  order: null,
  activities_count: 0,
  last_activity_at: null,
  created_at: twoHoursAgo,
  updated_at: twoHoursAgo,
}

const qualifiedLeadItem: Lead = {
  id: 12,
  name: 'Mariam Ali',
  phone: '+971501234567',
  email: 'mariam@example.com',
  source: 'whatsapp',
  status: 'qualified',
  interest: 'Dining table for 8, oak',
  estimated_value: { amount: 450000, currency: 'AED' },
  next_follow_up_at: twoHoursAgo,
  is_overdue: true,
  lost_reason: null,
  assignee: { id: 3, name: 'Sara' },
  form_submission_id: 41,
  order: { id: 7, number: 'SH-813434' },
  activities_count: 2,
  last_activity_at: twoHoursAgo,
  created_at: twoHoursAgo,
  updated_at: twoHoursAgo,
}

const leadWithoutPhone: LeadDetail = {
  ...qualifiedLeadItem,
  id: 13,
  name: 'No Phone Customer',
  phone: null,
  assignee: null,
  order: null,
  form_submission_id: null,
  activities: [],
}

const leadDetailItem: LeadDetail = {
  ...qualifiedLeadItem,
  activities: [
    {
      id: 2,
      type: 'status_change',
      body: null,
      meta: { from: 'contacted', to: 'qualified' },
      staff_name: 'Sara',
      created_at: twoHoursAgo,
    },
    {
      id: 1,
      type: 'call',
      body: 'Asked for oak finish quote',
      meta: null,
      staff_name: 'Sara',
      created_at: twoHoursAgo,
    },
  ],
}

const summaryPayload: LeadSummary = {
  by_status: {
    new: { count: 1, value: { amount: 250000, currency: 'AED' } },
    contacted: { count: 0, value: { amount: 0, currency: 'AED' } },
    qualified: { count: 1, value: { amount: 450000, currency: 'AED' } },
    quoted: { count: 0, value: { amount: 0, currency: 'AED' } },
    won: { count: 0, value: { amount: 0, currency: 'AED' } },
    lost: { count: 0, value: { amount: 0, currency: 'AED' } },
  },
  overdue: 1,
  due_today: 1,
  won_this_month: { count: 1, value: { amount: 300000, currency: 'AED' } },
}

const leadsListPayload: PaginatedResponse<Lead> = {
  data: [newLeadItem, qualifiedLeadItem],
  meta: { current_page: 1, last_page: 1, per_page: 20, total: 2 },
}

const submissionsPayload: PaginatedResponse<AdminFormSubmission> = {
  data: [
    {
      id: 41,
      type: 'contact',
      name: 'Mariam Ali',
      email: 'mariam@example.com',
      phone: '+971501234567',
      payload: { message: 'Interested in oak dining table' },
      handled_at: null,
      created_at: twoHoursAgo,
    },
    {
      id: 42,
      type: 'contact',
      name: 'Existing Inquiry',
      email: 'existing@example.com',
      phone: '+971500001111',
      payload: { message: 'Quote request' },
      handled_at: null,
      created_at: twoHoursAgo,
    },
  ],
  meta: { current_page: 1, last_page: 1, per_page: 20, total: 2 },
}

function LocationDisplay() {
  const location = useLocation()
  return (
    <div data-testid="current-location">
      {location.pathname}
      {location.search}
    </div>
  )
}

function renderLeads(initialEntry = '/admin/leads') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <ToastProvider>
            <LocationDisplay />
            <Routes>
              <Route path="/admin/leads/*" element={<LeadsPage />} />
              <Route path="/ar/admin/leads/*" element={<LeadsPage />} />
              <Route path="/admin/forms" element={<FormSubmissionsPage />} />
            </Routes>
          </ToastProvider>
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

describe('Leads pipeline screens', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await i18n.changeLanguage('en')
    mockUseMe.mockReturnValue({ data: adminUser })
    mockApiGet.mockImplementation((url: string) => {
      if (url === '/admin/leads') {
        return Promise.resolve({ data: leadsListPayload })
      }
      if (url === '/admin/leads/summary') {
        return Promise.resolve({ data: { data: summaryPayload } })
      }
      if (url === '/admin/lead-assignees') {
        return Promise.resolve({ data: { data: assigneesList } })
      }
      if (url === '/admin/leads/12') {
        return Promise.resolve({ data: { data: leadDetailItem } })
      }
      if (url === '/admin/leads/13') {
        return Promise.resolve({ data: { data: leadWithoutPhone } })
      }
      if (url === '/admin/form-submissions') {
        return Promise.resolve({ data: submissionsPayload })
      }
      return Promise.reject(new Error(`Unexpected GET ${url}`))
    })
    mockApiPatch.mockReset()
    mockApiPatch.mockResolvedValue({ data: { data: leadDetailItem } })
    mockApiPost.mockReset()
    mockApiPost.mockResolvedValue({ data: { data: leadDetailItem } })
    mockApiDelete.mockReset()
    mockApiDelete.mockResolvedValue({ data: {} })
  })

  it('groups board cards by status across the six pipeline columns', async () => {
    renderLeads('/admin/leads')

    await waitFor(() => {
      expect(screen.getByText('Ahmad Hassan')).toBeInTheDocument()
    })

    const newCol = screen.getByTestId('board-column-new')
    const contactedCol = screen.getByTestId('board-column-contacted')
    const qualifiedCol = screen.getByTestId('board-column-qualified')
    const quotedCol = screen.getByTestId('board-column-quoted')
    const wonCol = screen.getByTestId('board-column-won')
    const lostCol = screen.getByTestId('board-column-lost')

    expect(within(newCol).getByText('Ahmad Hassan')).toBeInTheDocument()
    expect(within(newCol).queryByText('Mariam Ali')).not.toBeInTheDocument()
    expect(within(qualifiedCol).getByText('Mariam Ali')).toBeInTheDocument()
    expect(within(contactedCol).getByText('No leads in this stage')).toBeInTheDocument()
    expect(within(quotedCol).getByText('No leads in this stage')).toBeInTheDocument()
    expect(within(wonCol).getByText('No leads in this stage')).toBeInTheDocument()
    expect(within(lostCol).getByText('No leads in this stage')).toBeInTheDocument()
  })

  it('status menu PATCHes status directly and prompts for lost_reason when choosing lost', async () => {
    renderLeads('/admin/leads')

    await waitFor(() => {
      expect(screen.getByText('Ahmad Hassan')).toBeInTheDocument()
    })

    const statusSelect = screen.getByLabelText('Change status for Ahmad Hassan')
    fireEvent.change(statusSelect, { target: { value: 'contacted' } })

    await waitFor(() => {
      expect(mockApiPatch).toHaveBeenCalledWith('/admin/leads/11', { status: 'contacted' })
    })

    const mariamStatusSelect = screen.getByLabelText('Change status for Mariam Ali')
    fireEvent.change(mariamStatusSelect, { target: { value: 'lost' } })

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Mark Lead as Lost')).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm Lost' }))
    expect(within(dialog).getByText('Lost reason is required.')).toBeInTheDocument()
    expect(mockApiPatch).toHaveBeenCalledTimes(1)

    fireEvent.change(within(dialog).getByLabelText(/Lost reason/i), {
      target: { value: 'Budget mismatch' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm Lost' }))

    await waitFor(() => {
      expect(mockApiPatch).toHaveBeenCalledWith('/admin/leads/12', {
        status: 'lost',
        lost_reason: 'Budget mismatch',
      })
    })
  })

  it('writes list filters and view toggle to the URL', async () => {
    renderLeads('/admin/leads')

    await waitFor(() => {
      expect(screen.getByText('Ahmad Hassan')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'List' }))
    expect(screen.getByTestId('current-location').textContent).toContain('view=list')

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'qualified' } })
    fireEvent.change(screen.getByLabelText('Source'), { target: { value: 'whatsapp' } })
    fireEvent.change(screen.getByLabelText('Assignee'), { target: { value: 'me' } })
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'next_follow_up' } })
    fireEvent.click(screen.getByLabelText('Overdue only'))

    const url = screen.getByTestId('current-location').textContent ?? ''
    expect(url).toContain('view=list')
    expect(url).toContain('status=qualified')
    expect(url).toContain('source=whatsapp')
    expect(url).toContain('assignee=me')
    expect(url).toContain('sort=next_follow_up')
    expect(url).toContain('overdue=1')
  })

  it('create form sends integer fils and renders 422 errors per field', async () => {
    mockApiPost.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 422,
        data: {
          message: 'Validation failed',
          errors: {
            name: ['The name field is required.'],
            phone: ['Provide a phone or email.'],
          },
        },
      },
    })

    renderLeads('/admin/leads/new')

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'New Lead' })).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText(/Estimated Value/i), { target: { value: '4500.50' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create Lead' }))

    await waitFor(() => {
      expect(screen.getByText('The name field is required.')).toBeInTheDocument()
      expect(screen.getByText('Provide a phone or email.')).toBeInTheDocument()
    })

    mockApiPost.mockResolvedValueOnce({ data: { data: { ...newLeadItem, id: 77 } } })

    fireEvent.change(screen.getByLabelText(/Name/i), { target: { value: 'Noor Al Zahra' } })
    fireEvent.change(screen.getByLabelText(/Phone/i), { target: { value: '+971501112233' } })
    fireEvent.change(screen.getByLabelText(/Estimated Value/i), { target: { value: '4500.50' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create Lead' }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenLastCalledWith('/admin/leads', {
        name: 'Noor Al Zahra',
        phone: '+971501112233',
        email: null,
        source: 'whatsapp',
        interest: null,
        estimated_value: 450050,
        next_follow_up_at: null,
        assigned_to_id: null,
      })
    })
  })

  it('detail view renders timeline and adds a new activity', async () => {
    mockApiPost.mockResolvedValueOnce({
      data: {
        data: {
          id: 99,
          type: 'whatsapp',
          body: 'Sent catalog PDF',
          meta: null,
          staff_name: 'Admin User',
          created_at: new Date().toISOString(),
        },
      },
    })

    renderLeads('/admin/leads/12')

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Mariam Ali' })).toBeInTheDocument()
    })

    expect(screen.getByText('Status changed from Contacted to Qualified')).toBeInTheDocument()
    expect(screen.getByText('Asked for oak finish quote')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'SH-813434' })).toHaveAttribute(
      'href',
      '/admin/orders/7',
    )

    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'whatsapp' } })
    fireEvent.change(screen.getByLabelText(/^Notes/i), { target: { value: 'Sent catalog PDF' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log Activity' }))

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/admin/leads/12/activities', {
        type: 'whatsapp',
        body: 'Sent catalog PDF',
        next_follow_up_at: null,
      })
    })
  })

  it('hides assignee select and skips assignees request without leads.assign permission', async () => {
    mockUseMe.mockReturnValue({ data: salesRepUser })

    const firstRender = renderLeads('/admin/leads/new')

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'New Lead' })).toBeInTheDocument()
    })

    expect(screen.queryByLabelText(/Assignee/i)).not.toBeInTheDocument()
    expect(mockApiGet).not.toHaveBeenCalledWith('/admin/lead-assignees')

    firstRender.unmount()
    renderLeads('/admin/leads/13')

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'No Phone Customer' })).toBeInTheDocument()
    })

    expect(screen.queryByLabelText('Assignee')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Assign to me' })).toBeInTheDocument()
    expect(mockApiGet).not.toHaveBeenCalledWith('/admin/lead-assignees')
  })

  it('disables WhatsApp and Call buttons when lead has no valid phone', async () => {
    renderLeads('/admin/leads/13')

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'No Phone Customer' })).toBeInTheDocument()
    })

    expect(screen.getByRole('button', { name: 'WhatsApp' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Call' })).toBeDisabled()
  })

  it('FormSubmissionsPage Create lead navigates on 201 and navigates to existing lead_id on 409', async () => {
    mockApiPost.mockResolvedValueOnce({ data: { data: { ...qualifiedLeadItem, id: 55 } } })

    const firstRender = renderLeads('/admin/forms')

    await waitFor(() => {
      expect(screen.getByText('Mariam Ali')).toBeInTheDocument()
    })

    const createButtons = screen.getAllByRole('button', { name: 'Create lead' })
    expect(createButtons).toHaveLength(2)

    fireEvent.click(createButtons[0])

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/admin/form-submissions/41/lead')
      expect(screen.getByTestId('current-location')).toHaveTextContent('/admin/leads/55')
    })

    firstRender.unmount()

    mockApiPost.mockRejectedValueOnce({
      isAxiosError: true,
      response: {
        status: 409,
        data: { message: 'Lead already exists', lead_id: 88 },
      },
    })

    renderLeads('/admin/forms')

    await waitFor(() => {
      expect(screen.getByText('Existing Inquiry')).toBeInTheDocument()
    })

    const buttonsSecondRun = screen.getAllByRole('button', { name: 'Create lead' })
    fireEvent.click(buttonsSecondRun[1])

    await waitFor(() => {
      expect(mockApiPost).toHaveBeenCalledWith('/admin/form-submissions/42/lead')
      expect(screen.getByTestId('current-location')).toHaveTextContent('/admin/leads/88')
    })
  })
})
