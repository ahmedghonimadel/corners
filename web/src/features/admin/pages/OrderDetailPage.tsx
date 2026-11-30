import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { useOrderQuery, useUpdateOrderStatus } from '../api/useAdminQueries'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminLoadingState,
  AdminPageHeader,
  AdminSelect,
  FormField,
  StatusBadge,
} from '../components/AdminUI'
import { useToast } from '../components/ToastContext'
import type { ContactAttempt } from '../api/salesConfirmations'
import { ContactHistoryPanel } from '../sales/confirmations/ContactHistoryPanel'
import type { OrderStatus } from '../types'
import { formatFilsAsAed } from '../utils/money'
import { can } from '../utils/permissions'
import { extractApiError, getFieldError, type ValidationErrors } from '../utils/validation'

const ALLOWED_NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ['pending', 'confirmed', 'cancelled'],
  confirmed: ['confirmed', 'shipped', 'cancelled'],
  shipped: ['shipped', 'delivered', 'cancelled'],
  delivered: ['delivered'],
  cancelled: ['cancelled'],
}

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

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { t } = useTranslation('admin')
  const { locale, localizePath } = useLocale()
  const { data: user } = useMe()
  const { showToast } = useToast()

  const { data: order, isLoading } = useOrderQuery(id)
  const updateStatus = useUpdateOrderStatus(id ?? '')
  const canUpdate = can(user, 'orders.update')
  const canConfirm = can(user, 'orders.confirm')

  const [nextStatus, setNextStatus] = useState<OrderStatus>('pending')
  const [fieldErrors, setFieldErrors] = useState<ValidationErrors>({})

  useEffect(() => {
    if (!order) return
    setNextStatus(order.status)
    setFieldErrors({})
  }, [order])

  if (isLoading) {
    return <AdminLoadingState />
  }

  if (!order) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title={t('orders.title')}
          actions={
            <Link
              to={localizePath('/admin/orders')}
              className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
            >
              {t('common.back')}
            </Link>
          }
        />
        <AdminCard className="p-6">
          <AdminEmptyState />
        </AdminCard>
      </div>
    )
  }

  const allowedOptions = ALLOWED_NEXT[order.status] ?? [order.status]

  const handleStatusSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!canUpdate) return
    setFieldErrors({})
    try {
      await updateStatus.mutateAsync(nextStatus)
      showToast(t('common.savedSuccess'), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('common.errorGeneric'))
      setFieldErrors(parsed.fieldErrors)
      showToast(parsed.message, 'error')
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('orders.orderDetail', { number: order.number })}
        subtitle={order.created_at ? order.created_at.slice(0, 16).replace('T', ' ') : undefined}
        actions={
          <Link
            to={localizePath('/admin/orders')}
            className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
          >
            {t('common.back')}
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <AdminCard>
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
              <h2
                className="text-lg font-semibold text-neutral-950"
                style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
              >
                {t('orders.items')}
              </h2>
              <StatusBadge tone={orderStatusTone(order.status)}>
                {t(`orders.statuses.${order.status}`, { defaultValue: order.status })}
              </StatusBadge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold">{t('products.product')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('orders.unitPrice')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('orders.quantity')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('orders.lineTotal')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {(order.items ?? []).map((item, idx) => (
                    <tr key={item.id ?? idx}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-neutral-900">{item.title}</p>
                        {item.variant_title ? (
                          <p className="text-xs text-neutral-500">{item.variant_title}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-end text-neutral-700">
                        {formatFilsAsAed(item.unit_price, locale)}
                      </td>
                      <td className="px-4 py-3 text-end text-neutral-700">{item.quantity}</td>
                      <td className="px-4 py-3 text-end font-medium text-neutral-950">
                        {formatFilsAsAed(item.line_total, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-2 border-t border-neutral-200 bg-neutral-50/50 px-6 py-4 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>{t('orders.subtotal')}</span>
                <span>{formatFilsAsAed(order.subtotal, locale)}</span>
              </div>
              <div className="flex justify-between text-neutral-600">
                <span>{t('orders.shipping')}</span>
                <span>{formatFilsAsAed(order.shipping, locale)}</span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 text-base font-bold text-neutral-950">
                <span>{t('orders.grandTotal')}</span>
                <span>{formatFilsAsAed(order.total, locale)}</span>
              </div>
            </div>
          </AdminCard>

          {order.notes ? (
            <AdminCard className="p-6">
              <h3 className="text-sm font-semibold text-neutral-900">{t('orders.notes')}</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-700">{order.notes}</p>
            </AdminCard>
          ) : null}

          <ContactHistoryPanel
            orderId={order.id}
            orderNumber={order.number}
            orderStatus={order.status}
            canConfirm={canConfirm}
            attempts={(order as { contact_attempts?: ContactAttempt[] }).contact_attempts}
          />
        </div>

        <div className="space-y-6">
          {canUpdate ? (
            <AdminCard className="p-6">
              <form onSubmit={handleStatusSubmit} className="space-y-4">
                <FormField
                  label={t('orders.updateStatus')}
                  htmlFor="order-status-select"
                  error={getFieldError(fieldErrors, 'status')}
                >
                  <AdminSelect
                    id="order-status-select"
                    value={nextStatus}
                    disabled={allowedOptions.length <= 1}
                    hasError={Boolean(getFieldError(fieldErrors, 'status'))}
                    onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                  >
                    {allowedOptions.map((s) => (
                      <option key={s} value={s}>
                        {t(`orders.statuses.${s}`)}
                      </option>
                    ))}
                  </AdminSelect>
                </FormField>

                <AdminButton
                  type="submit"
                  disabled={
                    updateStatus.isPending ||
                    allowedOptions.length <= 1 ||
                    nextStatus === order.status
                  }
                  className="w-full"
                >
                  {updateStatus.isPending ? t('common.saving') : t('orders.updateStatus')}
                </AdminButton>
              </form>
            </AdminCard>
          ) : null}

          <AdminCard className="space-y-3 p-6 text-sm">
            <h3 className="font-semibold text-neutral-900">{t('orders.customer')}</h3>
            {order.user ? <p className="font-medium text-neutral-900">{order.user.name}</p> : null}
            <p className="text-neutral-600">{order.email}</p>
            <p className="text-neutral-600" dir="ltr">
              {order.phone}
            </p>
            <p className="pt-2 text-xs text-neutral-500">
              {t('orders.paymentMethod')}: {t('orders.cod')}
            </p>
          </AdminCard>

          <AdminCard className="space-y-2 p-6 text-sm">
            <h3 className="font-semibold text-neutral-900">{t('orders.shippingAddress')}</h3>
            <dl className="space-y-1 text-neutral-700">
              {Object.entries(order.shipping_address ?? {}).map(([key, value]) => (
                <div key={key} className="flex justify-between gap-3">
                  <dt className="capitalize text-neutral-500">{key.replace(/_/g, ' ')}</dt>
                  <dd className="text-end font-medium">{String(value)}</dd>
                </div>
              ))}
            </dl>
          </AdminCard>
        </div>
      </div>
    </div>
  )
}
