import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLocale } from '@/lib/locale'
import type { TranslatableText } from '../types'

export function pickLocalizedText(
  value: TranslatableText | string | null | undefined,
  locale: 'en' | 'ar',
): string {
  if (!value) return ''
  if (typeof value === 'string') return value
  return value[locale] || value.en || value.ar || ''
}

export function AdminPageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1
          className="text-2xl font-semibold text-neutral-950"
          style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
        >
          {title}
        </h1>
        {subtitle ? <p className="mt-1 text-sm text-neutral-600">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function AdminCard({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`rounded-md border border-neutral-200 bg-white shadow-xs ${className}`}>
      {children}
    </div>
  )
}

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost'
type ButtonSize = 'sm' | 'md'

export function AdminButton({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}) {
  const variantClasses: Record<ButtonVariant, string> = {
    primary: 'bg-[#cebb8d] text-white hover:bg-[#bfa975] focus-visible:ring-[#cebb8d]',
    secondary: 'bg-neutral-950 text-white hover:bg-neutral-800 focus-visible:ring-neutral-950',
    outline: 'border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50 focus-visible:ring-neutral-500',
    danger: 'bg-[#f83a3a] text-white hover:bg-red-700 focus-visible:ring-red-600',
    ghost: 'bg-transparent text-neutral-700 hover:bg-neutral-100 focus-visible:ring-neutral-500',
  }

  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
  }

  return (
    <button
      type={type}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        variantClasses[variant],
        sizeClasses[size],
        className,
      ].join(' ')}
      {...props}
    />
  )
}

export function AdminInput({
  className = '',
  hasError = false,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }) {
  return (
    <input
      className={[
        'w-full rounded border bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2',
        hasError
          ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
          : 'border-neutral-300 focus:border-[#cebb8d] focus:ring-[#cebb8d]/30',
        className,
      ].join(' ')}
      {...props}
    />
  )
}

export function AdminTextarea({
  className = '',
  hasError = false,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }) {
  return (
    <textarea
      className={[
        'w-full rounded border bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2',
        hasError
          ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
          : 'border-neutral-300 focus:border-[#cebb8d] focus:ring-[#cebb8d]/30',
        className,
      ].join(' ')}
      {...props}
    />
  )
}

export function AdminSelect({
  className = '',
  hasError = false,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }) {
  return (
    <select
      className={[
        'w-full rounded border bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2',
        hasError
          ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
          : 'border-neutral-300 focus:border-[#cebb8d] focus:ring-[#cebb8d]/30',
        className,
      ].join(' ')}
      {...props}
    />
  )
}

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-neutral-800">
        {label}
        {required ? <span className="ms-1 text-red-500" aria-hidden="true">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="text-xs text-neutral-500">{hint}</p> : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  )
}

type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'accent'

export function StatusBadge({
  tone = 'neutral',
  children,
}: {
  tone?: BadgeTone
  children: ReactNode
}) {
  const toneClasses: Record<BadgeTone, string> = {
    success: 'bg-[#e0f4e8] text-[#007a31]',
    warning: 'bg-[#fff6e9] text-[#b46900]',
    danger: 'bg-[#fee7e7] text-[#c81e1e]',
    neutral: 'bg-neutral-100 text-neutral-700',
    accent: 'bg-[#fff8e7] text-[#8a6d2b] border border-[#cebb8d]/40',
  }

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${toneClasses[tone]}`}
    >
      {children}
    </span>
  )
}

export function AdminLoadingState() {
  const { t } = useTranslation('admin')
  return (
    <div className="flex items-center justify-center py-16 text-sm text-neutral-500" role="status">
      <span className="me-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#cebb8d] border-t-transparent" />
      <span>{t('common.loading')}</span>
    </div>
  )
}

export function AdminEmptyState({ message }: { message?: string }) {
  const { t } = useTranslation('admin')
  return (
    <div className="py-12 text-center text-sm text-neutral-500">
      {message ?? t('common.noResults')}
    </div>
  )
}

export function AdminPagination({
  currentPage,
  lastPage,
  total,
  onPageChange,
}: {
  currentPage: number
  lastPage: number
  total?: number
  onPageChange: (page: number) => void
}) {
  const { t } = useTranslation('admin')
  if (lastPage <= 1) return null

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-4 py-3 text-sm text-neutral-600">
      <div>
        <span>{t('common.pageOf', { current: currentPage, total: lastPage })}</span>
        {typeof total === 'number' ? (
          <span className="ms-2 text-neutral-400">({t('common.totalItems', { count: total })})</span>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <AdminButton
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          {t('common.previous')}
        </AdminButton>
        <AdminButton
          variant="outline"
          size="sm"
          disabled={currentPage >= lastPage}
          onClick={() => onPageChange(currentPage + 1)}
        >
          {t('common.next')}
        </AdminButton>
      </div>
    </div>
  )
}

export function ForbiddenScreen({
  requiredPermission,
  showDashboardLink = false,
}: {
  requiredPermission?: string
  showDashboardLink?: boolean
}) {
  const { t } = useTranslation('admin')
  const { localizePath } = useLocale()

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-md border border-neutral-200 bg-white p-8 text-center shadow-sm">
        <p className="text-4xl font-bold text-[#cebb8d]">{t('guard.forbiddenCode')}</p>
        <h1
          className="mt-2 text-2xl font-semibold text-neutral-950"
          style={{ fontFamily: 'var(--heading-font-family, Halant, serif)' }}
        >
          {t('guard.forbiddenTitle')}
        </h1>
        <p className="mt-2 text-sm text-neutral-600">{t('guard.forbiddenDescription')}</p>
        {requiredPermission ? (
          <p className="mt-3 rounded bg-neutral-100 px-3 py-1.5 font-mono text-xs text-neutral-600">
            {t('guard.missingPermission', { permission: requiredPermission })}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {showDashboardLink ? (
            <Link
              to={localizePath('/admin')}
              className="rounded-md bg-[#cebb8d] px-4 py-2 text-sm font-semibold text-white hover:bg-[#bfa975]"
            >
              {t('guard.backToDashboard')}
            </Link>
          ) : null}
          <Link
            to={localizePath('/')}
            className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
          >
            {t('guard.backToStore')}
          </Link>
        </div>
      </div>
    </div>
  )
}
