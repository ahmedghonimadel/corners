import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import type { Lead } from '../../api/salesLeads'
import type { PaginationMeta } from '../../types'
import { AdminEmptyState, AdminPagination, StatusBadge } from '../../components/AdminUI'
import { LeadSourceBadge } from './LeadSourceBadge'
import {
  formatAbsoluteTimestamp,
  formatRelativeTime,
  leadStatusTone,
} from './leadUtils'

export interface LeadListViewProps {
  leads: Lead[]
  meta?: PaginationMeta
  onPageChange: (page: number) => void
}

export function LeadListView({ leads, meta, onPageChange }: LeadListViewProps) {
  const { t } = useTranslation('admin-leads')
  const { locale, localizePath } = useLocale()

  if (leads.length === 0) {
    return <AdminEmptyState message={t('common.noResults')} />
  }

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-start text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-xs uppercase text-neutral-500">
            <tr>
              <th className="px-4 py-3 text-start font-semibold">{t('table.lead')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('table.source')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('table.status')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('table.interest')}</th>
              <th className="px-4 py-3 text-end font-semibold">{t('table.value')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('table.assignee')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('table.nextFollowUp')}</th>
              <th className="px-4 py-3 text-end font-semibold">{t('table.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {leads.map((lead) => (
              <tr key={lead.id} className="hover:bg-neutral-50/70">
                <td className="px-4 py-3">
                  <div>
                    <Link
                      to={localizePath(`/admin/leads/${lead.id}`)}
                      className="font-semibold text-neutral-950 hover:text-[#8a6d2b] hover:underline"
                    >
                      {lead.name}
                    </Link>
                    {lead.phone ? (
                      <p className="text-xs text-neutral-600" dir="ltr">
                        {lead.phone}
                      </p>
                    ) : null}
                    {lead.email ? (
                      <p className="text-xs text-neutral-500" dir="ltr">
                        {lead.email}
                      </p>
                    ) : null}
                  </div>
                </td>

                <td className="px-4 py-3">
                  <LeadSourceBadge source={lead.source} />
                </td>

                <td className="px-4 py-3">
                  <StatusBadge tone={leadStatusTone(lead.status)}>
                    {t(`statuses.${lead.status}`)}
                  </StatusBadge>
                </td>

                <td className="max-w-[220px] px-4 py-3">
                  <p className="truncate text-xs text-neutral-700">
                    {lead.interest || t('common.notSet')}
                  </p>
                </td>

                <td className="px-4 py-3 text-end font-semibold text-neutral-950">
                  {lead.estimated_value
                    ? formatMoney(lead.estimated_value, locale)
                    : t('common.notSet')}
                </td>

                <td className="px-4 py-3 text-xs text-neutral-700">
                  {lead.assignee?.name ?? t('common.unassigned')}
                </td>

                <td className="px-4 py-3 text-xs">
                  {lead.next_follow_up_at ? (
                    <div className="flex flex-col items-start gap-0.5">
                      <time
                        dateTime={lead.next_follow_up_at}
                        title={formatAbsoluteTimestamp(lead.next_follow_up_at, locale)}
                        className={
                          lead.is_overdue
                            ? 'font-semibold text-[#c81e1e]'
                            : 'text-neutral-700'
                        }
                      >
                        {formatRelativeTime(lead.next_follow_up_at, locale)}
                      </time>
                      {lead.is_overdue ? (
                        <StatusBadge tone="danger">{t('table.overdue')}</StatusBadge>
                      ) : null}
                    </div>
                  ) : (
                    <span className="text-neutral-400">{t('table.noFollowUp')}</span>
                  )}
                </td>

                <td className="px-4 py-3 text-end">
                  <Link
                    to={localizePath(`/admin/leads/${lead.id}`)}
                    className="inline-flex rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    {t('actions.viewDetails')}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta ? (
        <AdminPagination
          currentPage={meta.current_page}
          lastPage={meta.last_page}
          total={meta.total}
          onPageChange={onPageChange}
        />
      ) : null}
    </>
  )
}
