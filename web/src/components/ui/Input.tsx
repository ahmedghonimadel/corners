import { useId, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
  containerClassName?: string
}

export function Input({
  label,
  error,
  id,
  className,
  containerClassName,
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={inputId} className="text-sm font-semibold text-black">
          {label}
        </label>
      ) : null}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn(
          'input',
          error && 'border-[rgb(var(--error-text))] focus:border-[rgb(var(--error-text))]',
          className,
        )}
        {...props}
      />
      {error ? (
        <p className="text-xs text-[rgb(var(--error-text))]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
