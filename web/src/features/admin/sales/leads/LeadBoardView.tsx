import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import type { Lead, LeadStatus } from '../../api/salesLeads'
import { AdminSelect, StatusBadge } from '../../components/AdminUI'
import { LeadSourceBadge } from './LeadSourceBadge'
import {
  LEAD_STATUSES,
  formatAbsoluteTimestamp,
  formatRelativeTime,
  leadStatusTone,
} from './leadUtils'

export interface LeadBoardViewProps {
  leads: Lead[]
  canUpdate: boolean
  updatingLeadId: number | null
  onStatusChange: (lead: Lead, nextStatus: LeadStatus) => void
}

export function LeadBoardView({
  leads,
  canUpdate,
  updatingLeadId,
  onStatusChange,
}: LeadBoardViewProps) {
  const { t } = useTranslation('admin-leads')
  const { locale, localizePath } = useLocale()

  const grouped = useMemo(() => {
    const map: Record<LeadStatus, Lead[]> = {
      new: [],
      contacted: [],
      qualified: [],
      quoted: [],
      won: [],
      lost: [],
    }
    for (const lead of leads) {
      if (map[lead.status]) {
        map[lead.status].push(lead)
      }
    }
    return map
  }, [leads])

  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {LEAD_STATUSES.map((status) => {
        const items = grouped[status]
        return (
          <section
            key={status}
            data-testid={`board-column-${status}`}
            aria-label={t(`statuses.${status}`)}
            className="flex w-72 shrink-0 flex-col rounded-md border border-neutral-200 bg-[#f9f8f5] xl:w-auto xl:min-w-[215px] xl:flex-1"
          >
            <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-3 py-2.5 rounded-t-md">
              <StatusBadge tone={leadStatusTone(status)}>
                {t(`statuses.${status}`)}
              </StatusBadge>
              <span className="text-xs font-bold text-neutral-600">{items.length}</span>
            </header>

            <div className="flex flex-1 flex-col gap-2.5 p-2.5">
              {items.length === 0 ? (
                <p className="py-6 text-center text-xs text-neutral-400">
                  {t('board.emptyColumn')}
                </p>
              ) : (
                items.map((lead) => (
                  <article
                    key={lead.id}
                    data-testid={`lead-card-${lead.id}`}
                    className="space-y-2 rounded-md border border-neutral-200 bg-white p-3 shadow-2xs transition-shadow hover:shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={localizePath(`/admin/leads/${lead.id}`)}
                        className="font-semibold text-neutral-950 hover:text-[#400112] hover:underline"
                      >
                        {lead.name}
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <LeadSourceBadge source={lead.source} />
                      {lead.estimated_value ? (
                        <span className="text-xs font-semibold text-neutral-900">
                          {formatMoney(lead.estimated_value, locale)}
                        </span>
                      ) : null}
                    </div>

                    {lead.interest ? (
                      <p className="line-clamp-2 text-xs text-neutral-600">{lead.interest}</p>
                    ) : null}

                    <div className="space-y-1 border-t border-neutral-100 pt-2 text-[11px]">
                      <div className="flex items-center justify-between gap-2 text-neutral-500">
                        <span>{t('fields.assignee')}</span>
                        <span className="truncate font-medium text-neutral-800">
                          {lead.assignee?.name ?? t('card.unassigned')}
                        </span>
                      </div>

                      {lead.next_follow_up_at ? (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-neutral-500">{t('card.nextFollowUp')}</span>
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
                        </div>
                      ) : null}
                    </div>

                    {canUpdate ? (
                      <div className="pt-1">
                        <AdminSelect
                          aria-label={t('card.changeStatus', { name: lead.name })}
                          value={lead.status}
                          disabled={updatingLeadId === lead.id}
                          onChange={(e) => onStatusChange(lead, e.target.value as LeadStatus)}
                          className="py-1 text-xs"
                        >
                          {LEAD_STATUSES.map((opt) => (
                            <option key={opt} value={opt}>
                              {t(`statuses.${opt}`)}
                            </option>
                          ))}
                        </AdminSelect>
                      </div>
                    ) : null}
                  </article>
                ))
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
