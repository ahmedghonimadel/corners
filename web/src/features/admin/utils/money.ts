function toFils(numeric: number): number {
  return Math.sign(numeric) * Math.round((Math.abs(numeric) + Number.EPSILON) * 100)
}

/**
 * Converts an AED decimal amount (e.g. "129.50" or 129.5) to integer minor units (fils).
 * Returns 0 for empty or invalid non-numeric input.
 */
export function aedToFils(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0
  const numeric = typeof value === 'number' ? value : Number(String(value).trim())
  if (!Number.isFinite(numeric)) return 0
  return toFils(numeric)
}

/**
 * Converts an optional AED decimal amount to integer fils, or null if blank.
 */
export function aedToFilsOrNull(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null
  const str = String(value).trim()
  if (str === '') return null
  const numeric = Number(str)
  if (!Number.isFinite(numeric)) return null
  return toFils(numeric)
}

/**
 * Converts integer minor units (fils) to a fixed 2-decimal AED string for form inputs.
 */
export function filsToAed(fils: number | null | undefined): string {
  if (fils === null || fils === undefined || !Number.isFinite(fils)) return ''
  return (fils / 100).toFixed(2)
}

/**
 * Formats integer fils as a localized AED currency string.
 */
export function formatFilsAsAed(fils: number, locale: 'en' | 'ar' = 'en'): string {
  const amount = fils / 100
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
    style: 'currency',
    currency: 'AED',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
