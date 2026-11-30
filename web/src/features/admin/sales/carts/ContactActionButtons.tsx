import { useTranslation } from 'react-i18next'
import type { AbandonedCartCustomer } from '../../api/salesCarts'
import { buildStoreUrl, getCartContactLinks } from './cartUtils'

export interface ContactActionButtonsProps {
  customer: AbandonedCartCustomer | null
  firstProductTitle?: string | null
  locale: 'en' | 'ar'
}

export function ContactActionButtons({
  customer,
  firstProductTitle,
  locale,
}: ContactActionButtonsProps) {
  const { t } = useTranslation('admin-carts')

  const productLabel = firstProductTitle?.trim() || t('whatsapp.fallbackProduct')
  const storeUrl = buildStoreUrl(locale)
  const message = t('whatsapp.message', { product: productLabel, storeUrl })

  const { whatsappHref, callHref, disabledReasonKey } = getCartContactLinks(customer, message)
  const disabledTooltip = disabledReasonKey ? t(disabledReasonKey) : undefined

  const enabledClass =
    'inline-flex items-center rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-50'
  const whatsappEnabledClass =
    'inline-flex items-center rounded border border-[#007a31]/30 bg-[#e0f4e8] px-2.5 py-1 text-xs font-semibold text-[#007a31] transition-colors hover:bg-[#cdebd9]'
  const disabledClass =
    'inline-flex cursor-not-allowed items-center rounded border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-400 opacity-70'

  return (
    <>
      {whatsappHref ? (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className={whatsappEnabledClass}
        >
          {t('actions.whatsapp')}
        </a>
      ) : (
        <button
          type="button"
          disabled
          title={disabledTooltip}
          aria-label={`${t('actions.whatsapp')} — ${disabledTooltip ?? ''}`}
          className={disabledClass}
        >
          {t('actions.whatsapp')}
        </button>
      )}

      {callHref ? (
        <a href={callHref} className={enabledClass}>
          {t('actions.call')}
        </a>
      ) : (
        <button
          type="button"
          disabled
          title={disabledTooltip}
          aria-label={`${t('actions.call')} — ${disabledTooltip ?? ''}`}
          className={disabledClass}
        >
          {t('actions.call')}
        </button>
      )}
    </>
  )
}
