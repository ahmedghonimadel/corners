import { useLocation, useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { Order } from '@/lib/api/types'
import { Seo } from '@/components/layout/Seo'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import { useAccountOrder, useMe } from '@/features/account/hooks'
import { readLastOrder } from './hooks'

export default function ThankYouPage() {
  const { number } = useParams<{ number: string }>()
  const location = useLocation()
  const { t } = useTranslation(['cart', 'account'])
  const { locale } = useLocale()
  const { data: me } = useMe()

  const stateOrder = (location.state as { order?: Order } | null)?.order
  const cachedOrder =
    stateOrder && (!number || stateOrder.number === number)
      ? stateOrder
      : readLastOrder(number)

  const { data: fetchedOrder, isLoading } = useAccountOrder(
    number,
    Boolean(me) && !cachedOrder,
  )

  const order = cachedOrder ?? fetchedOrder

  return (
    <>
      <Seo title={t('cart:thankYou.title')} noIndex />
      <section className="section">
        <div className="container container--narrow">
          {isLoading && !order ? (
            <div className="space-y-4 py-12">
              <div className="skeleton h-10 w-64" />
              <div className="skeleton h-48 w-full" />
            </div>
          ) : !order ? (
            <div className="empty-state py-16">
              <h1 className="h2">{t('cart:thankYou.title')}</h1>
              {number ? (
                <p className="text-base font-bold">
                  {t('cart:thankYou.orderNumber')}: {number}
                </p>
              ) : null}
              <p className="max-w-md text-sm text-black/70">{t('cart:thankYou.notFound')}</p>
              <LocalizedLink to="/collections/all" className="button button--xl">
                {t('cart:thankYou.continueShopping')}
              </LocalizedLink>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-8">
              <div className="rounded border border-emerald-200 bg-[rgb(var(--success-background))] p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-[rgb(var(--success-text))]">
                      {t('cart:thankYou.orderNumber')}: {order.number}
                    </p>
                    <h1 className="h2">{t('cart:thankYou.title')}</h1>
                    <p className="text-sm text-black/75">{t('cart:thankYou.subtitle')}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="rounded border border-black/10 p-5 space-y-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-black/60">
                    {t('cart:thankYou.contactInfo')}
                  </h2>
                  <p className="text-sm">{order.email}</p>
                  <p className="text-sm" dir="ltr">
                    {order.phone}
                  </p>
                  <div className="pt-2 text-xs text-black/60">
                    <span>{t('cart:thankYou.status')}: </span>
                    <span className="font-bold text-black">
                      {t(`account:statuses.${order.status}`, { defaultValue: order.status })}
                    </span>
                  </div>
                  <div className="text-xs text-black/60">
                    <span>{t('cart:thankYou.paymentMethod')}: </span>
                    <span className="font-bold text-black">{t('cart:thankYou.codLabel')}</span>
                  </div>
                </div>

                <div className="rounded border border-black/10 p-5 space-y-1.5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-black/60">
                    {t('cart:thankYou.shippingAddress')}
                  </h2>
                  {order.shipping_address.full_name ? (
                    <p className="text-sm font-bold">{order.shipping_address.full_name}</p>
                  ) : null}
                  {order.shipping_address.address_line1 ? (
                    <p className="text-sm">{order.shipping_address.address_line1}</p>
                  ) : null}
                  {order.shipping_address.address_line2 ? (
                    <p className="text-sm">{order.shipping_address.address_line2}</p>
                  ) : null}
                  <p className="text-sm">
                    {[order.shipping_address.city, order.shipping_address.emirate]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
              </div>

              <div className="rounded border border-black/10 p-6 space-y-4">
                <h2 className="h4">{t('cart:thankYou.itemsTitle')}</h2>
                <ul className="divide-y divide-black/10">
                  {order.items.map((item, idx) => (
                    <li
                      key={`${item.title}-${item.variant_title ?? idx}`}
                      className="flex items-center justify-between gap-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-bold">{item.title}</p>
                        {item.variant_title ? (
                          <p className="text-xs text-black/60">{item.variant_title}</p>
                        ) : null}
                        <p className="text-xs text-black/60">× {item.quantity}</p>
                      </div>
                      <span className="font-bold tabular-nums">
                        {formatMoney(item.line_total, locale)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2 border-t border-black/10 pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-black/70">{t('cart:thankYou.subtotal')}</span>
                    <span className="tabular-nums">{formatMoney(order.subtotal, locale)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-black/70">{t('cart:thankYou.shipping')}</span>
                    <span className="tabular-nums">
                      {order.shipping.amount === 0
                        ? t('cart:thankYou.free')
                        : formatMoney(order.shipping, locale)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-black/10 pt-3 text-base font-bold">
                    <span>{t('cart:thankYou.total')}</span>
                    <span className="tabular-nums">{formatMoney(order.total, locale)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <LocalizedLink to="/collections/all" className="button button--xl">
                  {t('cart:thankYou.continueShopping')}
                </LocalizedLink>
                {me ? (
                  <LocalizedLink to="/account" className="button button--outline">
                    {t('cart:thankYou.viewOrders')}
                  </LocalizedLink>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
