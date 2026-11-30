import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label?: ReactNode
  error?: string
  containerClassName?: string
}

export function Checkbox({
  label,
  error,
  id,
  className,
  containerClassName,
  ...props
}: CheckboxProps) {
  const generatedId = useId()
  const checkboxId = id ?? generatedId

  return (
    <div className={cn('flex flex-col gap-1', containerClassName)}>
      <label
        htmlFor={checkboxId}
        className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-black"
      >
        <input
          id={checkboxId}
          type="checkbox"
          className={cn(
            'h-4 w-4 shrink-0 rounded-[2px] border border-black/30 accent-black focus:outline-none focus:ring-2 focus:ring-black/25',
            className,
          )}
          {...props}
        />
        {label ? <span>{label}</span> : null}
      </label>
      {error ? (
        <p className="text-xs text-[rgb(var(--error-text))]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
