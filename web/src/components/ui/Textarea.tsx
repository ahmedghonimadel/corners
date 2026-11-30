import { useId, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  error?: string
  containerClassName?: string
}

export function Textarea({
  label,
  error,
  id,
  className,
  containerClassName,
  ...props
}: TextareaProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label ? (
        <label htmlFor={textareaId} className="text-sm font-semibold text-black">
          {label}
        </label>
      ) : null}
      <textarea
        id={textareaId}
        aria-invalid={error ? true : undefined}
        className={cn(
          'textarea',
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
