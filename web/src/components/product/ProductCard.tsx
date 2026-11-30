import { useTranslation } from 'react-i18next'
import type { ProductCard as ProductCardType } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { LocalizedLink } from '@/lib/locale'
import { useAddToCart } from '@/features/cart/hooks'
import { useCartDrawer } from '@/components/layout/cart-drawer-store'
import { Badge } from '@/components/ui/Badge'
import { Icon } from '@/components/ui/Icon'
import { Price } from '@/components/ui/Price'
import { Rating } from '@/components/ui/Rating'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'

export type ProductCardProps = {
  product: ProductCardType
  priority?: boolean
  className?: string
}

export function ProductCard({
  product,
  priority = false,
  className,
}: ProductCardProps) {
  const { t } = useTranslation('common')
  const addToCart = useAddToCart()
  const { open: openCartDrawer } = useCartDrawer()

  const primaryImage = product.images[0]
  const secondaryImage = product.images[1]
  const hasSecondary = Boolean(secondaryImage)

  const isOnSale = Boolean(
    product.compare_at_price && product.compare_at_price.amount > product.price.amount,
  )
  const discountPercent =
    isOnSale && product.compare_at_price
      ? Math.round(
          ((product.compare_at_price.amount - product.price.amount) /
            product.compare_at_price.amount) *
            100,
        )
      : 0

  const handleQuickAdd = () => {
    if (!product.available || addToCart.isPending) return
    addToCart.mutate(
      { product_id: product.id, quantity: 1 },
      {
        onSuccess: () => {
          openCartDrawer()
        },
      },
    )
  }

  return (
    <article
      className={cn(
        'product-card product-card--blends',
        hasSecondary && 'product-card--show-secondary-media',
        className,
      )}
    >
      {!product.available || (isOnSale && discountPercent > 0) ? (
        <div className="product-card__badge-list">
          {!product.available ? (
            <Badge variant="sold-out">{t('product.soldOut')}</Badge>
          ) : (
            <Badge variant="on-sale">
              {t('product.savePercent', { percent: discountPercent })}
            </Badge>
          )}
        </div>
      ) : null}

      <div className="product-card__figure">
        <LocalizedLink
          to={`/products/${product.handle}`}
          className="block"
        >
          <ResponsiveImage
            src={primaryImage?.url}
            alt={primaryImage?.alt ?? product.title}
            priority={priority}
            sizes="(max-width: 699px) calc(100vw / 2 - 40px), (max-width: 1200px) calc(100vw / 3 - 64px), calc(min(100vw - 96px, 1440px) / 4 - 24px)"
            className="product-card__image product-card__image--primary aspect-square object-cover"
          />
          {secondaryImage ? (
            <ResponsiveImage
              src={secondaryImage.url}
              alt={secondaryImage.alt ?? product.title}
              sizes="(max-width: 699px) calc(100vw / 2 - 40px), (max-width: 1200px) calc(100vw / 3 - 64px), calc(min(100vw - 96px, 1440px) / 4 - 24px)"
              className="product-card__image product-card__image--secondary aspect-square object-cover"
            />
          ) : null}
        </LocalizedLink>

        {product.available ? (
          <div className="product-card__quick-buy">
            <div className="sm:hidden">
              <button
                type="button"
                onClick={handleQuickAdd}
                disabled={addToCart.isPending}
                aria-label={t('product.quickAdd')}
                className="product-card__mobile-quick-buy-button"
              >
                <Icon name="quick-buy-cart" size={15} />
              </button>
            </div>
            <div className="product-card__quick-buy-desktop hidden sm:block">
              <button
                type="button"
                onClick={handleQuickAdd}
                disabled={addToCart.isPending}
                className="button"
              >
                {addToCart.isPending ? t('product.adding') : t('product.quickAdd')}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="product-card__info">
        <span className="product-card__title">
          <LocalizedLink
            to={`/products/${product.handle}`}
            className="bold transition-opacity hover:opacity-75"
          >
            {product.title}
          </LocalizedLink>
        </span>

        <Price
          price={product.price}
          compareAtPrice={product.compare_at_price}
          align="center"
        />

        {product.rating.count > 0 ? (
          <Rating
            average={product.rating.average}
            count={product.rating.count}
            size={13}
            className="mt-0.5"
          />
        ) : null}
      </div>
    </article>
  )
}
