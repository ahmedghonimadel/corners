import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import {
  useDeleteReview,
  useReviewsQuery,
  useUpdateReview,
} from '../api/useAdminQueries'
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
import type { AdminReview } from '../types'
import { can } from '../utils/permissions'
import { extractApiError } from '../utils/validation'

export default function ReviewsPage() {
  const { t } = useTranslation('admin')
  const { locale } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()

  const { search, searchInput, setSearchInput, filters, setFilter, page, setPage } =
    useUrlListState({ filterKeys: ['is_published'] })
  const publishedFilter = filters.is_published
  const [deleteTarget, setDeleteTarget] = useState<AdminReview | null>(null)

  const { data, isLoading } = useReviewsQuery({
    q: search.trim(),
    is_published: publishedFilter,
    page,
    per_page: 20,
  })

  const updateReview = useUpdateReview()
  const deleteReview = useDeleteReview()
  const canModerate = can(user, 'reviews.moderate')

  const handleTogglePublish = async (review: AdminReview) => {
    try {
      await updateReview.mutateAsync({
        id: review.id,
        is_published: !review.is_published,
      })
      showToast(t('reviews.moderationUpdated'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteReview.mutateAsync(deleteTarget.id)
      showToast(t('common.deletedSuccess'), 'success')
      setDeleteTarget(null)
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('reviews.title')} subtitle={t('reviews.subtitle')} />

      <AdminCard>
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="reviews-search" className="sr-only">
              {t('common.search')}
            </label>
            <AdminInput
              id="reviews-search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
              }}
              placeholder={t('common.search')}
            />
          </div>
          <div className="w-full sm:w-48">
            <label htmlFor="reviews-visibility" className="sr-only">
              {t('reviews.publishedFilter')}
            </label>
            <AdminSelect
              id="reviews-visibility"
              value={publishedFilter}
              onChange={(e) => {
                setFilter('is_published', e.target.value)
              }}
            >
              <option value="">{t('common.all')}</option>
              <option value="true">{t('common.published')}</option>
              <option value="false">{t('common.hidden')}</option>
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
                    <th className="px-4 py-3 text-start font-semibold">{t('reviews.product')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('reviews.author')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('reviews.rating')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('reviews.content')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.status')}</th>
                    {canModerate ? (
                      <th className="px-4 py-3 text-end font-semibold">{t('common.actions')}</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((review) => (
                    <tr key={review.id} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3 font-medium text-neutral-900">
                        {review.product
                          ? pickLocalizedText(review.product.title, locale)
                          : `#${review.product_id}`}
                      </td>
                      <td className="px-4 py-3 text-neutral-700">{review.author_name}</td>
                      <td className="px-4 py-3 text-[#ffb74a] font-semibold">
                        {'★'.repeat(review.rating)}
                        <span className="text-neutral-300">
                          {'★'.repeat(Math.max(0, 5 - review.rating))}
                        </span>
                      </td>
                      <td className="max-w-md px-4 py-3">
                        {review.title ? (
                          <p className="font-semibold text-neutral-900">{review.title}</p>
                        ) : null}
                        <p className="line-clamp-2 text-xs text-neutral-600">{review.body}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={review.is_published ? 'success' : 'warning'}>
                          {review.is_published ? t('common.published') : t('common.hidden')}
                        </StatusBadge>
                      </td>
                      {canModerate ? (
                        <td className="px-4 py-3 text-end">
                          <div className="flex items-center justify-end gap-2">
                            <AdminButton
                              variant="outline"
                              size="sm"
                              disabled={updateReview.isPending}
                              onClick={() => handleTogglePublish(review)}
                            >
                              {review.is_published ? t('reviews.unpublish') : t('reviews.publish')}
                            </AdminButton>
                            <AdminButton
                              variant="danger"
                              size="sm"
                              onClick={() => setDeleteTarget(review)}
                            >
                              {t('common.delete')}
                            </AdminButton>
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
          name: deleteTarget?.author_name ?? '',
        })}
        isPending={deleteReview.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
