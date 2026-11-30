import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type BadgeVariant = 'on-sale' | 'sold-out' | 'primary'

export type BadgeProps = {
  variant?: BadgeVariant
  className?: string
  children: ReactNode
}

const variantClasses: Record<BadgeVariant, string> = {
  'on-sale': 'badge--on-sale',
  'sold-out': 'badge--sold-out',
  primary: 'badge--primary',
}

export function Badge({ variant = 'primary', className, children }: BadgeProps) {
  return <span className={cn('badge', variantClasses[variant], className)}>{children}</span>
}
