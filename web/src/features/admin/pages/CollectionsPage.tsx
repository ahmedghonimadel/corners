import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { useCollectionsQuery, useDeleteCollection } from '../api/useAdminQueries'
import { useUrlListState } from '../hooks/useUrlListState'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminPagination,
  StatusBadge,
  pickLocalizedText,
} from '../components/AdminUI'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useToast } from '../components/ToastContext'
import type { AdminCollection } from '../types'
import { can } from '../utils/permissions'
import { extractApiError } from '../utils/validation'

export default function CollectionsPage() {
  const { t } = useTranslation('admin')
  const { locale, localizePath } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()

  const { search, searchInput, setSearchInput, page, setPage } = useUrlListState()
  const [deleteTarget, setDeleteTarget] = useState<AdminCollection | null>(null)

  const { data, isLoading } = useCollectionsQuery({ q: search.trim(), page, per_page: 20 })
  const deleteCollection = useDeleteCollection()

  const canCreate = can(user, 'collections.create')
  const canUpdate = can(user, 'collections.update')
  const canDelete = can(user, 'collections.delete')

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteCollection.mutateAsync(deleteTarget.id)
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
        title={t('collections.title')}
        subtitle={t('collections.subtitle')}
        actions={
          canCreate ? (
            <Link
              to={localizePath('/admin/collections/new')}
              className="inline-flex items-center rounded-md bg-[#cebb8d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#bfa975]"
            >
              {t('collections.newCollection')}
            </Link>
          ) : null
        }
      />

      <AdminCard>
        <div className="border-b border-neutral-200 p-4">
          <label htmlFor="collection-search" className="sr-only">
            {t('common.search')}
          </label>
          <AdminInput
            id="collection-search"
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value)
            }}
            placeholder={t('common.search')}
            className="max-w-sm"
          />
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
                    <th className="px-4 py-3 text-start font-semibold">{t('collections.titleLabel')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.handle')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.status')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('collections.productsCount')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('collections.sortOrder')}</th>
                    {(canUpdate || canDelete) ? (
                      <th className="px-4 py-3 text-end font-semibold">{t('common.actions')}</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((col) => {
                    const title = pickLocalizedText(col.title, locale)
                    return (
                      <tr key={col.id} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {col.image ? (
                              <img
                                src={col.image}
                                alt={title}
                                className="h-10 w-10 shrink-0 rounded border border-neutral-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-neutral-200 bg-neutral-100 text-xs text-neutral-400">
                                —
                              </div>
                            )}
                            <span className="font-semibold text-neutral-950">{title}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{col.handle}</td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={col.is_published ? 'success' : 'neutral'}>
                            {col.is_published ? t('common.published') : t('common.hidden')}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-end text-neutral-700">
                          {col.products_count ?? 0}
                        </td>
                        <td className="px-4 py-3 text-end text-neutral-600">{col.sort_order}</td>
                        {(canUpdate || canDelete) ? (
                          <td className="px-4 py-3 text-end">
                            <div className="flex items-center justify-end gap-2">
                              {canUpdate ? (
                                <Link
                                  to={localizePath(`/admin/collections/${col.id}`)}
                                  className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                                >
                                  {t('common.edit')}
                                </Link>
                              ) : null}
                              {canDelete ? (
                                <AdminButton
                                  variant="danger"
                                  size="sm"
                                  onClick={() => setDeleteTarget(col)}
                                >
                                  {t('common.delete')}
                                </AdminButton>
                              ) : null}
                            </div>
                          </td>
                        ) : null}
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        message={t('common.confirmDeleteMessage', {
          name: deleteTarget ? pickLocalizedText(deleteTarget.title, locale) : '',
        })}
        isPending={deleteCollection.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
