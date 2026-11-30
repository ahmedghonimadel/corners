import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { useBlogPostsQuery, useDeleteBlogPost } from '../api/useAdminQueries'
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
import type { AdminBlogPost } from '../types'
import { can } from '../utils/permissions'
import { extractApiError } from '../utils/validation'

export default function BlogPostsPage() {
  const { t } = useTranslation('admin')
  const { locale, localizePath } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()

  const { search, searchInput, setSearchInput, page, setPage } = useUrlListState()
  const [deleteTarget, setDeleteTarget] = useState<AdminBlogPost | null>(null)

  const { data, isLoading } = useBlogPostsQuery({ q: search.trim(), page, per_page: 20 })
  const deletePost = useDeleteBlogPost()

  const canCreate = can(user, 'blog.create')
  const canUpdate = can(user, 'blog.update')
  const canDelete = can(user, 'blog.delete')

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deletePost.mutateAsync(deleteTarget.id)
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
        title={t('blog.title')}
        subtitle={t('blog.subtitle')}
        actions={
          canCreate ? (
            <Link
              to={localizePath('/admin/blog-posts/new')}
              className="inline-flex items-center rounded-md bg-[#cebb8d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#bfa975]"
            >
              {t('blog.newPost')}
            </Link>
          ) : null
        }
      />

      <AdminCard>
        <div className="border-b border-neutral-200 p-4">
          <label htmlFor="blog-search" className="sr-only">
            {t('common.search')}
          </label>
          <AdminInput
            id="blog-search"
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
                    <th className="px-4 py-3 text-start font-semibold">{t('blog.titleLabel')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('blog.authorLabel')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.status')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('blog.publishedAtLabel')}</th>
                    {(canUpdate || canDelete) ? (
                      <th className="px-4 py-3 text-end font-semibold">{t('common.actions')}</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((post) => (
                    <tr key={post.id} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3 font-semibold text-neutral-950">
                        {pickLocalizedText(post.title, locale)}
                        <p className="text-xs font-normal text-neutral-500">{post.handle}</p>
                      </td>
                      <td className="px-4 py-3 text-neutral-700">{post.author ?? '—'}</td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={post.published_at ? 'success' : 'warning'}>
                          {post.published_at ? t('common.published') : t('common.draft')}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-600">
                        {post.published_at ? post.published_at.slice(0, 10) : '—'}
                      </td>
                      {(canUpdate || canDelete) ? (
                        <td className="px-4 py-3 text-end">
                          <div className="flex items-center justify-end gap-2">
                            {canUpdate ? (
                              <Link
                                to={localizePath(`/admin/blog-posts/${post.id}`)}
                                className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                              >
                                {t('common.edit')}
                              </Link>
                            ) : null}
                            {canDelete ? (
                              <AdminButton
                                variant="danger"
                                size="sm"
                                onClick={() => setDeleteTarget(post)}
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
        isPending={deletePost.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
