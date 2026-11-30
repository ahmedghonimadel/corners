import {
  cloneElement,
  isValidElement,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/cn'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'subdued' | 'outline'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  asChild?: boolean
  children: ReactNode
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: '',
  secondary: 'button--secondary',
  subdued: 'button--subdued',
  outline: 'button--outline',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'button--sm',
  md: '',
  lg: 'button--lg',
  xl: 'button--xl',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  asChild = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = cn('button', variantClasses[variant], sizeClasses[size], className)

  if (asChild && isValidElement<{ className?: string }>(children)) {
    const child = children as ReactElement<{ className?: string }>
    return cloneElement(child, {
      ...props,
      className: cn(classes, child.props.className),
    })
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={classes}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : null}
      {children}
    </button>
  )
}
