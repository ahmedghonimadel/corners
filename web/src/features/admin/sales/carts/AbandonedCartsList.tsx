import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMe } from '@/features/account/hooks'
import { useLocale } from '@/lib/locale'
import { useAbandonedCartsQuery } from '../../api/salesCarts'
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
} from '../../components/AdminUI'
import { useUrlListState } from '../../hooks/useUrlListState'
import { aedToFilsOrNull, formatFilsAsAed } from '../../utils/money'
import { can } from '../../utils/permissions'
import { ContactActionButtons } from './ContactActionButtons'
import { FollowUpDialog } from './FollowUpDialog'
import { formatAbsoluteTimestamp, formatRelativeTime, outcomeBadgeTone } from './cartUtils'

export function AbandonedCartsList() {
  const { t } = useTranslation('admin-carts')
  const { locale, localizePath } = useLocale()
  const { data: user } = useMe()

  const { search, searchInput, setSearchInput, filters, setFilter, page, setPage } =
    useUrlListState({ filterKeys: ['status', 'min_value'] })

  const status = filters.status || 'all'
  const minValueInput = filters.min_value
  const minValueFils = aedToFilsOrNull(minValueInput)

  const [followUpCartId, setFollowUpCartId] = useState<number | null>(null)

  const { data, isLoading } = useAbandonedCartsQuery({
    search: search.trim(),
    status,
    min_value: minValueFils !== null && minValueFils > 0 ? minValueFils : undefined,
    page,
  })

  const canFollowUp = can(user, 'carts.follow_up')

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('title')} subtitle={t('subtitle')} />

      <AdminCard>
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <label htmlFor="abandoned-carts-search" className="sr-only">
              {t('searchPlaceholder')}
            </label>
            <AdminInput
              id="abandoned-carts-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('searchPlaceholder')}
            />
          </div>

          <div className="w-full sm:w-52">
            <label htmlFor="abandoned-carts-status" className="sr-only">
              {t('statusFilter')}
            </label>
            <AdminSelect
              id="abandoned-carts-status"
              value={status}
              onChange={(e) => setFilter('status', e.target.value === 'all' ? '' : e.target.value)}
            >
              <option value="all">{t('statuses.all')}</option>
              <option value="new">{t('statuses.new')}</option>
              <option value="followed_up">{t('statuses.followed_up')}</option>
            </AdminSelect>
          </div>

          <div className="w-full sm:w-40">
            <label htmlFor="abandoned-carts-min-value" className="sr-only">
              {t('minValueLabel')}
            </label>
            <AdminInput
              id="abandoned-carts-min-value"
              type="number"
              min={0}
              step={1}
              value={minValueInput}
              onChange={(e) => setFilter('min_value', e.target.value)}
              placeholder={t('minValuePlaceholder')}
            />
          </div>
        </div>

        {isLoading ? (
          <AdminLoadingState />
        ) : !data || data.data.length === 0 ? (
          <AdminEmptyState message={t('common.noResults')} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold">{t('table.customer')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('table.items')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('table.value')}</th>
                    <th className="px-4 py-3 text-start font-semibold">
                      {t('table.lastActivity')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold">{t('table.followUps')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('table.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((cart) => {
                    const firstProductTitle = cart.items_preview[0]?.title ?? null
                    const itemCountLabel =
                      cart.item_count === 1
                        ? t('table.itemsCountSingle')
                        : t('table.itemsCount', { count: cart.item_count })

                    return (
                      <tr key={cart.id} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3">
                          {cart.customer ? (
                            <div>
                              <Link
                                to={localizePath(`/admin/abandoned-carts/${cart.id}`)}
                                className="font-semibold text-neutral-950 hover:text-[#8a6d2b] hover:underline"
                              >
                                {cart.customer.name}
                              </Link>
                              <p className="text-xs text-neutral-500">{cart.customer.email}</p>
                              {cart.customer.phone ? (
                                <p className="text-xs text-neutral-600" dir="ltr">
                                  {cart.customer.phone}
                                </p>
                              ) : null}
                            </div>
                          ) : (
                            <div>
                              <StatusBadge tone="neutral">{t('table.guest')}</StatusBadge>
                              <p className="mt-1 text-xs text-neutral-400">{t('table.noContact')}</p>
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex shrink-0 items-center gap-1.5">
                              {cart.items_preview.map((item, idx) =>
                                item.image_url ? (
                                  <img
                                    key={`${cart.id}-thumb-${idx}`}
                                    src={item.image_url}
                                    alt={item.title}
                                    className="h-10 w-10 rounded border border-neutral-200 bg-white object-cover"
                                  />
                                ) : (
                                  <div
                                    key={`${cart.id}-thumb-${idx}`}
                                    className="flex h-10 w-10 items-center justify-center rounded border border-neutral-200 bg-neutral-100 text-xs text-neutral-400"
                                  >
                                    —
                                  </div>
                                ),
                              )}
                            </div>
                            <div className="min-w-0">
                              {firstProductTitle ? (
                                <p className="max-w-[200px] truncate font-medium text-neutral-900">
                                  {firstProductTitle}
                                </p>
                              ) : null}
                              <p className="text-xs text-neutral-500">{itemCountLabel}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-end font-semibold text-neutral-950">
                          {formatFilsAsAed(cart.value.amount, locale)}
                        </td>

                        <td
                          className="px-4 py-3 text-xs text-neutral-600"
                          title={formatAbsoluteTimestamp(cart.last_activity_at, locale)}
                        >
                          {formatRelativeTime(cart.last_activity_at, locale)}
                        </td>

                        <td className="px-4 py-3">
                          {cart.follow_up_count === 0 || !cart.latest_follow_up ? (
                            <StatusBadge tone="warning">
                              {t('table.neverFollowedUp')}
                            </StatusBadge>
                          ) : (
                            <div className="flex flex-col items-start gap-1">
                              <StatusBadge
                                tone={outcomeBadgeTone(cart.latest_follow_up.outcome)}
                              >
                                {t(`outcomes.${cart.latest_follow_up.outcome}`, {
                                  defaultValue: cart.latest_follow_up.outcome,
                                })}
                              </StatusBadge>
                              <span className="text-[11px] text-neutral-500">
                                {cart.follow_up_count === 1
                                  ? t('table.followUpCount', { count: 1 })
                                  : t('table.followUpCountPlural', { count: cart.follow_up_count })}
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-end">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <ContactActionButtons
                              customer={cart.customer}
                              firstProductTitle={firstProductTitle}
                              locale={locale}
                            />

                            {canFollowUp ? (
                              <AdminButton
                                variant="secondary"
                                size="sm"
                                onClick={() => setFollowUpCartId(cart.id)}
                              >
                                {t('actions.logFollowUp')}
                              </AdminButton>
                            ) : null}

                            <Link
                              to={localizePath(`/admin/abandoned-carts/${cart.id}`)}
                              className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                            >
                              {t('actions.viewDetails')}
                            </Link>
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

      <FollowUpDialog cartId={followUpCartId} onClose={() => setFollowUpCartId(null)} />
    </div>
  )
}
