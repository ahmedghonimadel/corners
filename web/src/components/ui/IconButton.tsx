import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  children: ReactNode
}

export function IconButton({
  label,
  className,
  type = 'button',
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        'tap-area inline-flex items-center justify-center rounded-full p-1 transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-40',
        className,
      )}
      {...props}
    >
      <span className="sr-only">{label}</span>
      {children}
    </button>
  )
}
