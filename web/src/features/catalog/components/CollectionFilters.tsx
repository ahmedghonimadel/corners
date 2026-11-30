import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import type { AvailabilityFilter } from '../api'

export type FilterDraft = {
  availability: AvailabilityFilter
  priceMin: string
  priceMax: string
}

export type CollectionFiltersProps = {
  availability: AvailabilityFilter
  priceMin: string
  priceMax: string
  onApply: (next: FilterDraft) => void
  onReset: () => void
}

export function CollectionFilters({
  availability,
  priceMin,
  priceMax,
  onApply,
  onReset,
}: CollectionFiltersProps) {
  const { t } = useTranslation('catalog')
  const [draftAvailability, setDraftAvailability] = useState<AvailabilityFilter>(availability)
  const [draftPriceMin, setDraftPriceMin] = useState(priceMin)
  const [draftPriceMax, setDraftPriceMax] = useState(priceMax)

  useEffect(() => {
    setDraftAvailability(availability)
    setDraftPriceMin(priceMin)
    setDraftPriceMax(priceMax)
  }, [availability, priceMin, priceMax])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApply({
      availability: draftAvailability,
      priceMin: draftPriceMin.trim(),
      priceMax: draftPriceMax.trim(),
    })
  }

  const handleReset = () => {
    setDraftAvailability('')
    setDraftPriceMin('')
    setDraftPriceMax('')
    onReset()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <Accordion>
        <AccordionItem title={t('collection.availability')} defaultOpen>
          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">{t('collection.availability')}</legend>
            {(
              [
                { value: '', label: t('collection.allAvailability') },
                { value: 'in', label: t('collection.inStockOnly') },
                { value: 'out', label: t('collection.outOfStock') },
              ] as const
            ).map((option) => (
              <label
                key={option.value || 'all'}
                className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-black"
              >
                <input
                  type="radio"
                  name="filter-availability"
                  value={option.value}
                  checked={draftAvailability === option.value}
                  onChange={() => setDraftAvailability(option.value)}
                  className="h-4 w-4 accent-black"
                />
                <span>{option.label}</span>
              </label>
            ))}
          </fieldset>
        </AccordionItem>

        <AccordionItem title={t('collection.price')} defaultOpen>
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              label={`${t('collection.priceFrom')} (${t('collection.currency')})`}
              placeholder="0"
              value={draftPriceMin}
              onChange={(e) => setDraftPriceMin(e.target.value)}
            />
            <Input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              label={`${t('collection.priceTo')} (${t('collection.currency')})`}
              placeholder="10000"
              value={draftPriceMax}
              onChange={(e) => setDraftPriceMax(e.target.value)}
            />
          </div>
        </AccordionItem>
      </Accordion>

      <div className="flex flex-col gap-3 pt-2">
        <Button type="submit" size="lg" className="w-full">
          {t('collection.apply')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={handleReset}
          className="w-full"
        >
          {t('collection.clearAll')}
        </Button>
      </div>
    </form>
  )
}
