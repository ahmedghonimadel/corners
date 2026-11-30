import { useId, type SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type SelectOption = {
  label: string
  value: string
  disabled?: boolean
}

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  error?: string
  options?: SelectOption[]
  containerClassName?: string
}

export function Select({
  label,
  error,
  options,
  id,
  className,
  containerClassName,
  children,
  ...props
}: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={selectId} className="text-sm font-semibold text-black">
          {label}
        </label>
      ) : null}
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        className={cn(
          'select',
          error && 'border-[rgb(var(--error-text))] focus:border-[rgb(var(--error-text))]',
          className,
        )}
        {...props}
      >
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      {error ? (
        <p className="text-xs text-[rgb(var(--error-text))]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
