import { describe, expect, it } from 'vitest'
import {
  getLocaleFromPath,
  localizePath,
  stripLocalePrefix,
} from '@/lib/locale'

describe('localizePath', () => {
  it('prefixes internal paths with /ar for Arabic locale', () => {
    expect(localizePath('/', 'ar')).toBe('/ar')
    expect(localizePath('/collections/mirrors', 'ar')).toBe('/ar/collections/mirrors')
    expect(localizePath('products/vase', 'ar')).toBe('/ar/products/vase')
  })

  it('strips /ar prefix for English locale', () => {
    expect(localizePath('/ar', 'en')).toBe('/')
    expect(localizePath('/ar/', 'en')).toBe('/')
    expect(localizePath('/ar/collections/lighting', 'en')).toBe('/collections/lighting')
  })

  it('preserves query strings and hashes across locales', () => {
    expect(localizePath('/search?q=mirror#top', 'ar')).toBe('/ar/search?q=mirror#top')
    expect(localizePath('/ar/search?q=mirror#top', 'en')).toBe('/search?q=mirror#top')
  })

  it('does not double-prefix /ar paths when targeting ar', () => {
    expect(localizePath('/ar/cart', 'ar')).toBe('/ar/cart')
  })

  it('leaves external URLs, mailto, tel, and hash-only links unchanged', () => {
    expect(localizePath('https://wa.me/971585200899', 'ar')).toBe(
      'https://wa.me/971585200899',
    )
    expect(localizePath('mailto:info@shaghafhome.com', 'ar')).toBe(
      'mailto:info@shaghafhome.com',
    )
    expect(localizePath('#main', 'ar')).toBe('#main')
  })
})

describe('getLocaleFromPath & stripLocalePrefix', () => {
  it('detects locale from pathname', () => {
    expect(getLocaleFromPath('/')).toBe('en')
    expect(getLocaleFromPath('/collections/all')).toBe('en')
    expect(getLocaleFromPath('/ar')).toBe('ar')
    expect(getLocaleFromPath('/ar/collections/all')).toBe('ar')
    expect(getLocaleFromPath('/art-wall')).toBe('en')
  })

  it('strips /ar prefix cleanly', () => {
    expect(stripLocalePrefix('/ar')).toBe('/')
    expect(stripLocalePrefix('/ar/pages/contact')).toBe('/pages/contact')
    expect(stripLocalePrefix('/pages/contact')).toBe('/pages/contact')
  })
})
