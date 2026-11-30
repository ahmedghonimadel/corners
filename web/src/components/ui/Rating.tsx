import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'

export type RatingProps = {
  average: number
  count?: number
  showCount?: boolean
  size?: number
  className?: string
}

export function Rating({
  average,
  count = 0,
  showCount = true,
  size = 14,
  className,
}: RatingProps) {
  const { t } = useTranslation('common')
  const clamped = Math.max(0, Math.min(5, average))
  const rounded = Math.round(clamped * 2) / 2

  return (
    <div
      className={cn('rating', className)}
      aria-label={t('product.ratingAria', { rating: clamped.toFixed(1) })}
    >
      <span className="rating__stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const isFilled = rounded >= starIndex - 0.25
          return (
            <Icon
              key={starIndex}
              name="star"
              size={size}
              className={cn('rating__star', !isFilled && 'rating__star--empty')}
            />
          )
        })}
      </span>
      {showCount && count > 0 ? (
        <span className="text-xs text-black/65">({count})</span>
      ) : null}
    </div>
  )
}
