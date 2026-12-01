import { useTranslation } from 'react-i18next'
import type { Locale } from '../types'
import { hasLocaleErrors, type ValidationErrors } from '../utils/validation'

export interface LocaleTabsProps {
  activeLocale: Locale
  onChange: (locale: Locale) => void
  fieldErrors?: ValidationErrors
  className?: string
}

export function LocaleTabs({
  activeLocale,
  onChange,
  fieldErrors = {},
  className = '',
}: LocaleTabsProps) {
  const { t } = useTranslation('admin')
  const enHasError = hasLocaleErrors(fieldErrors, 'en')
  const arHasError = hasLocaleErrors(fieldErrors, 'ar')

  return (
    <div
      role="tablist"
      aria-label={t('common.translationRequired')}
      className={`inline-flex rounded-md border border-neutral-200 bg-neutral-100 p-1 ${className}`}
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeLocale === 'en'}
        onClick={() => onChange('en')}
        className={[
          'inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#cebb8d] focus-visible:outline-none',
          activeLocale === 'en'
            ? 'bg-white text-neutral-950 shadow-xs'
            : 'text-neutral-600 hover:text-neutral-950',
        ].join(' ')}
      >
        <span>{t('common.englishTab')}</span>
        {enHasError ? (
          <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
        ) : null}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeLocale === 'ar'}
        onClick={() => onChange('ar')}
        className={[
          'inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-[#cebb8d] focus-visible:outline-none',
          activeLocale === 'ar'
            ? 'bg-white text-neutral-950 shadow-xs'
            : 'text-neutral-600 hover:text-neutral-950',
        ].join(' ')}
      >
        <span>{t('common.arabicTab')}</span>
        {arHasError ? (
          <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
        ) : null}
      </button>
    </div>
  )
}
