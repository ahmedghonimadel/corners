import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { useDeleteProduct, useProductsQuery } from '../api/useAdminQueries'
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
import type { AdminProduct, ProductStatus } from '../types'
import { formatFilsAsAed } from '../utils/money'
import { can } from '../utils/permissions'
import { extractApiError } from '../utils/validation'

function statusTone(status: ProductStatus) {
  switch (status) {
    case 'active':
      return 'success'
    case 'draft':
      return 'warning'
    default:
      return 'neutral'
  }
}

export default function ProductsPage() {
  const { t } = useTranslation('admin')
  const { locale, localizePath } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()

  const { search, searchInput, setSearchInput, filters, setFilter, page, setPage } =
    useUrlListState({ filterKeys: ['status'] })
  const status = filters.status
  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null)

  const { data, isLoading } = useProductsQuery({ q: search.trim(), status, page, per_page: 15 })
  const deleteProduct = useDeleteProduct()

  const canCreate = can(user, 'products.create')
  const canUpdate = can(user, 'products.update')
  const canDelete = can(user, 'products.delete')

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteProduct.mutateAsync(deleteTarget.id)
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
        title={t('products.title')}
        subtitle={t('products.subtitle')}
        actions={
          canCreate ? (
            <Link
              to={localizePath('/admin/products/new')}
              className="inline-flex items-center rounded-md bg-[#cebb8d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#bfa975]"
            >
              {t('products.newProduct')}
            </Link>
          ) : null
        }
      />

      <AdminCard>
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="product-search" className="sr-only">
              {t('products.searchPlaceholder')}
            </label>
            <AdminInput
              id="product-search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
              }}
              placeholder={t('products.searchPlaceholder')}
            />
          </div>
          <div className="w-full sm:w-48">
            <label htmlFor="product-status-filter" className="sr-only">
              {t('products.statusFilter')}
            </label>
            <AdminSelect
              id="product-status-filter"
              value={status}
              onChange={(e) => {
                setFilter('status', e.target.value)
              }}
            >
              <option value="">{t('common.all')}</option>
              <option value="active">{t('common.active')}</option>
              <option value="draft">{t('common.draft')}</option>
              <option value="archived">{t('common.archived')}</option>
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
                    <th className="px-4 py-3 text-start font-semibold">{t('products.product')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('products.sku')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.status')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('products.price')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('products.stock')}</th>
                    {(canUpdate || canDelete) ? (
                      <th className="px-4 py-3 text-end font-semibold">{t('common.actions')}</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((product) => {
                    const title = pickLocalizedText(product.title, locale)
                    const thumb = product.images?.[0]?.url
                    return (
                      <tr key={product.id} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={title}
                                className="h-10 w-10 shrink-0 rounded border border-neutral-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-neutral-200 bg-neutral-100 text-xs text-neutral-400">
                                —
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-neutral-950">{title}</p>
                              <p className="truncate text-xs text-neutral-500">{product.handle}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-neutral-600">{product.sku ?? '—'}</td>
                        <td className="px-4 py-3">
                          <StatusBadge tone={statusTone(product.status)}>
                            {t(`common.${product.status}`, { defaultValue: product.status })}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-end font-medium text-neutral-950">
                          {formatFilsAsAed(product.price, locale)}
                        </td>
                        <td className="px-4 py-3 text-end">
                          <StatusBadge tone={product.stock > 0 ? 'success' : 'danger'}>
                            {product.stock}
                          </StatusBadge>
                        </td>
                        {(canUpdate || canDelete) ? (
                          <td className="px-4 py-3 text-end">
                            <div className="flex items-center justify-end gap-2">
                              {canUpdate ? (
                                <Link
                                  to={localizePath(`/admin/products/${product.id}`)}
                                  className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                                >
                                  {t('common.edit')}
                                </Link>
                              ) : null}
                              {canDelete ? (
                                <AdminButton
                                  variant="danger"
                                  size="sm"
                                  onClick={() => setDeleteTarget(product)}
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
          name: deleteTarget
            ? pickLocalizedText(deleteTarget.title, locale)
            : t('products.deleteProductName'),
        })}
        isPending={deleteProduct.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
