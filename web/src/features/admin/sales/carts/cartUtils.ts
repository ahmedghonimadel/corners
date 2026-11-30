import type { AbandonedCartCustomer, FollowUpOutcome } from '../../api/salesCarts'
import { telLink, whatsAppLink } from '../../utils/whatsapp'

export const FOLLOW_UP_OUTCOMES: readonly FollowUpOutcome[] = [
  'contacted',
  'no_answer',
  'not_interested',
  'converted',
  'invalid_number',
]

export function outcomeBadgeTone(
  outcome: FollowUpOutcome | string,
): 'success' | 'warning' | 'danger' | 'neutral' | 'accent' {
  switch (outcome) {
    case 'converted':
      return 'success'
    case 'contacted':
      return 'accent'
    case 'no_answer':
      return 'warning'
    case 'invalid_number':
      return 'danger'
    default:
      return 'neutral'
  }
}

export function buildStoreUrl(locale: 'en' | 'ar'): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://shaghafhome.com'
  return locale === 'ar' ? `${origin}/ar` : origin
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

export interface CartContactLinks {
  whatsappHref: string | null
  callHref: string | null
  disabledReasonKey: 'actions.disabledGuestTooltip' | 'actions.disabledInvalidPhoneTooltip' | null
}

export function getCartContactLinks(
  customer: AbandonedCartCustomer | null,
  whatsappMessage: string,
): CartContactLinks {
  if (!customer) {
    return {
      whatsappHref: null,
      callHref: null,
      disabledReasonKey: 'actions.disabledGuestTooltip',
    }
  }

  const whatsappHref = whatsAppLink(customer.phone, whatsappMessage)
  const callHref = telLink(customer.phone)

  if (!whatsappHref || !callHref) {
    return {
      whatsappHref: null,
      callHref: null,
      disabledReasonKey: 'actions.disabledInvalidPhoneTooltip',
    }
  }

  return {
    whatsappHref,
    callHref,
    disabledReasonKey: null,
  }
}
