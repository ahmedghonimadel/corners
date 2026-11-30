import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'

export type PaginationProps = {
  currentPage: number
  lastPage: number
  onPageChange: (page: number) => void
  className?: string
}

function buildPageRange(current: number, last: number): Array<number | 'ellipsis'> {
  if (last <= 7) {
    return Array.from({ length: last }, (_, i) => i + 1)
  }

  const pages: Array<number | 'ellipsis'> = [1]
  if (current > 3) pages.push('ellipsis')

  const start = Math.max(2, current - 1)
  const end = Math.min(last - 1, current + 1)
  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }

  if (current < last - 2) pages.push('ellipsis')
  pages.push(last)
  return pages
}

export function Pagination({
  currentPage,
  lastPage,
  onPageChange,
  className,
}: PaginationProps) {
  const { t } = useTranslation('common')

  if (lastPage <= 1) {
    return null
  }

  const pages = buildPageRange(currentPage, lastPage)

  return (
    <nav aria-label={t('pagination.page', { page: currentPage })} className={cn('flex justify-center', className)}>
      <div className="pagination">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label={t('pagination.previous')}
          className="pagination__item border-e border-black/10 disabled:cursor-not-allowed disabled:opacity-35 hover:bg-black/5"
        >
          <Icon name="chevron-left-small" size={6} flipRtl />
        </button>

        {pages.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="pagination__item border-e border-black/10 text-black/50"
              aria-hidden="true"
            >
              ...
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === currentPage ? 'page' : undefined}
              aria-label={t('pagination.page', { page: entry })}
              className="pagination__item border-e border-black/10 hover:bg-black/5"
            >
              {entry}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={currentPage >= lastPage}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label={t('pagination.next')}
          className="pagination__item disabled:cursor-not-allowed disabled:opacity-35 hover:bg-black/5"
        >
          <Icon name="chevron-right-small" size={6} flipRtl />
        </button>
      </div>
    </nav>
  )
}
