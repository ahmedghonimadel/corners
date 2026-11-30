import type { Locale } from '@/lib/locale'

const EXTERNAL_URL_RE = /^(https?:\/\/|mailto:|tel:|\/\/)/i

export function isExternalUrl(url: string): boolean {
  return EXTERNAL_URL_RE.test(url)
}

export function resolveMediaUrl(url: unknown): string {
  if (typeof url !== 'string' || !url.trim()) return ''
  const trimmed = url.trim()
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed
  }
  return `/${trimmed}`
}

export function readLocalizedString(value: unknown, locale: Locale = 'en'): string {
  if (typeof value === 'string') return value
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    const localized = record[locale] ?? record.en ?? record.ar
    return typeof localized === 'string' ? localized : ''
  }
  return ''
}

export function readNumber(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

export function formatBlogDate(dateStr: string, locale: Locale): string {
  if (!dateStr) return ''
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(dateStr)
    ? dateStr.replace(' ', 'T')
    : dateStr
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return dateStr
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}
