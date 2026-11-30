import { useTranslation } from 'react-i18next'
import { useCartDrawer } from '@/components/layout/cart-drawer-store'
import { Icon } from '@/components/ui/Icon'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import { useCart, useRemoveCartItem, useUpdateCartItem } from './hooks'
import { FreeShippingBar } from './components/FreeShippingBar'
import { CartDrawerItem } from './components/CartItemRow'

export default function CartDrawerContent() {
  const { t } = useTranslation('cart')
  const { locale } = useLocale()
  const { close } = useCartDrawer()
  const { data: cart, isLoading } = useCart()
  const updateCartItem = useUpdateCartItem()
  const removeCartItem = useRemoveCartItem()

  const items = cart?.items ?? []
  const itemCount = cart?.item_count ?? 0
  const subtotal = cart?.subtotal ?? { amount: 0, currency: 'AED' as const }
  const isMutating = updateCartItem.isPending || removeCartItem.isPending

  return (
    <div className="flex h-full flex-col">
      {/* Drawer Header */}
      <div className="border-b border-black/10 px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h2 className="h5 font-heading">{t('drawer.title')}</h2>
            <span className="count-bubble">{itemCount}</span>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={t('drawer.close')}
            className="tap-area rounded p-1.5 text-black/70 transition hover:bg-black/5 hover:text-black"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        {items.length > 0 ? (
          <div className="mt-4">
            <FreeShippingBar subtotalAmount={subtotal.amount} />
          </div>
        ) : null}
      </div>

      {/* Drawer Body */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {isLoading ? (
          <div className="space-y-4">
            <div className="skeleton h-20 w-full" />
            <div className="skeleton h-20 w-full" />
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state py-16">
            <div className="relative inline-flex items-center justify-center">
              <Icon name="cart" size={36} strokeWidth={1} />
              <span className="count-bubble count-bubble--lg -top-2 -end-2 absolute">0</span>
            </div>
            <div className="prose space-y-4">
              <p className="h5">{t('drawer.emptyTitle')}</p>
              <LocalizedLink
                to="/collections/all"
                onClick={close}
                className="button button--xl"
              >
                {t('drawer.continueShopping')}
              </LocalizedLink>
            </div>
          </div>
        ) : (
          <ul className="cart-drawer__line-items divide-y divide-black/10">
            {items.map((item) => (
              <CartDrawerItem
                key={item.id}
                item={item}
                disabled={isMutating}
                onNavigate={close}
                onUpdateQuantity={(quantity) => {
                  if (quantity <= 0) {
                    removeCartItem.mutate(item.id)
                  } else {
                    updateCartItem.mutate({ id: item.id, quantity })
                  }
                }}
                onRemove={() => removeCartItem.mutate(item.id)}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Drawer Footer */}
      {items.length > 0 ? (
        <div className="border-t border-black/10 bg-white px-6 py-5 space-y-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-base font-bold">
              <span>{t('drawer.subtotal')}</span>
              <span className="tabular-nums" aria-live="polite">
                {formatMoney(subtotal, locale)}
              </span>
            </div>
            <p className="text-xs text-black/60">{t('drawer.shippingNote')}</p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <LocalizedLink
              to="/cart"
              onClick={close}
              className="button button--outline w-full"
            >
              {t('drawer.viewCart')}
            </LocalizedLink>
            <LocalizedLink
              to="/checkout"
              onClick={close}
              className="button button--xl w-full"
            >
              {t('drawer.checkout')}
            </LocalizedLink>
          </div>
        </div>
      ) : null}
    </div>
  )
}
