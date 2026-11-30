import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import { Seo } from '@/components/layout/Seo'
import { Icon } from '@/components/ui/Icon'
import { useAccountOrder } from './hooks'
import { RequireAuth } from './components/AuthLayout'

function OrderDetailContent({ orderNumber }: { orderNumber?: string }) {
  const { t } = useTranslation('account')
  const { locale } = useLocale()
  const { data: order, isLoading, isError } = useAccountOrder(orderNumber)

  return (
    <>
      <Seo
        title={order ? t('order.title', { number: order.number }) : t('account.title')}
        noIndex
      />
      <section className="section">
        <div className="container container--narrow space-y-8">
          <div>
            <LocalizedLink
              to="/account"
              className="link-faded inline-flex items-center gap-2 text-sm underline underline-offset-4"
            >
              <Icon name="chevron-left-small" size={6} flipRtl />
              <span>{t('order.backToAccount')}</span>
            </LocalizedLink>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              <div className="skeleton h-10 w-48" />
              <div className="skeleton h-48 w-full" />
            </div>
          ) : isError || !order ? (
            <div className="empty-state py-12">
              <p className="h4">{t('order.notFound')}</p>
              <LocalizedLink to="/account" className="button button--outline">
                {t('order.backToAccount')}
              </LocalizedLink>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5">
                <div>
                  <h1 className="h2">{t('order.title', { number: order.number })}</h1>
                  <p className="mt-1 text-sm text-black/65">
                    {t('order.placedOn', {
                      date: new Intl.DateTimeFormat(locale === 'ar' ? 'ar-AE' : 'en-AE', {
                        dateStyle: 'long',
                      }).format(new Date(order.created_at)),
                    })}
                  </p>
                </div>
                <span className="inline-flex rounded-full bg-black/5 px-3 py-1 text-xs font-bold">
                  {t(`statuses.${order.status}`, { defaultValue: order.status })}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="rounded border border-black/10 p-5 space-y-1.5 text-sm">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-black/60">
                    {t('order.contact')}
                  </h2>
                  <p>{order.email}</p>
                  <p dir="ltr">{order.phone}</p>
                  <p className="pt-2 text-xs text-black/60">
                    {t('order.paymentMethod')}:{' '}
                    <span className="font-bold text-black">{t('order.cod')}</span>
                  </p>
                </div>

                <div className="rounded border border-black/10 p-5 space-y-1 text-sm">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-black/60">
                    {t('order.shippingAddress')}
                  </h2>
                  {order.shipping_address.full_name ? (
                    <p className="font-bold">{order.shipping_address.full_name}</p>
                  ) : null}
                  {order.shipping_address.address_line1 ? (
                    <p>{order.shipping_address.address_line1}</p>
                  ) : null}
                  {order.shipping_address.address_line2 ? (
                    <p>{order.shipping_address.address_line2}</p>
                  ) : null}
                  <p>
                    {[order.shipping_address.city, order.shipping_address.emirate]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
              </div>

              <div className="rounded border border-black/10 p-6 space-y-4">
                <h2 className="h4">{t('order.items')}</h2>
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
                        <p className="text-xs text-black/60">
                          {t('order.quantity')}: {item.quantity} ·{' '}
                          {formatMoney(item.unit_price, locale)}
                        </p>
                      </div>
                      <span className="font-bold tabular-nums">
                        {formatMoney(item.line_total, locale)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2 border-t border-black/10 pt-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-black/70">{t('order.subtotal')}</span>
                    <span className="tabular-nums">{formatMoney(order.subtotal, locale)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-black/70">{t('order.shipping')}</span>
                    <span className="tabular-nums">
                      {order.shipping.amount === 0
                        ? t('order.free')
                        : formatMoney(order.shipping, locale)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-black/10 pt-3 text-base font-bold">
                    <span>{t('order.total')}</span>
                    <span className="tabular-nums">{formatMoney(order.total, locale)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

export default function OrderPage() {
  const { number } = useParams<{ number: string }>()
  return <RequireAuth>{() => <OrderDetailContent orderNumber={number} />}</RequireAuth>
}
