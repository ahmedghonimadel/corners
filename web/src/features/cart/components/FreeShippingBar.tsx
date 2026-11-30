import { useTranslation } from 'react-i18next'
import { useLocale } from '@/lib/locale'
import { formatMoney } from '@/lib/money'
import { FREE_SHIPPING_THRESHOLD } from '../constants'

type FreeShippingBarProps = {
  subtotalAmount: number
}

export function FreeShippingBar({ subtotalAmount }: FreeShippingBarProps) {
  const { t } = useTranslation('cart')
  const { locale } = useLocale()

  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotalAmount)
  const unlocked = remaining === 0 && subtotalAmount > 0
  const progress = Math.min(100, Math.round((subtotalAmount / FREE_SHIPPING_THRESHOLD) * 100))

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-black/80">
        {unlocked
          ? t('drawer.freeShippingUnlocked')
          : t('drawer.freeShippingProgress', {
              amount: formatMoney({ amount: remaining, currency: 'AED' }, locale),
            })}
      </p>
      <div
        role="progressbar"
        aria-valuenow={progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t('drawer.freeShippingProgress', {
          amount: formatMoney({ amount: remaining, currency: 'AED' }, locale),
        })}
        className="h-1.5 w-full overflow-hidden rounded-full bg-black/10"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            unlocked ? 'bg-[rgb(var(--success-text))]' : 'bg-[rgb(var(--accent))]'
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}
