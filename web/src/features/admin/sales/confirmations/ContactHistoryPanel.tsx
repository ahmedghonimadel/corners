import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLocale } from '@/lib/locale'
import type { ContactAttempt } from '../../api/salesConfirmations'
import { AdminButton, AdminCard, StatusBadge } from '../../components/AdminUI'
import { LogContactAttemptDialog } from './LogContactAttemptDialog'
import { formatShortDateTime, outcomeTone } from './outcomeTone'

export interface ContactHistoryPanelProps {
  orderId: number
  orderNumber: string
  orderStatus: string
  canConfirm: boolean
  attempts?: ContactAttempt[]
}

export function ContactHistoryPanel({
  orderId,
  orderNumber,
  orderStatus,
  canConfirm,
  attempts = [],
}: ContactHistoryPanelProps) {
  const { t } = useTranslation('admin-confirmations')
  const { locale, localizePath } = useLocale()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sessionAttempts, setSessionAttempts] = useState<ContactAttempt[]>([])

  const displayedAttempts = sessionAttempts.length > 0 ? [...sessionAttempts, ...attempts] : attempts

  return (
    <AdminCard className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900">{t('history.title')}</h3>
          <p className="mt-0.5 text-xs text-neutral-500">{t('history.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canConfirm && orderStatus === 'pending' ? (
            <>
              <AdminButton variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
                {t('history.logAttempt')}
              </AdminButton>
              <Link
                to={localizePath(`/admin/order-confirmations?search=${encodeURIComponent(orderNumber)}`)}
                className="rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
              >
                {t('history.openQueue')}
              </Link>
            </>
          ) : null}
        </div>
      </div>

      {displayedAttempts.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-500">{t('history.empty')}</p>
      ) : (
        <ul className="mt-4 divide-y divide-neutral-100">
          {displayedAttempts.map((attempt, idx) => (
            <li key={attempt.id ?? `${attempt.created_at}-${idx}`} className="py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={outcomeTone(attempt.outcome)}>
                    {t(`outcomes.${attempt.outcome}`, { defaultValue: attempt.outcome })}
                  </StatusBadge>
                  <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">
                    {t(`channels.${attempt.channel}`, { defaultValue: attempt.channel })}
                  </span>
                  {attempt.staff_name ? (
                    <span className="text-xs text-neutral-500">
                      {t('byStaff', { name: attempt.staff_name })}
                    </span>
                  ) : null}
                </div>
                <span className="text-xs text-neutral-500">
                  {formatShortDateTime(attempt.created_at, locale)}
                </span>
              </div>
              {attempt.callback_at ? (
                <p className="mt-1 text-xs font-medium text-[#400112]">
                  {t('history.callbackScheduled', {
                    time: formatShortDateTime(attempt.callback_at, locale),
                  })}
                </p>
              ) : null}
              {attempt.note ? (
                <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-700">{attempt.note}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <LogContactAttemptDialog
        open={dialogOpen}
        order={{ id: orderId, number: orderNumber }}
        onClose={() => setDialogOpen(false)}
        onLogged={(updated) => {
          if (updated.latest_attempt) {
            setSessionAttempts((prev) => [updated.latest_attempt!, ...prev])
          }
        }}
      />
    </AdminCard>
  )
}
