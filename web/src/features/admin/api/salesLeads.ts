import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMe } from '@/features/account/hooks'
import { api, ensureCsrf } from '@/lib/api/client'
import type { Money } from '@/lib/api/types'
import type { PaginatedResponse } from '../types'
import { can } from '../utils/permissions'
import { adminKeys } from './adminKeys'

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'quoted' | 'won' | 'lost'

export type LeadSource =
  | 'contact_form'
  | 'whatsapp'
  | 'instagram'
  | 'phone'
  | 'walk_in'
  | 'referral'
  | 'other'

export type ClientLeadActivityType = 'note' | 'call' | 'whatsapp' | 'email' | 'meeting'

export type LeadActivityType = ClientLeadActivityType | 'status_change' | 'assignment'

export type LeadSortOption = '-created_at' | 'next_follow_up' | '-estimated_value'

export interface LeadAssignee {
  id: number
  name: string
}

export interface LeadOrderRef {
  id: number
  number: string
}

export interface LeadActivityMeta {
  from?: LeadStatus
  to?: LeadStatus
  from_name?: string | null
  to_name?: string | null
}

export interface LeadActivity {
  id: number
  type: LeadActivityType
  body: string | null
  meta: LeadActivityMeta | null
  staff_name: string | null
  created_at: string
}

export interface Lead {
  id: number
  name: string
  phone: string | null
  email: string | null
  source: LeadSource
  status: LeadStatus
  interest: string | null
  estimated_value: Money | null
  next_follow_up_at: string | null
  is_overdue: boolean
  lost_reason: string | null
  assignee: LeadAssignee | null
  form_submission_id: number | null
  order: LeadOrderRef | null
  activities_count: number
  last_activity_at: string | null
  created_at: string
  updated_at: string
}

export interface LeadDetail extends Lead {
  activities: LeadActivity[]
}

export interface LeadStatusSummary {
  count: number
  value: Money
}

export interface LeadSummary {
  by_status: Record<LeadStatus, LeadStatusSummary>
  overdue: number
  due_today: number
  won_this_month: LeadStatusSummary
}

export interface LeadFilters {
  search?: string
  status?: string
  source?: string
  assignee?: string
  overdue?: boolean | string
  sort?: string
  page?: number
  per_page?: number
}

export interface CreateLeadPayload {
  name: string
  phone?: string | null
  email?: string | null
  source: LeadSource
  interest?: string | null
  estimated_value?: number | null
  next_follow_up_at?: string | null
  assigned_to_id?: number | null
}

export interface UpdateLeadPayload extends Partial<CreateLeadPayload> {
  status?: LeadStatus
  lost_reason?: string | null
  order_number?: string | null
}

export interface CreateLeadActivityPayload {
  type: ClientLeadActivityType
  body: string
  next_follow_up_at?: string | null
}

export const leadsKeys = {
  all: ['admin', 'leads'] as const,
  lists: () => [...leadsKeys.all, 'list'] as const,
  list: (filters: LeadFilters) => [...leadsKeys.lists(), filters] as const,
  summary: () => [...leadsKeys.all, 'summary'] as const,
  details: () => [...leadsKeys.all, 'detail'] as const,
  detail: (id: number | string) => [...leadsKeys.details(), String(id)] as const,
  assignees: () => [...leadsKeys.all, 'assignees'] as const,
}

export function useLeadsQuery(filters: LeadFilters, enabled = true) {
  return useQuery({
    queryKey: leadsKeys.list({ ...filters }),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const overdueParam =
        filters.overdue === true || filters.overdue === '1' || filters.overdue === 'true'
          ? 1
          : undefined

      const { data } = await api.get<PaginatedResponse<Lead>>('/admin/leads', {
        params: {
          search: filters.search || undefined,
          status: filters.status || undefined,
          source: filters.source || undefined,
          assignee: filters.assignee || undefined,
          overdue: overdueParam,
          sort: filters.sort || undefined,
          page: filters.page ?? 1,
          per_page: filters.per_page ?? 20,
        },
      })
      return data
    },
  })
}

export function useLeadSummaryQuery(enabled = true) {
  return useQuery({
    queryKey: leadsKeys.summary(),
    enabled,
    queryFn: async () => {
      const { data } = await api.get<{ data: LeadSummary }>('/admin/leads/summary')
      return data.data
    },
  })
}

export function useLeadQuery(id: number | string | undefined, enabled = true) {
  return useQuery({
    queryKey: leadsKeys.detail(id ?? ''),
    enabled: enabled && Boolean(id),
    queryFn: async () => {
      const { data } = await api.get<{ data: LeadDetail }>(`/admin/leads/${id}`)
      return data.data
    },
  })
}

export function useLeadAssigneesQuery(enabled = true) {
  const { data: user } = useMe()
  const canAssign = can(user, 'leads.assign')

  return useQuery({
    queryKey: leadsKeys.assignees(),
    enabled: enabled && canAssign,
    queryFn: async () => {
      const { data } = await api.get<{ data: LeadAssignee[] }>('/admin/lead-assignees')
      return data.data
    },
  })
}

export function useCreateLead() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (payload: CreateLeadPayload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: LeadDetail | Lead }>('/admin/leads', payload)
      return data.data
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: leadsKeys.lists() }),
        qc.invalidateQueries({ queryKey: leadsKeys.summary() }),
      ])
    },
  })
}

export function useUpdateLead() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number | string; payload: UpdateLeadPayload }) => {
      await ensureCsrf()
      const { data } = await api.patch<{ data: LeadDetail }>(`/admin/leads/${id}`, payload)
      return data.data
    },
    onSuccess: async (updated, variables) => {
      qc.setQueryData(leadsKeys.detail(variables.id), updated)
      await Promise.all([
        qc.invalidateQueries({ queryKey: leadsKeys.lists() }),
        qc.invalidateQueries({ queryKey: leadsKeys.summary() }),
        qc.invalidateQueries({ queryKey: leadsKeys.detail(variables.id) }),
      ])
    },
  })
}

export function useAddLeadActivity(leadId: number | string) {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (payload: CreateLeadActivityPayload) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: LeadActivity }>(
        `/admin/leads/${leadId}/activities`,
        payload,
      )
      return data.data
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: leadsKeys.lists() }),
        qc.invalidateQueries({ queryKey: leadsKeys.summary() }),
        qc.invalidateQueries({ queryKey: leadsKeys.detail(leadId) }),
      ])
    },
  })
}

export function useDeleteLead() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (id: number | string) => {
      await ensureCsrf()
      await api.delete(`/admin/leads/${id}`)
    },
    onSuccess: async (_data, id) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: leadsKeys.lists() }),
        qc.invalidateQueries({ queryKey: leadsKeys.summary() }),
        qc.invalidateQueries({ queryKey: leadsKeys.detail(id) }),
      ])
    },
  })
}

export function useConvertSubmissionToLead() {
  const qc = useQueryClient()

  return useMutation({
    mutationFn: async (formSubmissionId: number | string) => {
      await ensureCsrf()
      const { data } = await api.post<{ data: Lead }>(
        `/admin/form-submissions/${formSubmissionId}/lead`,
      )
      return data.data
    },
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: leadsKeys.lists() }),
        qc.invalidateQueries({ queryKey: leadsKeys.summary() }),
        qc.invalidateQueries({ queryKey: adminKeys.forms() }),
      ])
    },
  })
}
