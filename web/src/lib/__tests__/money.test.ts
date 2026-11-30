import { describe, expect, it } from 'vitest'
import { formatAmount, formatMoney } from '@/lib/money'

describe('formatMoney', () => {
  it('formats minor-unit AED amounts in English locale', () => {
    expect(formatMoney({ amount: 480000, currency: 'AED' }, 'en')).toBe('AED 4,800.00')
    expect(formatMoney({ amount: 75000, currency: 'AED' }, 'en')).toBe('AED 750.00')
    expect(formatMoney({ amount: 0, currency: 'AED' }, 'en')).toBe('AED 0.00')
  })

  it('formats minor-unit AED amounts in Arabic locale with Latin digits', () => {
    const formatted = formatMoney({ amount: 125050, currency: 'AED' }, 'ar')
    expect(formatted).toContain('1,250.50')
  })

  it('returns empty string for null or undefined money', () => {
    expect(formatMoney(null, 'en')).toBe('')
    expect(formatMoney(undefined, 'ar')).toBe('')
  })
})

describe('formatAmount', () => {
  it('formats numeric amount without currency symbol', () => {
    expect(formatAmount(90000, 'en')).toBe('900.00')
    expect(formatAmount(123456, 'en')).toBe('1,234.56')
  })
})
