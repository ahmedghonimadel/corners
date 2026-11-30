import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Seo } from '@/components/layout/Seo'
import { Icon } from '@/components/ui/Icon'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import { ORDER_NOTE_STORAGE_KEY } from './constants'
import { useCart, useClearCart, useRemoveCartItem, useUpdateCartItem } from './hooks'
import { FreeShippingBar } from './components/FreeShippingBar'
import { CartItemThumbnail, CartQuantityControls } from './components/CartItemRow'

function readInitialNote(): string {
  if (typeof window === 'undefined') return ''
  try {
    return window.sessionStorage.getItem(ORDER_NOTE_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

export default function CartPage() {
  const { t } = useTranslation('cart')
  const { locale } = useLocale()
  const { data: cart, isLoading } = useCart()
  const updateCartItem = useUpdateCartItem()
  const removeCartItem = useRemoveCartItem()
  const clearCart = useClearCart()

  const [orderNote, setOrderNote] = useState<string>(readInitialNote)

  const handleNoteChange = (value: string) => {
    setOrderNote(value)
    try {
      window.sessionStorage.setItem(ORDER_NOTE_STORAGE_KEY, value)
    } catch {
      // Ignore storage errors
    }
  }

  const items = cart?.items ?? []
  const subtotal = cart?.subtotal ?? { amount: 0, currency: 'AED' as const }
  const isMutating = updateCartItem.isPending || removeCartItem.isPending || clearCart.isPending

  return (
    <>
      <Seo title={t('page.title')} noIndex />
      <section className="section">
        <div className="container">
          {isLoading ? (
            <div className="space-y-4 py-12">
              <div className="skeleton h-10 w-48" />
              <div className="skeleton h-32 w-full" />
              <div className="skeleton h-32 w-full" />
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state py-16">
              <div className="relative inline-flex items-center justify-center">
                <Icon name="cart" size={36} strokeWidth={1} />
                <span className="count-bubble count-bubble--lg -top-2 -end-2 absolute">0</span>
              </div>
              <div className="prose space-y-5">
                <h1 className="h4">{t('page.emptyTitle')}</h1>
                <LocalizedLink to="/collections/all" className="button button--xl">
                  {t('page.continueShopping')}
                </LocalizedLink>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/10 pb-6">
                <div className="space-y-3">
                  <h1 className="h1">{t('page.title')}</h1>
                  <div className="max-w-md">
                    <FreeShippingBar subtotalAmount={subtotal.amount} />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => clearCart.mutate()}
                  disabled={isMutating}
                  className="link-faded text-sm underline underline-offset-4 disabled:opacity-40"
                >
                  {t('page.clearCart')}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
                {/* Line Items */}
                <div className="lg:col-span-8">
                  <div className="hidden border-b border-black/10 pb-3 text-xs font-bold uppercase tracking-wider text-black/60 md:grid md:grid-cols-12 md:gap-4">
                    <div className="md:col-span-6">{t('page.productColumn')}</div>
                    <div className="md:col-span-3 text-center">{t('page.quantityColumn')}</div>
                    <div className="md:col-span-3 text-end">{t('page.totalColumn')}</div>
                  </div>

                  <ul className="divide-y divide-black/10">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="grid grid-cols-1 gap-4 py-6 md:grid-cols-12 md:items-center"
                      >
                        <div className="flex items-start gap-4 md:col-span-6">
                          <CartItemThumbnail item={item} sizeClass="h-24 w-24" />
                          <div className="min-w-0 space-y-1">
                            <LocalizedLink
                              to={`/products/${item.product.handle}`}
                              className="block text-base font-bold text-black hover:underline"
                            >
                              {item.product.title}
                            </LocalizedLink>
                            {item.variant?.title ? (
                              <p className="text-xs text-black/60">{item.variant.title}</p>
                            ) : null}
                            <p className="text-sm text-black/70 tabular-nums">
                              {formatMoney(item.unit_price, locale)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4 md:col-span-3 md:justify-center">
                          <div className="flex flex-col items-start gap-2 md:items-center">
                            <CartQuantityControls
                              item={item}
                              disabled={isMutating}
                              onDecrease={() => {
                                if (item.quantity - 1 <= 0) {
                                  removeCartItem.mutate(item.id)
                                } else {
                                  updateCartItem.mutate({ id: item.id, quantity: item.quantity - 1 })
                                }
                              }}
                              onIncrease={() =>
                                updateCartItem.mutate({ id: item.id, quantity: item.quantity + 1 })
                              }
                            />
                            <button
                              type="button"
                              onClick={() => removeCartItem.mutate(item.id)}
                              disabled={isMutating}
                              className="link-faded text-xs underline underline-offset-4 disabled:opacity-40"
                            >
                              {t('page.remove')}
                            </button>
                          </div>

                          <div className="text-sm font-bold tabular-nums md:hidden">
                            {formatMoney(item.line_total, locale)}
                          </div>
                        </div>

                        <div className="hidden text-end text-base font-bold tabular-nums md:col-span-3 md:block">
                          {formatMoney(item.line_total, locale)}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Order Summary Box (.cart-form) */}
                <aside className="cart-form rounded border border-black/15 bg-neutral-50/70 p-6 lg:col-span-4 lg:p-8">
                  <div className="space-y-2">
                    <label htmlFor="cart-order-note" className="block text-sm font-bold">
                      {t('page.orderNoteLabel')}
                    </label>
                    <textarea
                      id="cart-order-note"
                      className="textarea"
                      rows={3}
                      value={orderNote}
                      onChange={(e) => handleNoteChange(e.target.value)}
                      placeholder={t('page.orderNotePlaceholder')}
                    />
                  </div>

                  <div className="border-t border-black/10 pt-4 space-y-2">
                    <div className="flex items-center justify-between text-base font-bold">
                      <span>{t('page.subtotal')}</span>
                      <span className="tabular-nums" aria-live="polite">
                        {formatMoney(subtotal, locale)}
                      </span>
                    </div>
                    <p className="text-xs text-black/60">{t('page.shippingNote')}</p>
                  </div>

                  <div className="space-y-3 pt-2">
                    <LocalizedLink to="/checkout" className="button button--xl w-full">
                      {t('page.checkout')}
                    </LocalizedLink>
                    <LocalizedLink
                      to="/collections/all"
                      className="block text-center text-sm font-medium text-black/70 underline underline-offset-4 hover:text-black"
                    >
                      {t('page.continueShopping')}
                    </LocalizedLink>
                  </div>
                </aside>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
