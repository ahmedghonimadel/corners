import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import {
  useLogContactAttempt,
  useOrderConfirmationsQuery,
  type ContactChannel,
  type OrderConfirmationRow,
} from '../api/salesConfirmations'
import {
  AdminButton,
  AdminCard,
  AdminEmptyState,
  AdminInput,
  AdminLoadingState,
  AdminPageHeader,
  AdminPagination,
  StatusBadge,
} from '../components/AdminUI'
import { useToast } from '../components/ToastContext'
import { useUrlListState } from '../hooks/useUrlListState'
import { CancelOrderDialog } from '../sales/confirmations/CancelOrderDialog'
import { LogContactAttemptDialog } from '../sales/confirmations/LogContactAttemptDialog'
import {
  formatShortDateTime,
  isCallbackDue,
  outcomeTone,
} from '../sales/confirmations/outcomeTone'
import { extractApiError } from '../utils/validation'
import { telLink, whatsAppLink } from '../utils/whatsapp'

type QueueFilterChip = '' | 'none' | 'no_answer' | 'callbacks_due'

const FILTER_CHIPS: readonly { key: QueueFilterChip; labelKey: string }[] = [
  { key: '', labelKey: 'filters.all' },
  { key: 'none', labelKey: 'filters.none' },
  { key: 'no_answer', labelKey: 'filters.noAnswer' },
  { key: 'callbacks_due', labelKey: 'filters.callbacksDue' },
]

function splitAgeHours(ageHours: number): { days: number; hours: number } {
  return {
    days: Math.floor(ageHours / 24),
    hours: ageHours % 24,
  }
}

function formatLocation(emirate: string | null, city: string | null): string {
  if (emirate && city && emirate !== city) {
    return `${emirate} — ${city}`
  }
  return emirate || city || '—'
}

export default function OrderConfirmationsPage() {
  const { t } = useTranslation('admin-confirmations')
  const { locale, localizePath } = useLocale()
  const { showToast } = useToast()

  const { search, searchInput, setSearchInput, filters, setFilter, page, setPage } =
    useUrlListState({ filterKeys: ['filter'] })

  const activeFilter = (filters.filter || '') as QueueFilterChip
  const outcomeParam =
    activeFilter === 'none' || activeFilter === 'no_answer' ? activeFilter : undefined
  const dueParam = activeFilter === 'callbacks_due' ? 'callbacks_due' : undefined

  const { data, isLoading } = useOrderConfirmationsQuery({
    search: search.trim() || undefined,
    outcome: outcomeParam,
    due: dueParam,
    page,
  })

  const logAttempt = useLogContactAttempt()

  const [lastChannels, setLastChannels] = useState<Record<number, ContactChannel>>({})
  const [confirmingOrderId, setConfirmingOrderId] = useState<number | null>(null)
  const [logDialogOrder, setLogDialogOrder] = useState<OrderConfirmationRow | null>(null)
  const [cancelDialogOrder, setCancelDialogOrder] = useState<OrderConfirmationRow | null>(null)

  const rememberChannel = (orderId: number, channel: ContactChannel) => {
    setLastChannels((prev) => ({ ...prev, [orderId]: channel }))
  }

  const handleQuickConfirm = async (row: OrderConfirmationRow) => {
    setConfirmingOrderId(row.id)
    try {
      await logAttempt.mutateAsync({
        orderId: row.id,
        channel: lastChannels[row.id] ?? 'call',
        outcome: 'confirmed',
      })
      showToast(t('toasts.confirmed', { number: row.number }), 'success')
    } catch (error) {
      const parsed = extractApiError(error, t('toasts.error'))
      showToast(parsed.message, 'error')
    } finally {
      setConfirmingOrderId(null)
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t('title')} subtitle={t('subtitle')} />

      <AdminCard>
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <label htmlFor="confirmations-search" className="sr-only">
                {t('searchPlaceholder')}
              </label>
              <AdminInput
                id="confirmations-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t('searchPlaceholder')}
              />
            </div>

            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label={t('filters.label')}
            >
              {FILTER_CHIPS.map((chip) => {
                const isActive = activeFilter === chip.key
                return (
                  <button
                    key={chip.key || 'all'}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setFilter('filter', chip.key)}
                    className={[
                      'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#400112] focus-visible:outline-none',
                      isActive
                        ? 'bg-neutral-950 text-white'
                        : 'border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50',
                    ].join(' ')}
                  >
                    {t(chip.labelKey)}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {isLoading ? (
          <AdminLoadingState />
        ) : !data || data.data.length === 0 ? (
          <AdminEmptyState message={t('empty')} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold">{t('table.order')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('table.customer')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('table.emirate')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('table.total')}</th>
                    <th className="px-4 py-3 text-start font-semibold">{t('table.age')}</th>
                    <th className="px-4 py-3 text-center font-semibold">{t('table.attempts')}</th>
                    <th className="px-4 py-3 text-start font-semibold">
                      {t('table.latestOutcome')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold">{t('table.callback')}</th>
                    <th className="px-4 py-3 text-end font-semibold">{t('table.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {data.data.map((row) => {
                    const formattedTotal = formatMoney(row.total, locale)
                    const waMessage = t('whatsappMessage', {
                      number: row.number,
                      count: row.item_count,
                      total: formattedTotal,
                    })
                    const waHref = whatsAppLink(row.phone, waMessage)
                    const callHref = telLink(row.phone)
                    const isOverdueAge = row.age_hours > 24
                    const callbackAt = row.latest_attempt?.callback_at
                    const callbackDue = isCallbackDue(callbackAt)
                    const isRowConfirming = confirmingOrderId === row.id && logAttempt.isPending

                    return (
                      <tr key={row.id} className="align-top hover:bg-neutral-50/70">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Link
                            to={localizePath(`/admin/orders/${row.id}`)}
                            className="font-semibold text-[#400112] hover:underline"
                          >
                            {row.number}
                          </Link>
                          <p className="mt-0.5 text-xs text-neutral-500">
                            {t('itemCount', { count: row.item_count })}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-medium text-neutral-900">{row.customer_name}</p>
                          <p className="text-xs text-neutral-500">{row.email}</p>
                          <p className="text-xs text-neutral-600" dir="ltr">
                            {row.phone}
                          </p>
                        </td>

                        <td className="px-4 py-3 text-neutral-700">
                          {formatLocation(row.emirate, row.city)}
                        </td>

                        <td className="px-4 py-3 text-end font-semibold whitespace-nowrap text-neutral-950">
                          {formattedTotal}
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={
                                isOverdueAge
                                  ? 'font-semibold text-[#c81e1e]'
                                  : 'text-neutral-700'
                              }
                            >
                              {row.age_hours >= 24
                                ? t('ageDaysHours', splitAgeHours(row.age_hours))
                                : t('ageHours', { hours: row.age_hours })}
                            </span>
                            {isOverdueAge ? (
                              <StatusBadge tone="danger">{t('overdueAgeBadge')}</StatusBadge>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-4 py-3 text-center">
                          <StatusBadge tone={row.attempts_count > 0 ? 'accent' : 'neutral'}>
                            {t('attemptsCount', { count: row.attempts_count })}
                          </StatusBadge>
                        </td>

                        <td className="px-4 py-3">
                          {row.latest_attempt ? (
                            <div className="space-y-1">
                              <StatusBadge tone={outcomeTone(row.latest_attempt.outcome)}>
                                {t(`outcomes.${row.latest_attempt.outcome}`, {
                                  defaultValue: row.latest_attempt.outcome,
                                })}
                              </StatusBadge>
                              {row.latest_attempt.staff_name ? (
                                <p className="text-xs text-neutral-500">
                                  {t('byStaff', { name: row.latest_attempt.staff_name })}
                                </p>
                              ) : null}
                              {row.latest_attempt.note ? (
                                <p className="max-w-xs truncate text-xs text-neutral-600">
                                  {row.latest_attempt.note}
                                </p>
                              ) : null}
                            </div>
                          ) : (
                            <StatusBadge tone="neutral">{t('neverContacted')}</StatusBadge>
                          )}
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          {callbackAt ? (
                            <div className="space-y-1">
                              <p
                                className={
                                  callbackDue
                                    ? 'text-xs font-semibold text-[#c81e1e]'
                                    : 'text-xs text-neutral-700'
                                }
                              >
                                {formatShortDateTime(callbackAt, locale)}
                              </p>
                              {callbackDue ? (
                                <StatusBadge tone="warning">{t('callbackDueBadge')}</StatusBadge>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-xs text-neutral-400">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3 text-end">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {waHref ? (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => rememberChannel(row.id, 'whatsapp')}
                                className="inline-flex items-center rounded border border-emerald-600/40 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                              >
                                {t('actions.whatsapp')}
                              </a>
                            ) : null}

                            {callHref ? (
                              <a
                                href={callHref}
                                onClick={() => rememberChannel(row.id, 'call')}
                                className="inline-flex items-center rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
                              >
                                {t('actions.call')}
                              </a>
                            ) : null}

                            <AdminButton
                              variant="outline"
                              size="sm"
                              onClick={() => setLogDialogOrder(row)}
                            >
                              {t('actions.logResult')}
                            </AdminButton>

                            <AdminButton
                              variant="primary"
                              size="sm"
                              disabled={logAttempt.isPending}
                              onClick={() => {
                                void handleQuickConfirm(row)
                              }}
                            >
                              {isRowConfirming ? t('logDialog.submitting') : t('actions.confirmOrder')}
                            </AdminButton>

                            <AdminButton
                              variant="danger"
                              size="sm"
                              disabled={logAttempt.isPending}
                              onClick={() => setCancelDialogOrder(row)}
                            >
                              {t('actions.cancelOrder')}
                            </AdminButton>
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

      <LogContactAttemptDialog
        open={logDialogOrder !== null}
        order={logDialogOrder}
        initialChannel={logDialogOrder ? (lastChannels[logDialogOrder.id] ?? 'call') : 'call'}
        onClose={() => setLogDialogOrder(null)}
      />

      <CancelOrderDialog
        open={cancelDialogOrder !== null}
        order={cancelDialogOrder}
        initialChannel={cancelDialogOrder ? (lastChannels[cancelDialogOrder.id] ?? 'call') : 'call'}
        onClose={() => setCancelDialogOrder(null)}
      />
    </div>
  )
}
