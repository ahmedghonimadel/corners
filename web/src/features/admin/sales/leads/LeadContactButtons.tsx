import { useTranslation } from 'react-i18next'
import { telLink, whatsAppLink } from '../../utils/whatsapp'

export interface LeadContactButtonsProps {
  name: string
  phone: string | null | undefined
}

export function LeadContactButtons({ name, phone }: LeadContactButtonsProps) {
  const { t } = useTranslation('admin-leads')

  const whatsappHref = whatsAppLink(phone, t('whatsapp.message', { name }))
  const callHref = telLink(phone)
  const disabledTooltip = t('actions.noPhoneTooltip')

  const enabledClass =
    'inline-flex items-center rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 transition-colors hover:bg-neutral-50'
  const whatsappEnabledClass =
    'inline-flex items-center rounded border border-[#007a31]/30 bg-[#e0f4e8] px-3 py-1.5 text-xs font-semibold text-[#007a31] transition-colors hover:bg-[#cdebd9]'
  const disabledClass =
    'inline-flex cursor-not-allowed items-center rounded border border-neutral-200 bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-400 opacity-70'

  return (
    <div className="flex flex-wrap items-center gap-2">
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
          aria-label={t('actions.whatsapp')}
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
          aria-label={t('actions.call')}
          className={disabledClass}
        >
          {t('actions.call')}
        </button>
      )}
    </div>
  )
}
