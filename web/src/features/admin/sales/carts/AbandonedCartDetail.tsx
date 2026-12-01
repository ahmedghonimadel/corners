import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { useAbandonedCartQuery } from '../../api/salesCarts'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminLoadingState,
  AdminPageHeader,
  StatusBadge,
} from '../../components/AdminUI'
import { formatFilsAsAed } from '../../utils/money'
import { can } from '../../utils/permissions'
import { ContactActionButtons } from './ContactActionButtons'
import { FollowUpDialog } from './FollowUpDialog'
import { formatAbsoluteTimestamp, formatRelativeTime, outcomeBadgeTone } from './cartUtils'

export function AbandonedCartDetail() {
  const { id } = useParams<{ id: string }>()
  const { t } = useTranslation('admin-carts')
  const { locale, localizePath } = useLocale()
  const { data: user } = useMe()

  const { data: cart, isLoading } = useAbandonedCartQuery(id)
  const [dialogOpen, setDialogOpen] = useState(false)

  const canFollowUp = can(user, 'carts.follow_up')

  if (isLoading) {
    return <AdminLoadingState />
  }

  if (!cart) {
    return (
      <div className="space-y-6">
        <AdminPageHeader
          title={t('title')}
          actions={
            <Link
              to={localizePath('/admin/abandoned-carts')}
              className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
            >
              {t('actions.back')}
            </Link>
          }
        />
        <AdminCard className="p-6">
          <AdminEmptyState message={t('detail.notFound')} />
        </AdminCard>
      </div>
    )
  }

  const firstProductTitle = cart.items[0]?.title ?? null

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('detail.title', { id: cart.id })}
        subtitle={t('detail.lastActivityLabel', {
          time: formatRelativeTime(cart.last_activity_at, locale),
        })}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canFollowUp ? (
              <AdminButton variant="primary" onClick={() => setDialogOpen(true)}>
                {t('actions.logFollowUp')}
              </AdminButton>
            ) : null}
            <Link
              to={localizePath('/admin/abandoned-carts')}
              className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
            >
              {t('actions.back')}
            </Link>
          </div>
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
                {t('detail.itemsTitle')}
              </h2>
              <span className="text-xs font-medium text-neutral-500">
                {cart.item_count === 1
                  ? t('table.itemsCountSingle')
                  : t('table.itemsCount', { count: cart.item_count })}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold">{t('detail.productCol')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('detail.unitPriceCol')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('detail.quantityCol')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('detail.lineTotalCol')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {cart.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.title}
                              className="h-12 w-12 shrink-0 rounded border border-neutral-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-neutral-200 bg-neutral-100 text-xs text-neutral-400">
                              —
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-neutral-900">{item.title}</p>
                            {item.variant_title ? (
                              <p className="text-xs text-neutral-500">{item.variant_title}</p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-end text-neutral-700">
                        {formatFilsAsAed(item.unit_price.amount, locale)}
                      </td>
                      <td className="px-4 py-3 text-end text-neutral-700">{item.quantity}</td>
                      <td className="px-4 py-3 text-end font-semibold text-neutral-950">
                        {formatFilsAsAed(item.line_total.amount, locale)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between border-t border-neutral-200 bg-neutral-50/50 px-6 py-4 text-base font-bold text-neutral-950">
              <span>{t('detail.cartTotal')}</span>
              <span>{formatFilsAsAed(cart.value.amount, locale)}</span>
            </div>
          </AdminCard>

          <AdminCard className="p-6">
            <h2
              className="text-lg font-semibold text-neutral-950"
              style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
            >
              {t('detail.historyTitle')}
            </h2>

            {cart.follow_ups.length === 0 ? (
              <p className="mt-4 text-sm text-neutral-500">{t('detail.noHistory')}</p>
            ) : (
              <ol className="mt-4 space-y-4 border-s-2 border-neutral-200 ps-4">
                {cart.follow_ups.map((attempt) => (
                  <li key={attempt.id} className="relative">
                    <span
                      className="absolute -start-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#400112]"
                      aria-hidden="true"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge tone={outcomeBadgeTone(attempt.outcome)}>
                          {t(`outcomes.${attempt.outcome}`, { defaultValue: attempt.outcome })}
                        </StatusBadge>
                        <span className="text-xs text-neutral-500">
                          {t('detail.staffLabel', {
                            name: attempt.staff_name ?? t('detail.unknownStaff'),
                          })}
                        </span>
                      </div>
                      <time
                        dateTime={attempt.created_at}
                        title={formatAbsoluteTimestamp(attempt.created_at, locale)}
                        className="text-xs text-neutral-500"
                      >
                        {formatRelativeTime(attempt.created_at, locale)}
                      </time>
                    </div>
                    {attempt.note ? (
                      <p className="mt-1.5 whitespace-pre-wrap text-sm text-neutral-700">
                        {attempt.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </AdminCard>
        </div>

        <div className="space-y-6">
          <AdminCard className="space-y-3 p-6 text-sm">
            <h3 className="font-semibold text-neutral-900">{t('detail.customerTitle')}</h3>

            {cart.customer ? (
              <>
                <p className="font-medium text-neutral-950">{cart.customer.name}</p>
                <p className="text-neutral-600">{cart.customer.email}</p>
                {cart.customer.phone ? (
                  <p className="text-neutral-700" dir="ltr">
                    {cart.customer.phone}
                  </p>
                ) : (
                  <p className="text-xs text-neutral-400">{t('table.noContact')}</p>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <StatusBadge tone="neutral">{t('table.guest')}</StatusBadge>
                <p className="text-xs text-neutral-500">{t('detail.guestNotice')}</p>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <ContactActionButtons
                customer={cart.customer}
                firstProductTitle={firstProductTitle}
                locale={locale}
              />
            </div>
          </AdminCard>
        </div>
      </div>

      <FollowUpDialog cartId={dialogOpen ? cart.id : null} onClose={() => setDialogOpen(false)} />
    </div>
  )
}
