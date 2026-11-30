import type { ReactNode } from 'react'
import { LocalizedLink } from '@/lib/locale'
import { isExternalUrl } from './utils'

export type SmartLinkProps = {
  to: string
  className?: string
  children: ReactNode
  ariaLabel?: string
}

export function SmartLink({ to, className, children, ariaLabel }: SmartLinkProps) {
  if (!to) {
    return <span className={className}>{children}</span>
  }

  if (isExternalUrl(to)) {
    return (
      <a
        href={to}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        aria-label={ariaLabel}
      >
        {children}
      </a>
    )
  }

  return (
    <LocalizedLink to={to} className={className} aria-label={ariaLabel}>
      {children}
    </LocalizedLink>
  )
}
