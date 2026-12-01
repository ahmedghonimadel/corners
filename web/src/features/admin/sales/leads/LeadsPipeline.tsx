import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import {
  useLeadAssigneesQuery,
  useLeadSummaryQuery,
  useLeadsQuery,
  useUpdateLead,
  type Lead,
  type LeadStatus,
} from '../../api/salesLeads'
import {
  AdminCard,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminSelect,
} from '../../components/AdminUI'
import { useToast } from '../../components/ToastContext'
import { useUrlListState } from '../../hooks/useUrlListState'
import { can } from '../../utils/permissions'
import { extractApiError } from '../../utils/validation'
import { LeadBoardView } from './LeadBoardView'
import { LeadListView } from './LeadListView'
import { LostReasonDialog, WonOrderDialog } from './LeadStatusDialogs'
import { LeadSummaryStrip } from './LeadSummaryStrip'
import { LEAD_SORTS, LEAD_SOURCES, LEAD_STATUSES } from './leadUtils'

export function LeadsPipeline() {
  const { t } = useTranslation('admin-leads')
  const { localizePath } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()

  const { search, searchInput, setSearchInput, filters, setFilter, page, setPage } =
    useUrlListState({
      filterKeys: ['view', 'status', 'source', 'assignee', 'overdue', 'sort'],
    })

  const view: 'board' | 'list' = filters.view === 'list' ? 'list' : 'board'
  const canCreate = can(user, 'leads.create')
  const canUpdate = can(user, 'leads.update')
  const canAssign = can(user, 'leads.assign')

  const { data: summary, isLoading: summaryLoading } = useLeadSummaryQuery()
  const { data: assignees } = useLeadAssigneesQuery(canAssign)

  const { data: leadsData, isLoading: leadsLoading } = useLeadsQuery({
    search: search.trim() || undefined,
    status: view === 'list' ? filters.status || undefined : undefined,
    source: filters.source || undefined,
    assignee: filters.assignee || undefined,
    overdue: filters.overdue === '1' ? '1' : undefined,
    sort: filters.sort || '-created_at',
    page: view === 'list' ? page : 1,
    per_page: view === 'board' ? 100 : 20,
  })

  const updateLead = useUpdateLead()
  const [updatingLeadId, setUpdatingLeadId] = useState<number | null>(null)
  const [lostLead, setLostLead] = useState<Lead | null>(null)
  const [wonLead, setWonLead] = useState<Lead | null>(null)

  const handleBoardStatusChange = async (lead: Lead, nextStatus: LeadStatus) => {
    if (!canUpdate || nextStatus === lead.status) return

    if (nextStatus === 'lost') {
      setLostLead(lead)
      return
    }
    if (nextStatus === 'won') {
      setWonLead(lead)
      return
    }

    setUpdatingLeadId(lead.id)
    try {
      await updateLead.mutateAsync({
        id: lead.id,
        payload: { status: nextStatus },
      })
      showToast(t('detail.statusUpdatedToast'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    } finally {
      setUpdatingLeadId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        actions={
          <>
            <div
              className="inline-flex rounded-md border border-neutral-300 bg-white p-0.5"
              role="group"
              aria-label={t('view.label')}
            >
              <button
                type="button"
                aria-pressed={view === 'board'}
                onClick={() => setFilter('view', 'board')}
                className={[
                  'rounded px-3 py-1.5 text-xs font-semibold transition-colors',
                  view === 'board'
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-700 hover:bg-neutral-100',
                ].join(' ')}
              >
                {t('view.board')}
              </button>
              <button
                type="button"
                aria-pressed={view === 'list'}
                onClick={() => setFilter('view', 'list')}
                className={[
                  'rounded px-3 py-1.5 text-xs font-semibold transition-colors',
                  view === 'list'
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-700 hover:bg-neutral-100',
                ].join(' ')}
              >
                {t('view.list')}
              </button>
            </div>

            {canCreate ? (
              <Link
                to={localizePath('/admin/leads/new')}
                className="inline-flex items-center justify-center rounded-md bg-[#400112] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5c0b22]"
              >
                {t('actions.newLead')}
              </Link>
            ) : null}
          </>
        }
      />

      <LeadSummaryStrip summary={summary} isLoading={summaryLoading} />

      <AdminCard>
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-200 p-4">
          <div className="min-w-[220px] flex-1">
            <label htmlFor="leads-search" className="sr-only">
              {t('filters.searchPlaceholder')}
            </label>
            <AdminInput
              id="leads-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('filters.searchPlaceholder')}
            />
          </div>

          {view === 'list' ? (
            <div className="w-full sm:w-40">
              <label htmlFor="leads-status-filter" className="sr-only">
                {t('filters.statusLabel')}
              </label>
              <AdminSelect
                id="leads-status-filter"
                value={filters.status}
                onChange={(e) => setFilter('status', e.target.value)}
              >
                <option value="">{t('filters.allStatuses')}</option>
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`statuses.${s}`)}
                  </option>
                ))}
              </AdminSelect>
            </div>
          ) : null}

          <div className="w-full sm:w-40">
            <label htmlFor="leads-source-filter" className="sr-only">
              {t('filters.sourceLabel')}
            </label>
            <AdminSelect
              id="leads-source-filter"
              value={filters.source}
              onChange={(e) => setFilter('source', e.target.value)}
            >
              <option value="">{t('filters.allSources')}</option>
              {LEAD_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {t(`sources.${src}`)}
                </option>
              ))}
            </AdminSelect>
          </div>

          <div className="w-full sm:w-44">
            <label htmlFor="leads-assignee-filter" className="sr-only">
              {t('filters.assigneeLabel')}
            </label>
            <AdminSelect
              id="leads-assignee-filter"
              value={filters.assignee}
              onChange={(e) => setFilter('assignee', e.target.value)}
            >
              <option value="">{t('filters.allAssignees')}</option>
              <option value="me">{t('filters.me')}</option>
              <option value="unassigned">{t('filters.unassigned')}</option>
              {canAssign && assignees
                ? assignees.map((a) => (
                    <option key={a.id} value={String(a.id)}>
                      {a.name}
                    </option>
                  ))
                : null}
            </AdminSelect>
          </div>

          <div className="w-full sm:w-44">
            <label htmlFor="leads-sort-filter" className="sr-only">
              {t('filters.sortLabel')}
            </label>
            <AdminSelect
              id="leads-sort-filter"
              value={filters.sort || '-created_at'}
              onChange={(e) =>
                setFilter('sort', e.target.value === '-created_at' ? '' : e.target.value)
              }
            >
              {LEAD_SORTS.map((sortKey) => (
                <option key={sortKey} value={sortKey}>
                  {t(`filters.sorts.${sortKey}`)}
                </option>
              ))}
            </AdminSelect>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-50">
            <input
              id="leads-overdue-filter"
              type="checkbox"
              checked={filters.overdue === '1'}
              onChange={(e) => setFilter('overdue', e.target.checked ? '1' : '')}
              className="h-3.5 w-3.5 rounded border-neutral-300 accent-[#400112]"
            />
            <span>{t('filters.overdueOnly')}</span>
          </label>
        </div>

        {leadsLoading ? (
          <AdminLoadingState />
        ) : view === 'board' ? (
          <div className="p-4">
            <LeadBoardView
              leads={leadsData?.data ?? []}
              canUpdate={canUpdate}
              updatingLeadId={updatingLeadId}
              onStatusChange={handleBoardStatusChange}
            />
          </div>
        ) : (
          <LeadListView
            leads={leadsData?.data ?? []}
            meta={leadsData?.meta}
            onPageChange={setPage}
          />
        )}
      </AdminCard>

      <LostReasonDialog lead={lostLead} onClose={() => setLostLead(null)} />
      <WonOrderDialog lead={wonLead} onClose={() => setWonLead(null)} />
    </div>
  )
}
