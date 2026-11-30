import { useId, type ReactNode } from 'react'

type HoneypotInputProps = {
  value: string
  onChange: (value: string) => void
}

/**
 * Hidden honeypot field ("website") to catch automated form spam without affecting users or screen readers.
 */
export function HoneypotInput({ value, onChange }: HoneypotInputProps) {
  const inputId = useId()

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -z-10 h-0 w-0 overflow-hidden opacity-0"
    >
      <label htmlFor={inputId}>Website</label>
      <input
        id={inputId}
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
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
