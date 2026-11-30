import type {
  ClientLeadActivityType,
  LeadSortOption,
  LeadSource,
  LeadStatus,
} from '../../api/salesLeads'

export const LEAD_STATUSES: readonly LeadStatus[] = [
  'new',
  'contacted',
  'qualified',
  'quoted',
  'won',
  'lost',
]

export const LEAD_SOURCES: readonly LeadSource[] = [
  'contact_form',
  'whatsapp',
  'instagram',
  'phone',
  'walk_in',
  'referral',
  'other',
]

export const CLIENT_ACTIVITY_TYPES: readonly ClientLeadActivityType[] = [
  'note',
  'call',
  'whatsapp',
  'email',
  'meeting',
]

export const LEAD_SORTS: readonly LeadSortOption[] = [
  '-created_at',
  'next_follow_up',
  '-estimated_value',
]

export function leadStatusTone(
  status: LeadStatus | string,
): 'success' | 'warning' | 'danger' | 'neutral' | 'accent' {
  switch (status) {
    case 'won':
      return 'success'
    case 'lost':
      return 'danger'
    case 'qualified':
    case 'quoted':
      return 'warning'
    case 'new':
      return 'accent'
    default:
      return 'neutral'
  }
}

export function formatRelativeTime(
  isoDate: string | null | undefined,
  locale: 'en' | 'ar',
): string {
  if (!isoDate) return '—'
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return '—'

  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000)
  const absSeconds = Math.abs(diffSeconds)

  const rtf = new Intl.RelativeTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
    numeric: 'auto',
  })

  if (absSeconds < 60) {
    return rtf.format(diffSeconds, 'second')
  }

  const diffMinutes = Math.round(diffSeconds / 60)
  if (Math.abs(diffMinutes) < 60) {
    return rtf.format(diffMinutes, 'minute')
  }

  const diffHours = Math.round(diffMinutes / 60)
  if (Math.abs(diffHours) < 24) {
    return rtf.format(diffHours, 'hour')
  }

  const diffDays = Math.round(diffHours / 24)
  if (Math.abs(diffDays) < 30) {
    return rtf.format(diffDays, 'day')
  }

  const diffMonths = Math.round(diffDays / 30)
  return rtf.format(diffMonths, 'month')
}

export function formatAbsoluteTimestamp(
  isoDate: string | null | undefined,
  locale: 'en' | 'ar',
): string {
  if (!isoDate) return ''
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function toDateTimeLocalInput(isoDate: string | null | undefined): string {
  if (!isoDate) return ''
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fromDateTimeLocalInput(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const date = new Date(trimmed)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}
