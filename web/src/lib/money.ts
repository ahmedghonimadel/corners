import type { Money } from '@/lib/api/types'

/**
 * Format minor-unit AED amount without currency symbol (e.g., "4,800.00").
 */
export function formatAmount(
  amountMinorUnits: number,
  locale: 'en' | 'ar' = 'en',
): string {
  const major = amountMinorUnits / 100
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    numberingSystem: 'latn',
  }).format(major)
}

/**
 * Format Money (minor units, AED) into a localized currency string (e.g., "AED 4,800.00").
 */
export function formatMoney(
  money: Money | null | undefined,
  locale: 'en' | 'ar' = 'en',
): string {
  if (!money) return ''
  const major = money.amount / 100
  const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
    style: 'currency',
    currency: money.currency || 'AED',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    numberingSystem: 'latn',
  }).format(major)
  return formatted.replace(/[\u00a0\u200f]/g, ' ').replace(/\s+/g, ' ').trim()
}
