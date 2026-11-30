import { useCallback, useEffect } from 'react'
import { Link, useLocation, type LinkProps } from 'react-router'
import { useTranslation } from 'react-i18next'

export type Locale = 'en' | 'ar'
export type TextDirection = 'ltr' | 'rtl'

export function getLocaleFromPath(pathname: string): Locale {
  return pathname === '/ar' || pathname.startsWith('/ar/') ? 'ar' : 'en'
}

export function stripLocalePrefix(pathname: string): string {
  if (pathname === '/ar' || pathname === '/ar/') {
    return '/'
  }
  if (pathname.startsWith('/ar/')) {
    return pathname.slice(3) || '/'
  }
  return pathname || '/'
}

const EXTERNAL_PROTOCOL_RE = /^(https?:\/\/|mailto:|tel:|\/\/)/i

export function localizePath(path: string, locale: Locale): string {
  if (!path) {
    return locale === 'ar' ? '/ar' : '/'
  }
  if (EXTERNAL_PROTOCOL_RE.test(path) || path.startsWith('#')) {
    return path
  }

  // Split path, search, and hash
  const hashIndex = path.indexOf('#')
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : ''
  const withoutHash = hashIndex >= 0 ? path.slice(0, hashIndex) : path

  const queryIndex = withoutHash.indexOf('?')
  const search = queryIndex >= 0 ? withoutHash.slice(queryIndex) : ''
  const rawPathname = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash

  const normalized = rawPathname.startsWith('/') ? rawPathname : `/${rawPathname}`
  const stripped = stripLocalePrefix(normalized)

  if (locale === 'ar') {
    const arPath = stripped === '/' ? '/ar' : `/ar${stripped}`
    return `${arPath}${search}${hash}`
  }

  return `${stripped}${search}${hash}`
}

export function useLocale() {
  const { pathname, search, hash } = useLocation()
  const locale: Locale = getLocaleFromPath(pathname)
  const dir: TextDirection = locale === 'ar' ? 'rtl' : 'ltr'

  const localize = useCallback(
    (path: string) => localizePath(path, locale),
    [locale],
  )

  const switchLocalePath = useCallback(
    (targetLocale: Locale) => localizePath(`${pathname}${search}${hash}`, targetLocale),
    [pathname, search, hash],
  )

  return {
    locale,
    dir,
    localizePath: localize,
    switchLocalePath,
  }
}

export function LocaleSync() {
  const { locale, dir } = useLocale()
  const { i18n } = useTranslation()

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = dir
    if (i18n.language !== locale) {
      void i18n.changeLanguage(locale)
    }
  }, [locale, dir, i18n])

  return null
}

export function LocalizedLink({ to, ...props }: LinkProps) {
  const { localizePath: localize } = useLocale()
  const resolvedTo =
    typeof to === 'string'
      ? localize(to)
      : {
          ...to,
          pathname: to.pathname ? localize(to.pathname) : undefined,
        }

  return <Link to={resolvedTo} {...props} />
}
