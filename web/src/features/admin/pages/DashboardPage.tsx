import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { useDashboardQuery } from '../api/useAdminQueries'
import {
  AdminCard,
  AdminEmptyState,
  AdminLoadingState,
  AdminPageHeader,
  StatusBadge,
} from '../components/AdminUI'
import type { OrderStatus } from '../types'
import { formatFilsAsAed } from '../utils/money'
import { can } from '../utils/permissions'

function getOrderStatusTone(status: OrderStatus | string) {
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

export default function DashboardPage() {
  const { t } = useTranslation('admin')
  const { locale, localizePath } = useLocale()
  const { data: user } = useMe()
  const { data: stats, isLoading, isError } = useDashboardQuery()

  const canViewOrders = can(user, 'orders.view')

  if (isLoading) {
    return <AdminLoadingState />
  }

  if (isError || !stats) {
    return (
      <div>
        <AdminPageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />
        <AdminCard className="p-6">
          <p className="text-sm text-red-600">{t('common.errorGeneric')}</p>
        </AdminCard>
      </div>
    )
  }

  const statCards = [
    { label: t('dashboard.ordersToday'), value: String(stats.orders_today ?? 0) },
    { label: t('dashboard.ordersMonth'), value: String(stats.orders_month ?? 0) },
    {
      label: t('dashboard.revenueMonth'),
      value: formatFilsAsAed(stats.revenue_month ?? 0, locale),
    },
    ...(typeof stats.pending_orders === 'number'
      ? [{ label: t('dashboard.pendingOrders'), value: String(stats.pending_orders) }]
      : typeof stats.revenue_today === 'number'
        ? [
            {
              label: t('dashboard.revenueToday'),
              value: formatFilsAsAed(stats.revenue_today, locale),
            },
          ]
        : typeof stats.total_products === 'number'
          ? [{ label: t('dashboard.totalProducts'), value: String(stats.total_products) }]
          : []),
  ]

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />

      <section aria-label={t('dashboard.title')} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <AdminCard key={card.label} className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              {card.label}
            </p>
            <p
              className="mt-2 text-2xl font-bold text-neutral-950"
              style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
            >
              {card.value}
            </p>
          </AdminCard>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <AdminCard className="lg:col-span-2">
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
            <h2
              className="text-lg font-semibold text-neutral-950"
              style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
            >
              {t('dashboard.latestOrders')}
            </h2>
            {canViewOrders ? (
              <Link
                to={localizePath('/admin/orders')}
                className="text-xs font-semibold text-[#8a6d2b] hover:underline"
              >
                {t('dashboard.viewAllOrders')}
              </Link>
            ) : null}
          </div>

          {!stats.latest_orders || stats.latest_orders.length === 0 ? (
            <AdminEmptyState message={t('dashboard.noOrders')} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold">{t('dashboard.orderNumber')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('dashboard.customer')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('common.status')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('dashboard.total')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {stats.latest_orders.map((order) => (
                    <tr key={order.id ?? order.number} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3 font-medium text-neutral-950">
                        {canViewOrders && order.id ? (
                          <Link
                            to={localizePath(`/admin/orders/${order.id}`)}
                            className="text-[#8a6d2b] hover:underline"
                          >
                            {order.number}
                          </Link>
                        ) : (
                          order.number
                        )}
                      </td>
                      <td className="px-4 py-3 text-neutral-600">{order.email}</td>
                      <td className="px-4 py-3">
                        <StatusBadge tone={getOrderStatusTone(order.status)}>
                          {t(`orders.statuses.${order.status}`, { defaultValue: order.status })}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-end font-medium text-neutral-950">
                        {formatFilsAsAed(order.total, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>

        <AdminCard>
          <div className="border-b border-neutral-200 px-5 py-4">
            <h2
              className="text-lg font-semibold text-neutral-950"
              style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
            >
              {t('dashboard.topProducts')}
            </h2>
          </div>

          {!stats.top_products || stats.top_products.length === 0 ? (
            <AdminEmptyState message={t('dashboard.noTopProducts')} />
          ) : (
            <ul className="divide-y divide-neutral-100">
              {stats.top_products.map((item, idx) => {
                const qty = item.total_qty ?? item.quantity ?? 0
                return (
                  <li
                    key={`${item.product_id ?? 'p'}-${idx}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                  >
                    <span className="truncate font-medium text-neutral-800">{item.title}</span>
                    <span className="shrink-0 rounded bg-[#fff8e7] px-2 py-0.5 text-xs font-semibold text-[#8a6d2b]">
                      {qty} {t('dashboard.sold')}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  )
}
