import { useTranslation } from 'react-i18next'
import { useSettings } from '@/lib/queries/storefront'
import { Icon } from '@/components/ui/Icon'

function buildWhatsAppUrl(raw: string): string {
  if (/^https?:\/\//i.test(raw)) {
    return raw
  }
  const digits = raw.replace(/[^\d]/g, '')
  return `https://wa.me/${digits}`
}

export function WhatsAppButton() {
  const { t } = useTranslation('common')
  const { data: settings } = useSettings()
  const whatsapp = settings?.contact?.whatsapp

  if (!whatsapp) {
    return null
  }

  return (
    <a
      href={buildWhatsAppUrl(whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('whatsapp.ariaLabel')}
      className="fixed bottom-5 end-5 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[var(--shadow-md)] transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#25D366] focus:ring-offset-2"
    >
      <Icon name="whatsapp" size={28} />
    </a>
  )
}
