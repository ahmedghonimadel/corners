import { useTranslation } from 'react-i18next'
import type { Money } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { useLocale } from '@/lib/locale'
import { formatAmount, formatMoney } from '@/lib/money'

export type PriceProps = {
  price: Money
  compareAtPrice?: Money | null
  align?: 'start' | 'center'
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function Price({
  price,
  compareAtPrice,
  align = 'center',
  className,
  size = 'sm',
}: PriceProps) {
  const { t } = useTranslation('common')
  const { locale } = useLocale()
  const onSale = Boolean(compareAtPrice && compareAtPrice.amount > price.amount)

  const sizeClass =
    size === 'lg' ? 'text-lg' : size === 'md' ? 'text-base' : 'text-[length:var(--text-sm)]'

  return (
    <div
      className={cn(
        'price-list',
        align === 'center' ? 'justify-center' : 'justify-start',
        sizeClass,
        className,
      )}
    >
      <span
        className={onSale ? 'text-on-sale font-semibold' : 'text-subdued'}
        aria-label={`${onSale ? t('product.salePrice') : t('product.regularPrice')}: ${formatMoney(price, locale)}`}
      >
        <span className="sr-only">
          {onSale ? t('product.salePrice') : t('product.regularPrice')}
        </span>
        <span className="custom-dirham">{formatAmount(price.amount, locale)}</span>
      </span>

      {onSale && compareAtPrice ? (
        <span
          className="text-subdued line-through"
          aria-label={`${t('product.regularPrice')}: ${formatMoney(compareAtPrice, locale)}`}
        >
          <span className="sr-only">{t('product.regularPrice')}</span>
          <span className="custom-dirham">{formatAmount(compareAtPrice.amount, locale)}</span>
        </span>
      ) : null}
    </div>
  )
}
