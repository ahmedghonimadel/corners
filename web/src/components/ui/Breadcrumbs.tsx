import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { LocalizedLink } from '@/lib/locale'
import { Icon } from './Icon'

export type BreadcrumbItem = {
  label: string
  to?: string
}

export type BreadcrumbsProps = {
  items: BreadcrumbItem[]
  className?: string
}

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  const { t } = useTranslation('common')

  if (items.length === 0) return null

  return (
    <nav aria-label={t('a11y.breadcrumb')} className={cn('text-xs text-black/65', className)}>
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <li key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
              {index > 0 ? (
                <Icon
                  name="chevron-right-small"
                  size={5}
                  flipRtl
                  className="text-black/40"
                />
              ) : null}
              {item.to && !isLast ? (
                <LocalizedLink to={item.to} className="hover:text-black hover:underline">
                  {item.label}
                </LocalizedLink>
              ) : (
                <span aria-current={isLast ? 'page' : undefined} className={isLast ? 'text-black' : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
