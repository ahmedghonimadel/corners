import type { ReactNode } from 'react'

/**
 * Validates that `value` is a safe same-site relative path suitable for a post-login
 * redirect (e.g. the `redirect` search param or `location.state.from`). Only a single
 * leading "/" is accepted — protocol-relative ("//evil.com"), backslash-based
 * ("/\\evil.com"), and absolute URLs ("https://evil.com", "javascript:...") are rejected.
 */
export function safeRedirectPath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0) return null
  if (value.includes('\\')) return null
  if (!value.startsWith('/') || value.startsWith('//')) return null

  try {
    const resolved = new URL(value, window.location.origin)
    if (resolved.origin !== window.location.origin) return null
  } catch {
    return null
  }

  return value
}

type StatusAlertProps = {
  variant: 'error' | 'success'
  children: ReactNode
}

export function StatusAlert({ variant, children }: StatusAlertProps) {
  const styles =
    variant === 'error'
      ? 'border-red-200 bg-[rgb(var(--error-background))] text-[rgb(var(--error-text))]'
      : 'border-emerald-200 bg-[rgb(var(--success-background))] text-[rgb(var(--success-text))]'

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded border px-4 py-3 text-sm font-medium ${styles}`}
    >
      {children}
    </div>
  )
}

type FieldErrorTextProps = {
  id?: string
  error?: string
}

export function FieldErrorText({ id, error }: FieldErrorTextProps) {
  if (!error) return null
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-[rgb(var(--error-text))]">
      {error}
    </p>
  )
}
