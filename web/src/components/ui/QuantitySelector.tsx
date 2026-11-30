import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { Icon } from './Icon'

export type QuantitySelectorProps = {
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  disabled?: boolean
  size?: 'sm' | 'md'
  className?: string
}

export function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled = false,
  size = 'md',
  className,
}: QuantitySelectorProps) {
  const { t } = useTranslation('common')

  const decrement = () => {
    if (disabled || value <= min) return
    onChange(value - 1)
  }

  const increment = () => {
    if (disabled || value >= max) return
    onChange(value + 1)
  }

  return (
    <div
      className={cn(
        'quantity-selector',
        size === 'sm' && 'h-9 text-xs',
        className,
      )}
    >
      <button
        type="button"
        onClick={decrement}
        disabled={disabled || value <= min}
        aria-label={t('a11y.decreaseQuantity')}
        className={cn(
          'quantity-selector__button',
          size === 'sm' && 'px-3',
        )}
      >
        <Icon name="minus" size={10} />
      </button>

      <input
        type="number"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        aria-label={t('a11y.quantity')}
        onChange={(e) => {
          const parsed = Number.parseInt(e.target.value, 10)
          if (Number.isNaN(parsed)) return
          onChange(Math.max(min, Math.min(max, parsed)))
        }}
        className="quantity-selector__input"
      />

      <button
        type="button"
        onClick={increment}
        disabled={disabled || value >= max}
        aria-label={t('a11y.increaseQuantity')}
        className={cn(
          'quantity-selector__button',
          size === 'sm' && 'px-3',
        )}
      >
        <Icon name="plus" size={10} />
      </button>
    </div>
  )
}
