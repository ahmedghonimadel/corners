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
      <div className="privacy-bar__inner">
        <IconButton
          label={t('nav.close')}
          onClick={() => handleDecision('declined')}
          className="privacy-bar__close"
        >
          <Icon name="delete" size={10} />
        </IconButton>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 pe-6">
            <p className="bold">{t('privacy.title')}</p>
            <div className="prose text-xs">
              <p>{t('privacy.text')}</p>
            </div>
          </div>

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
      </div>
    </aside>
  )
}
