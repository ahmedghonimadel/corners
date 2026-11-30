import { useTranslation } from 'react-i18next'
import { useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import type { LeadSummary } from '../../api/salesLeads'
import { AdminCard, StatusBadge } from '../../components/AdminUI'
import { LEAD_STATUSES, leadStatusTone } from './leadUtils'

export interface LeadSummaryStripProps {
  summary: LeadSummary | undefined
  isLoading: boolean
}

export function LeadSummaryStrip({ summary, isLoading }: LeadSummaryStripProps) {
  const { t } = useTranslation('admin-leads')
  const { locale } = useLocale()

  if (isLoading && !summary) {
    return (
      <div className="grid gap-3 sm:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((idx) => (
          <AdminCard key={idx} className="h-20 animate-pulse bg-neutral-50 p-4" >
            <span className="sr-only">{t('common.loading')}</span>
          </AdminCard>
        ))}
      </div>
    )
  }

  if (!summary) return null

  const wonCountLabel =
    summary.won_this_month.count === 1
      ? t('summary.leadsCountSingle')
      : t('summary.leadsCount', { count: summary.won_this_month.count })

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminCard className="flex items-center justify-between p-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              {t('summary.overdue')}
            </p>
            <p
              className={`mt-1 text-2xl font-bold ${
                summary.overdue > 0 ? 'text-[#c81e1e]' : 'text-neutral-950'
              }`}
            >
              {summary.overdue}
            </p>
          </div>
          {summary.overdue > 0 ? (
            <StatusBadge tone="danger">{t('table.overdue')}</StatusBadge>
          ) : null}
        </AdminCard>

        <AdminCard className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            {t('summary.dueToday')}
          </p>
          <p className="mt-1 text-2xl font-bold text-neutral-950">{summary.due_today}</p>
        </AdminCard>

        <AdminCard className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            {t('summary.wonThisMonth')}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-2xl font-bold text-[#007a31]">
              {formatMoney(summary.won_this_month.value, locale)}
            </p>
            <span className="text-xs font-medium text-neutral-500">{wonCountLabel}</span>
          </div>
        </AdminCard>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {LEAD_STATUSES.map((status) => {
          const item = summary.by_status[status]
          if (!item) return null
          return (
            <AdminCard key={status} className="p-3">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge tone={leadStatusTone(status)}>
                  {t(`statuses.${status}`)}
                </StatusBadge>
                <span className="text-sm font-bold text-neutral-950">{item.count}</span>
              </div>
              <p className="mt-2 text-xs font-medium text-neutral-600">
                {formatMoney(item.value, locale)}
              </p>
            </AdminCard>
          )
        })}
      </div>
    </div>
  )
}
