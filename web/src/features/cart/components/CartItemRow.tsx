import { useTranslation } from 'react-i18next'
import type { CartItem } from '@/lib/api/types'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'

type CartQuantityControlsProps = {
  item: CartItem
  disabled?: boolean
  onDecrease: () => void
  onIncrease: () => void
}

export function CartQuantityControls({
  item,
  disabled = false,
  onDecrease,
  onIncrease,
}: CartQuantityControlsProps) {
  const { t } = useTranslation('cart')

  return (
    <div className="inline-flex h-9 items-center rounded border border-black/15 bg-white">
      <button
        type="button"
        onClick={onDecrease}
        disabled={disabled}
        aria-label={t('drawer.decreaseQuantity')}
        className="flex h-full w-8 items-center justify-center text-sm text-black/70 transition hover:bg-black/5 disabled:opacity-40"
      >
        −
      </button>
      <span
        aria-label={t('drawer.quantity')}
        className="min-w-[2rem] px-1.5 text-center text-xs font-bold tabular-nums"
      >
        {item.quantity}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        disabled={disabled}
        aria-label={t('drawer.increaseQuantity')}
        className="flex h-full w-8 items-center justify-center text-sm text-black/70 transition hover:bg-black/5 disabled:opacity-40"
      >
        +
      </button>
    </div>
  )
}

type CartItemThumbnailProps = {
  item: CartItem
  onNavigate?: () => void
  sizeClass?: string
}

export function CartItemThumbnail({
  item,
  onNavigate,
  sizeClass = 'h-20 w-20',
}: CartItemThumbnailProps) {
  const image = item.product.images[0]

  return (
    <LocalizedLink
      to={`/products/${item.product.handle}`}
      onClick={onNavigate}
      className={`block shrink-0 overflow-hidden bg-neutral-100 ${sizeClass}`}
    >
      {image ? (
        <img
          src={image.url}
          alt={image.alt || item.product.title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-xs text-black/30">
          SH
        </div>
      )}
    </LocalizedLink>
  )
}

type CartDrawerItemProps = {
  item: CartItem
  disabled?: boolean
  onNavigate?: () => void
  onUpdateQuantity: (quantity: number) => void
  onRemove: () => void
}

export function CartDrawerItem({
  item,
  disabled = false,
  onNavigate,
  onUpdateQuantity,
  onRemove,
}: CartDrawerItemProps) {
  const { t } = useTranslation('cart')
  const { locale } = useLocale()

  return (
    <li className="line-item border-b border-black/10 py-4 first:pt-0 last:border-b-0">
      <div className="line-item__media-wrapper">
        <CartItemThumbnail item={item} onNavigate={onNavigate} sizeClass="h-20 w-20" />
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <LocalizedLink
              to={`/products/${item.product.handle}`}
              onClick={onNavigate}
              className="block truncate text-sm font-bold text-black hover:underline"
            >
              {item.product.title}
            </LocalizedLink>
            {item.variant?.title ? (
              <p className="mt-0.5 text-xs text-black/60">{item.variant.title}</p>
            ) : null}
          </div>
          <span className="shrink-0 text-sm font-bold tabular-nums">
            {formatMoney(item.line_total, locale)}
          </span>
        </div>

        <p className="text-xs text-black/60 tabular-nums">
          {formatMoney(item.unit_price, locale)}
        </p>

        <div className="flex items-center justify-between gap-3 pt-1">
          <CartQuantityControls
            item={item}
            disabled={disabled}
            onDecrease={() => onUpdateQuantity(item.quantity - 1)}
            onIncrease={() => onUpdateQuantity(item.quantity + 1)}
          />
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            className="link-faded text-xs underline underline-offset-4 disabled:opacity-40"
          >
            {t('drawer.remove')}
          </button>
        </div>
      </div>
    </li>
  )
}
