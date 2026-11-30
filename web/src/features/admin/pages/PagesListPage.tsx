import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { useDeletePage, usePagesQuery } from '../api/useAdminQueries'
import { useUrlListState } from '../hooks/useUrlListState'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminPagination,
  AdminSelect,
  StatusBadge,
  pickLocalizedText,
} from '../components/AdminUI'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/ToastContext'
import type { AdminPage } from '../types'
import { can } from '../utils/permissions'
import { extractApiError } from '../utils/validation'

export default function PagesListPage() {
  const { t } = useTranslation('admin')
  const { locale, localizePath } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()

  const { search, searchInput, setSearchInput, filters, setFilter, page, setPage } =
    useUrlListState({ filterKeys: ['type'] })
  const typeFilter = filters.type
  const [deleteTarget, setDeleteTarget] = useState<AdminPage | null>(null)

  const { data, isLoading } = usePagesQuery({
    q: search.trim(),
    type: typeFilter,
    page,
    per_page: 20,
  })
  const deletePage = useDeletePage()

  const canCreate = can(user, 'pages.create')
  const canUpdate = can(user, 'pages.update')
  const canDelete = can(user, 'pages.delete')

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deletePage.mutateAsync(deleteTarget.id)
      showToast(t('common.deletedSuccess'), 'success')
      setDeleteTarget(null)
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('pages.title')}
        subtitle={t('pages.subtitle')}
        actions={
          canCreate ? (
            <Link
              to={localizePath('/admin/pages/new')}
              className="inline-flex items-center rounded-md bg-[#cebb8d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#bfa975]"
            >
              {t('pages.newPage')}
            </Link>
          ) : null
        }
      />

      <AdminCard>
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="pages-search" className="sr-only">
              {t('common.search')}
            </label>
            <AdminInput
              id="pages-search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
              }}
              placeholder={t('common.search')}
            />
          </div>
          <div className="w-full sm:w-48">
            <label htmlFor="pages-type-filter" className="sr-only">
              {t('pages.typeLabel')}
            </label>
            <AdminSelect
              id="pages-type-filter"
              value={typeFilter}
              onChange={(e) => {
                setFilter('type', e.target.value)
              }}
            >
              <option value="">{t('pages.allTypes')}</option>
              <option value="page">{t('pages.typePage')}</option>
              <option value="policy">{t('pages.typePolicy')}</option>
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
                    <th className="px-4 py-3 text-start font-semibold">{t('pages.titleLabel')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('pages.typeLabel')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.handle')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.status')}</th>
                    {(canUpdate || canDelete) ? (
                      <th className="px-4 py-3 text-end font-semibold">{t('common.actions')}</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((item) => (
                    <tr key={item.id} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3 font-semibold text-neutral-950">
                        {pickLocalizedText(item.title, locale)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={item.type === 'policy' ? 'accent' : 'neutral'}>
                          {item.type === 'policy' ? t('pages.typePolicy') : t('pages.typePage')}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-neutral-600">{item.handle}</td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={item.is_published ? 'success' : 'neutral'}>
                          {item.is_published ? t('common.published') : t('common.hidden')}
                        </StatusBadge>
                      </td>
                      {(canUpdate || canDelete) ? (
                        <td className="px-4 py-3 text-end">
                          <div className="flex items-center justify-end gap-2">
                            {canUpdate ? (
                              <Link
                                to={localizePath(`/admin/pages/${item.id}`)}
                                className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                              >
                                {t('common.edit')}
                              </Link>
                            ) : null}
                            {canDelete ? (
                              <AdminButton
                                variant="danger"
                                size="sm"
                                onClick={() => setDeleteTarget(item)}
                              >
                                {t('common.delete')}
                              </AdminButton>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))}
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        message={t('common.confirmDeleteMessage', {
          name: deleteTarget ? pickLocalizedText(deleteTarget.title, locale) : '',
        })}
        isPending={deletePage.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
