import type { ContactOutcome } from '../../api/salesConfirmations'

export function outcomeTone(outcome: ContactOutcome | string | null | undefined) {
  switch (outcome) {
    case 'confirmed':
      return 'success' as const
    case 'no_answer':
      return 'warning' as const
    case 'callback_requested':
      return 'accent' as const
    case 'wrong_number':
    case 'cancelled':
      return 'danger' as const
    default:
      return 'neutral' as const
  }
}

export function formatShortDateTime(iso: string | null | undefined, locale: 'en' | 'ar'): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    numberingSystem: 'latn',
  }).format(date)
}

export function isCallbackDue(callbackAt: string | null | undefined): boolean {
  if (!callbackAt) return false
  const ms = new Date(callbackAt).getTime()
  return Number.isFinite(ms) && ms <= Date.now()
}
