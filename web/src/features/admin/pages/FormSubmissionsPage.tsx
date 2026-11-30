import { useState } from 'react'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { useConvertSubmissionToLead } from '../api/salesLeads'
import {
  useFormSubmissionsQuery,
  useUpdateFormSubmission,
} from '../api/useAdminQueries'
import { useUrlListState } from '../hooks/useUrlListState'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminLoadingState,
  AdminPageHeader,
  AdminPagination,
  AdminSelect,
  StatusBadge,
} from '../components/AdminUI'
import { useToast } from '../components/ToastContext'
import type { AdminFormSubmission, FormSubmissionType } from '../types'
import { can } from '../utils/permissions'
import { extractApiError } from '../utils/validation'

const FORM_TYPES: FormSubmissionType[] = [
  'contact',
  'complaint',
  'careers',
  'influencer',
  'newsletter',
]

export default function FormSubmissionsPage() {
  const { t } = useTranslation('admin')
  const { t: tLeads } = useTranslation('admin-leads')
  const { localizePath } = useLocale()
  const navigate = useNavigate()
  const { data: user } = useMe()
  const { showToast } = useToast()

  const { filters, setFilter, page, setPage } = useUrlListState({
    filterKeys: ['type', 'handled'],
  })
  const typeFilter = filters.type
  const handledFilter = filters.handled
  const [selected, setSelected] = useState<AdminFormSubmission | null>(null)
  const [convertingId, setConvertingId] = useState<number | null>(null)

  const { data, isLoading } = useFormSubmissionsQuery({
    type: typeFilter,
    handled: handledFilter,
    page,
    per_page: 20,
  })
  const updateSubmission = useUpdateFormSubmission()
  const convertToLead = useConvertSubmissionToLead()
  const canUpdate = can(user, 'forms.update')
  const canCreateLead = can(user, 'leads.create')

  const handleToggleHandled = async (item: AdminFormSubmission) => {
    try {
      const updated = await updateSubmission.mutateAsync({
        id: item.id,
        handled: !item.handled_at,
      })
      if (selected?.id === item.id) {
        setSelected(updated)
      }
      showToast(t('common.savedSuccess'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  const handleCreateLead = async (item: AdminFormSubmission) => {
    setConvertingId(item.id)
    try {
      const lead = await convertToLead.mutateAsync(item.id)
      showToast(tLeads('fromSubmission.createdSuccess'), 'success')
      navigate(localizePath(`/admin/leads/${lead.id}`))
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        const existingLeadId = (error.response.data as { lead_id?: number } | undefined)?.lead_id
        if (existingLeadId) {
          showToast(tLeads('fromSubmission.alreadyExists'), 'info')
          navigate(localizePath(`/admin/leads/${existingLeadId}`))
          return
        }
      }
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    } finally {
      setConvertingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('forms.title')} subtitle={t('forms.subtitle')} />

      <AdminCard>
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-center">
          <div className="w-full sm:w-56">
            <label htmlFor="forms-type-filter" className="sr-only">
              {t('forms.typeFilter')}
            </label>
            <AdminSelect
              id="forms-type-filter"
              value={typeFilter}
              onChange={(e) => {
                setFilter('type', e.target.value)
              }}
            >
              <option value="">{t('common.all')}</option>
              {FORM_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {t(`forms.types.${ft}`)}
                </option>
              ))}
            </AdminSelect>
          </div>

          <div className="w-full sm:w-48">
            <label htmlFor="forms-handled-filter" className="sr-only">
              {t('forms.handledFilter')}
            </label>
            <AdminSelect
              id="forms-handled-filter"
              value={handledFilter}
              onChange={(e) => {
                setFilter('handled', e.target.value)
              }}
            >
              <option value="">{t('common.all')}</option>
              <option value="false">{t('forms.unhandled')}</option>
              <option value="true">{t('forms.handled')}</option>
            </AdminSelect>
          </div>
        </div>

        {isLoading ? (
          <AdminLoadingState />
        ) : !data || data.data.length === 0 ? (
          <AdminEmptyState />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold">{t('forms.typeFilter')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('forms.sender')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('forms.contactInfo')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.status')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.createdAt')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((item) => {
                    const isHandled = Boolean(item.handled_at)
                    return (
                      <tr key={item.id} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3">
                          <StatusBadge tone="accent">
                            {t(`forms.types.${item.type}`, { defaultValue: item.type })}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 font-medium text-neutral-900">
                          {item.name ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-600">
                          <p>{item.email ?? '—'}</p>
                          {item.phone ? <p dir="ltr">{item.phone}</p> : null}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={isHandled ? 'success' : 'warning'}>
                            {isHandled ? t('forms.handled') : t('forms.unhandled')}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-600">
                          {item.created_at?.slice(0, 10) ?? '—'}
                        </td>
                        <td className="px-4 py-3 text-end">
                          <div className="flex items-center justify-end gap-2">
                            <AdminButton
                              variant="outline"
                              size="sm"
                              onClick={() => setSelected(item)}
                            >
                              {t('forms.viewDetails')}
                            </AdminButton>
                            {canUpdate ? (
                              <AdminButton
                                variant={isHandled ? 'ghost' : 'secondary'}
                                size="sm"
                                disabled={updateSubmission.isPending}
                                onClick={() => handleToggleHandled(item)}
                              >
                                {isHandled ? t('forms.markUnhandled') : t('forms.markHandled')}
                              </AdminButton>
                            ) : null}
                            {canCreateLead ? (
                              <AdminButton
                                variant="primary"
                                size="sm"
                                disabled={convertingId === item.id}
                                onClick={() => handleCreateLead(item)}
                              >
                                {convertingId === item.id
                                  ? tLeads('fromSubmission.creating')
                                  : tLeads('fromSubmission.createLead')}
                              </AdminButton>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <AdminPagination
              currentPage={data.meta.current_page}
              lastPage={data.meta.last_page}
              total={data.meta.total}
              onPageChange={setPage}
            />
          </>
        )}
      </AdminCard>

      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="form-submission-detail-title"
        >
          <div className="w-full max-w-lg rounded-md border border-neutral-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
              <h2
                id="form-submission-detail-title"
                className="text-lg font-semibold text-neutral-950"
                style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
              >
                {t('forms.payload')} — {t(`forms.types.${selected.type}`, { defaultValue: selected.type })}
              </h2>
              <StatusBadge tone={selected.handled_at ? 'success' : 'warning'}>
                {selected.handled_at ? t('forms.handled') : t('forms.unhandled')}
              </StatusBadge>
            </div>

            <div className="max-h-[65vh] space-y-4 overflow-y-auto p-6 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded bg-neutral-50 p-3 text-xs">
                <div>
                  <span className="text-neutral-500">{t('forms.sender')}: </span>
                  <span className="font-semibold text-neutral-900">{selected.name ?? '—'}</span>
                </div>
                <div>
                  <span className="text-neutral-500">{t('forms.contactInfo')}: </span>
                  <span className="font-semibold text-neutral-900">
                    {selected.email ?? selected.phone ?? '—'}
                  </span>
                </div>
              </div>

              <dl className="divide-y divide-neutral-100 rounded border border-neutral-200">
                {Object.entries(selected.payload ?? {}).length === 0 ? (
                  <p className="p-4 text-neutral-500">{t('common.noResults')}</p>
                ) : (
                  Object.entries(selected.payload ?? {}).map(([key, value]) => (
                    <div key={key} className="grid grid-cols-3 gap-2 px-4 py-2.5">
                      <dt className="font-medium capitalize text-neutral-500">
                        {key.replace(/_/g, ' ')}
                      </dt>
                      <dd className="col-span-2 whitespace-pre-wrap text-neutral-900">
                        {typeof value === 'object' && value !== null
                          ? JSON.stringify(value, null, 2)
                          : String(value ?? '—')}
                      </dd>
                    </div>
                  ))
                )}
              </dl>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-neutral-200 px-6 py-4">
              {canCreateLead ? (
                <AdminButton
                  variant="primary"
                  disabled={convertingId === selected.id}
                  onClick={() => handleCreateLead(selected)}
                >
                  {convertingId === selected.id
                    ? tLeads('fromSubmission.creating')
                    : tLeads('fromSubmission.createLead')}
                </AdminButton>
              ) : null}
              {canUpdate ? (
                <AdminButton
                  variant="secondary"
                  disabled={updateSubmission.isPending}
                  onClick={() => handleToggleHandled(selected)}
                >
                  {selected.handled_at ? t('forms.markUnhandled') : t('forms.markHandled')}
                </AdminButton>
              ) : null}
              <AdminButton variant="outline" onClick={() => setSelected(null)}>
                {t('common.cancel')}
              </AdminButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
