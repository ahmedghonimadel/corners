import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { IconButton } from '@/components/ui/IconButton'

const CONSENT_STORAGE_KEY = 'shaghaf_cookie_consent'

export function PrivacyBanner() {
  const { t } = useTranslation('common')
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      return !window.localStorage.getItem(CONSENT_STORAGE_KEY)
    } catch {
      return false
    }
  })

  const handleDecision = (value: 'accepted' | 'declined') => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, value)
    } catch {
      // Ignore storage errors
    }
    setVisible(false)
  }

  if (!visible) {
    return null
  }

  return (
    <aside
      aria-label={t('privacy.title')}
      className="privacy-bar"
    >
      <div className="relative flex flex-col gap-4">
        <div className="flex items-start justify-between gap-2">
          <p className="bold text-sm">{t('privacy.title')}</p>
          <IconButton
            label={t('nav.close')}
            onClick={() => handleDecision('declined')}
            className="-me-1 -mt-1 p-1"
          >
            <Icon name="delete" size={10} />
          </IconButton>
        </div>

        <p className="text-xs leading-relaxed text-black/75">
          {t('privacy.text')}
        </p>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={() => handleDecision('accepted')}
          >
            {t('privacy.accept')}
          </Button>
          <Button
            type="button"
            variant="subdued"
            size="sm"
            onClick={() => handleDecision('declined')}
          >
            {t('privacy.decline')}
          </Button>
        </div>
      </div>
    </aside>
  )
}
