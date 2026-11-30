import { describe, expect, it } from 'vitest'
import {
  aedToFils,
  aedToFilsOrNull,
  filsToAed,
  formatFilsAsAed,
} from '../utils/money'

describe('admin AED/fils conversion helpers', () => {
  it('converts AED decimals to integer fils without float drift', () => {
    expect(aedToFils('129.50')).toBe(12950)
    expect(aedToFils(19.99)).toBe(1999)
    expect(aedToFils('1.005')).toBe(101)
    expect(aedToFils(0)).toBe(0)
  })

  it('returns 0 for empty or invalid inputs in aedToFils', () => {
    expect(aedToFils('')).toBe(0)
    expect(aedToFils(null)).toBe(0)
    expect(aedToFils(undefined)).toBe(0)
    expect(aedToFils('not-a-number')).toBe(0)
  })

  it('converts optional AED strings to fils or null', () => {
    expect(aedToFilsOrNull('')).toBeNull()
    expect(aedToFilsOrNull('   ')).toBeNull()
    expect(aedToFilsOrNull(null)).toBeNull()
    expect(aedToFilsOrNull('249.75')).toBe(24975)
    expect(aedToFilsOrNull('0')).toBe(0)
  })

  it('formats fils back to fixed 2-decimal AED string for form inputs', () => {
    expect(filsToAed(12950)).toBe('129.50')
    expect(filsToAed(50)).toBe('0.50')
    expect(filsToAed(null)).toBe('')
  })

  it('formats fils as localized AED currency display', () => {
    const formatted = formatFilsAsAed(12950, 'en')
    expect(formatted).toContain('129.50')
  })
})
