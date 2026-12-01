import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLocale } from '@/lib/locale'
import { useOrdersQuery } from '../api/useAdminQueries'
import { useUrlListState } from '../hooks/useUrlListState'
import {
  AdminCard,
  AdminEmptyState,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminPagination,
  AdminSelect,
  StatusBadge,
} from '../components/AdminUI'
import type { OrderStatus } from '../types'
import { formatFilsAsAed } from '../utils/money'

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
]

function orderStatusTone(status: OrderStatus | string) {
  switch (status) {
    case 'delivered':
      return 'success'
    case 'confirmed':
    case 'shipped':
      return 'accent'
    case 'cancelled':
      return 'danger'
    default:
      return 'warning'
  }
}

export default function OrdersPage() {
  const { t } = useTranslation('admin')
  const { locale, localizePath } = useLocale()

  const { search, searchInput, setSearchInput, filters, setFilter, page, setPage } =
    useUrlListState({ filterKeys: ['status'] })
  const status = filters.status

  const { data, isLoading } = useOrdersQuery({
    q: search.trim(),
    status,
    page,
    per_page: 20,
  })

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('orders.title')} subtitle={t('orders.subtitle')} />

      <AdminCard>
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="orders-search" className="sr-only">
              {t('orders.searchPlaceholder')}
            </label>
            <AdminInput
              id="orders-search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
              }}
              placeholder={t('orders.searchPlaceholder')}
            />
          </div>
          <div className="w-full sm:w-48">
            <label htmlFor="orders-status-filter" className="sr-only">
              {t('orders.statusFilter')}
            </label>
            <AdminSelect
              id="orders-status-filter"
              value={status}
              onChange={(e) => {
                setFilter('status', e.target.value)
              }}
            >
              <option value="">{t('common.all')}</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`orders.statuses.${s}`)}
                </option>
              ))}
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
                    <th className="px-4 py-3 text-start font-semibold">
                      {t('orders.orderNumber')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold">
                      {t('orders.customer')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.status')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('dashboard.total')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('dashboard.date')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((order) => (
                    <tr key={order.id} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3 font-semibold text-neutral-950">
                        <Link
                          to={localizePath(`/admin/orders/${order.id}`)}
                          className="text-[#8a6d2b] hover:underline"
                        >
                          {order.number}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-neutral-900">
                          {order.user?.name || order.email}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {order.email} · {order.phone}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={orderStatusTone(order.status)}>
                          {t(`orders.statuses.${order.status}`, { defaultValue: order.status })}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-end font-semibold text-neutral-950">
                        {formatFilsAsAed(order.total, locale)}
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-600">
                        {order.created_at?.slice(0, 10) ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-end">
                        <Link
                          to={localizePath(`/admin/orders/${order.id}`)}
                          className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                        >
                          {t('forms.viewDetails')}
                        </Link>
                      </td>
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
    </div>
  )
}
