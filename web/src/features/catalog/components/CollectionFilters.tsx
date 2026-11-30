import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { Accordion, AccordionItem } from '@/components/ui/Accordion'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import {
  COLLECTION_SORT_OPTIONS,
  type AvailabilityFilter,
  type CollectionSortOption,
  type CollectionWithFacets,
  type ProductTypeFacetOption,
} from '../api'

export type FilterDraft = {
  sort?: CollectionSortOption
  availability: AvailabilityFilter
  priceMin: string
  priceMax: string
  productTypes: string[]
}

const DEFAULT_MAX_PRICE = 4200

const COLLECTION_PRODUCT_TYPE_FALLBACKS: Record<string, string[]> = {
  lighting: [
    'Chandelier',
    'ceiling light',
    'Chandelier Ceiling Lights',
    'Home Lighting Wall Lamps',
    'wall light',
    'floor lamp',
    'Floor Lamp',
    'Pendant Light',
    'Pendant lamp',
    'table lamp',
    'Glass Table Lamp',
    'modern Chandelier',
    'Outdoor Lights',
    'Accessories',
  ],
  'ceiling-lights': [
    'Chandelier',
    'ceiling light',
    'Chandelier Ceiling Lights',
    'Pendant lamp',
    'Chandelier Clearance',
    'dining chandeliers',
    'wall light',
  ],
  'chandeliers-ceiling-lights': [
    'Chandelier',
    'Chandelier Ceiling Lights',
    'ceiling light',
    'Pendant lamp',
    'Chandelier Clearance',
    'dining chandeliers',
  ],
  'kitchen-lights': [
    'Chandelier',
    'ceiling light',
    'modern Chandelier',
    'wall light',
    'dining chandeliers',
    'Chandelier Ceiling Lights',
  ],
  'floor-lamps': [
    'floor lamp',
    'Floor Lamp',
    'floor lamp Clearance',
    'corner lamp clearance',
    'Artistic floor lamp',
    'RGB lights',
  ],
  'table-and-beside-bed-lamps': [
    'table lamp',
    'Glass Table Lamp',
    'Accesssories Table Lamps',
    'Sculptural Bubble Table Lamp',
    'Home Lighting Table Lamps',
    'table lamp Clearance',
  ],
  'reading-lamps': [
    'floor lamp',
    'table lamp',
    'floor lamp Clearance',
    'Home Lighting Wall Lamps',
    'wall light',
  ],
  'wall-lamps': [
    'Home Lighting Wall Lamps',
    'wall light',
    'Accessories Wall Lamps Ramadan Collection',
    'reading lamp',
  ],
  'full-length-mirrors': [
    'full length mirror',
    'mirror',
    'Arch Full Lenght Mirror',
    'Full Length Floor Mirror',
    'Mirrors',
    'Led mirror',
    'window mirror',
  ],
  'floor-standing-mirrors': [
    'Mirrors',
    'mirror',
    'full length mirror',
    'Arch Full Lenght Mirror',
    'WALL MIRROR',
    'Full Length Floor Mirror',
  ],
  'irregular-mirrors': [
    'mirror',
    'Mirrors',
    'Led mirror',
    'led mirror',
    'full length mirror',
    'Irregular Arch Full Length Mirror With Light',
  ],
  'mirror-with-lights': [
    'Vanity mirror',
    'led mirror',
    'Led mirror',
    'Mirrors',
    'mirror',
    'WALL MIRROR',
  ],
  'fabric-mirrors-collection': [
    'full length mirror',
    'Mirrors',
    'mirror',
    'WALL MIRROR',
    'Led mirror',
  ],
  'round-mirrors': ['WALL MIRROR', 'Vanity mirror', 'Mirrors'],
  'window-mirrors': ['mirror', 'window mirror', 'Mirrors', 'full length mirror', 'WALL MIRROR'],
  accessories: [
    'full length mirror',
    'mirror',
    'Mirrors',
    'led mirror',
    'WALL MIRROR',
    'Vanity mirror',
    'Decor',
  ],
  'accessories-1': [
    'Accessories',
    'Accessories Clearance',
    'Sculpture',
    'carpet',
    'Vase Clearance',
    'Dresser & Makeup Table',
    'full length mirror',
  ],
  'coffee-tables': [
    'coffee table',
    'coffee table Clearance',
    'Accessories Coffee Tables',
    'center table Clearance',
    'Round Coffee Tables',
  ],
  'console-tables': [
    'console table',
    'Accessories Wooden Console Tables',
    'Storage',
    'Storage Clearance',
  ],
  'side-tables': [
    'side table',
    'Accessories Smart Side Table',
    'Sculptural Stone Side Tables',
    'Accessories',
    'coffee table',
    'side table Clearance',
  ],
  'tv-tables': ['Tv table', 'Tv table Clearance', 'coffee table Clearance'],
  tables: ['coffee table', 'console table', 'side table', 'dining table', 'Tv table'],
  chairs: ['chair', 'Dining Chair', 'Lounge chair', 'Bar Stools', 'Bean Bag', 'Bench'],
  'rugs-carpets': ['carpet', 'Rug'],
  vases: ['Vase', 'Vase Clearance', 'Accessories', 'Accessories Home Decor Vases'],
  sculptures: ['Sculpture', 'Accessories', 'Sculptural Bubble Table Lamp'],
  'wall-art-and-accessories': ['Wall Art', 'wall clock', 'Accessories LED Wall Art'],
  'dried-flowers-and-artificial-plant': [
    'artificial plants',
    'Artificial Plants',
    'Accessories Artificial Plants',
  ],
  'hanger-stands-racks': [
    'HANGER',
    'Hangers',
    'Clothes Hanger Stands Racks',
    'Clothes Rack Marble Base',
  ],
  'storage-furniture': ['Dresser & Makeup Table', 'Storage', 'console table', 'Accessories'],
  'ramadan-collection': [
    'Accessories',
    'Accessories Metal Lantern',
    'Accessories Wall Lamps Ramadan Collection',
    'Accessories Lantern Ramadan Collection',
    'Ramadan',
    'Outdoor Lights',
    'Tray',
  ],
}

const GENERAL_PRODUCT_TYPES: string[] = [
  'Chandelier',
  'ceiling light',
  'floor lamp',
  'table lamp',
  'wall light',
  'Pendant Light',
  'mirror',
  'full length mirror',
  'coffee table',
  'side table',
  'console table',
  'Dining Chair',
  'carpet',
  'Wall Art',
  'Vase',
  'Sculpture',
  'Accessories',
]

function resolveProductTypeOptions(
  collectionHandle: string,
  collection: CollectionWithFacets | undefined,
  selectedProductTypes: string[],
): ProductTypeFacetOption[] {
  const facetTypes = collection?.facets?.product_types
  const optionMap = new Map<string, ProductTypeFacetOption>()

  if (Array.isArray(facetTypes) && facetTypes.length > 0) {
    for (const entry of facetTypes) {
      if (typeof entry === 'string') {
        const trimmed = entry.trim()
        if (trimmed && !optionMap.has(trimmed)) {
          optionMap.set(trimmed, { value: trimmed })
        }
      } else if (entry && typeof entry.value === 'string') {
        const trimmed = entry.value.trim()
        if (trimmed && !optionMap.has(trimmed)) {
          optionMap.set(trimmed, { ...entry, value: trimmed })
        }
      }
    }
  } else {
    const fallbackList =
      COLLECTION_PRODUCT_TYPE_FALLBACKS[collectionHandle] ?? GENERAL_PRODUCT_TYPES
    for (const typeName of fallbackList) {
      if (!optionMap.has(typeName)) {
        optionMap.set(typeName, { value: typeName })
      }
    }
  }

  // Always include currently active URL selections so they remain visible & removable
  for (const active of selectedProductTypes) {
    const trimmed = active.trim()
    if (trimmed && !optionMap.has(trimmed)) {
      optionMap.set(trimmed, { value: trimmed })
    }
  }

  return Array.from(optionMap.values())
}

type FilterCheckboxProps = {
  id: string
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  count?: number
  name?: string
  value?: string
}

function FilterCheckbox({
  id,
  checked,
  onChange,
  label,
  count,
  name,
  value,
}: FilterCheckboxProps) {
  return (
    <div className="flex items-baseline gap-2.5">
      <span className="relative top-[3px] inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          name={name}
          value={value}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer h-4 w-4 cursor-pointer appearance-none rounded-[2px] bg-black/15 shadow-[inset_1px_1px_2px_rgba(0,0,0,0.1)] transition-colors duration-200 checked:bg-[rgb(var(--accent))]"
        />
        <Icon
          name="check"
          size={10}
          className="pointer-events-none absolute text-white opacity-0 transition-opacity duration-150 peer-checked:opacity-100"
        />
      </span>
      <label
        htmlFor={id}
        className={cn(
          'cursor-pointer text-sm leading-snug transition-opacity',
          checked ? 'text-black opacity-100' : 'text-black/70 hover:text-black',
        )}
      >
        <span>{label}</span>
        {count !== undefined ? (
          <span className="ms-1 text-black/55">({count})</span>
        ) : null}
      </label>
    </div>
  )
}

type PriceRangeControlProps = {
  priceMin: string
  priceMax: string
  maxBound: number
  onChange: (nextMin: string, nextMax: string) => void
  onCommit?: (nextMin: string, nextMax: string) => void
}

function PriceRangeControl({
  priceMin,
  priceMax,
  maxBound,
  onChange,
  onCommit,
}: PriceRangeControlProps) {
  const { t } = useTranslation('catalog')
  const parsedMin = Number(priceMin)
  const parsedMax = Number(priceMax)
  const sliderMin =
    priceMin !== '' && Number.isFinite(parsedMin)
      ? Math.max(0, Math.min(maxBound, parsedMin))
      : 0
  const sliderMax =
    priceMax !== '' && Number.isFinite(parsedMax)
      ? Math.max(sliderMin, Math.min(maxBound, parsedMax))
      : maxBound

  const minPercent = maxBound > 0 ? (sliderMin / maxBound) * 100 : 0
  const maxPercent = maxBound > 0 ? (sliderMax / maxBound) * 100 : 100

  return (
    <div className="grid gap-6 pt-1">
      {/* Dual range slider matching Impact .range-group */}
      <div
        className="relative h-1 rounded-[2px]"
        style={{
          background: `linear-gradient(to var(--transform-origin-end, right), rgb(var(--text-primary) / 0.12) ${minPercent}%, rgb(var(--text-primary)) ${minPercent}%, rgb(var(--text-primary)) ${maxPercent}%, rgb(var(--text-primary) / 0.12) ${maxPercent}%)`,
        }}
      >
        <input
          type="range"
          aria-label={t('collection.priceFrom')}
          min={0}
          max={maxBound}
          step={1}
          value={sliderMin}
          onChange={(e) => {
            const nextVal = Math.min(Number(e.target.value), sliderMax)
            const nextMinStr = nextVal <= 0 ? '' : String(nextVal)
            onChange(nextMinStr, priceMax)
            onCommit?.(nextMinStr, priceMax)
          }}
          className="pointer-events-none relative z-[2] h-1 w-full appearance-none bg-transparent align-top [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-black [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-black"
        />
        <input
          type="range"
          aria-label={t('collection.priceTo')}
          min={0}
          max={maxBound}
          step={1}
          value={sliderMax}
          onChange={(e) => {
            const nextVal = Math.max(Number(e.target.value), sliderMin)
            const nextMaxStr = nextVal >= maxBound ? '' : String(nextVal)
            onChange(priceMin, nextMaxStr)
            onCommit?.(priceMin, nextMaxStr)
          }}
          className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-1 w-full appearance-none bg-transparent align-top [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-black [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-black"
        />
      </div>

      {/* Prefix inputs matching Impact .input-group & .input-prefix */}
      <div className="flex items-center gap-3">
        <label className="flex min-w-0 flex-1 items-center justify-between rounded-[min(10px,var(--rounded-button))] border border-black/12 px-3.5 py-2.5 text-sm focus-within:border-black focus-within:shadow-[inset_0_0_0_1px_#000]">
          <span className="select-none text-subdued">{t('collection.currency')}</span>
          <input
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            aria-label={`${t('collection.priceFrom')} (${t('collection.currency')})`}
            placeholder="0"
            value={priceMin}
            onChange={(e) => onChange(e.target.value, priceMax)}
            onBlur={() => onCommit?.(priceMin, priceMax)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                onCommit?.(priceMin, priceMax)
              }
            }}
            className="ms-2 w-full min-w-0 border-0 bg-transparent p-0 text-end outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </label>

        <span className="text-sm text-subdued">{t('collection.to')}</span>

        <label className="flex min-w-0 flex-1 items-center justify-between rounded-[min(10px,var(--rounded-button))] border border-black/12 px-3.5 py-2.5 text-sm focus-within:border-black focus-within:shadow-[inset_0_0_0_1px_#000]">
          <span className="select-none text-subdued">{t('collection.currency')}</span>
          <input
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            aria-label={`${t('collection.priceTo')} (${t('collection.currency')})`}
            placeholder={String(maxBound)}
            value={priceMax}
            onChange={(e) => onChange(priceMin, e.target.value)}
            onBlur={() => onCommit?.(priceMin, priceMax)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                onCommit?.(priceMin, priceMax)
              }
            }}
            className="ms-2 w-full min-w-0 border-0 bg-transparent p-0 text-end outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </label>
      </div>
    </div>
  )
}

export type CollectionSidebarFiltersProps = {
  collectionHandle: string
  collection?: CollectionWithFacets
  availability: AvailabilityFilter
  priceMin: string
  priceMax: string
  productTypes: string[]
  onChange: (updates: {
    availability?: AvailabilityFilter
    priceMin?: string
    priceMax?: string
    productTypes?: string[]
  }) => void
}

/**
 * Desktop left (start) sidebar filters matching Impact's facets-vertical layout:
 * In stock only switch, Price accordion, and Product type accordion.
 */
export function CollectionSidebarFilters({
  collectionHandle,
  collection,
  availability,
  priceMin,
  priceMax,
  productTypes,
  onChange,
}: CollectionSidebarFiltersProps) {
  const { t } = useTranslation('catalog')
  const idPrefix = useId()

  const [draftMin, setDraftMin] = useState(priceMin)
  const [draftMax, setDraftMax] = useState(priceMax)
  const debounceTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setDraftMin(priceMin)
    setDraftMax(priceMax)
  }, [priceMin, priceMax])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  const maxPriceBound = useMemo(() => {
    const apiMax = collection?.facets?.price_range?.max
    if (typeof apiMax === 'number' && apiMax > 0) {
      return Math.ceil(apiMax / 100)
    }
    return DEFAULT_MAX_PRICE
  }, [collection?.facets?.price_range?.max])

  const productTypeOptions = useMemo(
    () => resolveProductTypeOptions(collectionHandle, collection, productTypes),
    [collectionHandle, collection, productTypes],
  )

  const handlePriceDraftChange = (nextMin: string, nextMax: string) => {
    setDraftMin(nextMin)
    setDraftMax(nextMax)
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = window.setTimeout(() => {
      onChange({ priceMin: nextMin.trim(), priceMax: nextMax.trim() })
    }, 300)
  }

  const handlePriceCommit = (nextMin: string, nextMax: string) => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    const trimmedMin = nextMin.trim()
    const trimmedMax = nextMax.trim()
    if (trimmedMin !== priceMin || trimmedMax !== priceMax) {
      onChange({ priceMin: trimmedMin, priceMax: trimmedMax })
    }
  }

  const handleToggleProductType = (value: string, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...productTypes, value]))
      : productTypes.filter((item) => item !== value)
    onChange({ productTypes: next })
  }

  const switchId = `${idPrefix}-sidebar-availability`

  return (
    <div className="flex flex-col">
      {/* In stock only toggle switch */}
      <div className="accordion border-b-0">
        <div className="accordion__toggle">
          <label htmlFor={switchId} className="bold cursor-pointer text-black">
            {t('collection.inStockOnly')}
          </label>
          <input
            id={switchId}
            type="checkbox"
            role="switch"
            checked={availability === 'in'}
            onChange={(e) =>
              onChange({ availability: e.target.checked ? 'in' : '' })
            }
            className="relative grid h-5 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-black/15 p-[3px] transition-colors duration-200 checked:bg-[rgb(var(--accent))] after:block after:h-3.5 after:w-3.5 after:rounded-full after:bg-white after:shadow-[0_1px_1px_rgba(0,0,0,0.2)] after:transition-transform after:duration-200 checked:after:translate-x-[calc(var(--transform-logical-flip)*1.25rem)]"
          />
        </div>
      </div>

      <Accordion>
        <AccordionItem title={t('collection.price')} defaultOpen>
          <PriceRangeControl
            priceMin={draftMin}
            priceMax={draftMax}
            maxBound={maxPriceBound}
            onChange={handlePriceDraftChange}
            onCommit={handlePriceCommit}
          />
        </AccordionItem>

        <AccordionItem title={t('collection.productType')} defaultOpen>
          {productTypeOptions.length === 0 ? (
            <p className="text-xs text-subdued">{t('collection.noProductTypes')}</p>
          ) : (
            <div className="flex max-h-72 flex-col gap-2.5 overflow-y-auto pe-1">
              {productTypeOptions.map((option, idx) => (
                <FilterCheckbox
                  key={option.value}
                  id={`${idPrefix}-sidebar-pt-${idx}`}
                  name="filter.p.product_type"
                  value={option.value}
                  label={option.label ?? option.value}
                  count={option.count}
                  checked={productTypes.includes(option.value)}
                  onChange={(checked) =>
                    handleToggleProductType(option.value, checked)
                  }
                />
              ))}
            </div>
          )}
        </AccordionItem>
      </Accordion>
    </div>
  )
}

export type CollectionFiltersProps = {
  collectionHandle: string
  collection?: CollectionWithFacets
  sort?: CollectionSortOption
  availability: AvailabilityFilter
  priceMin: string
  priceMax: string
  productTypes: string[]
  onApply: (next: FilterDraft) => void
  onReset: () => void
}

/**
 * Mobile drawer filter & sort form matching Impact's facets-drawer.
 */
export function CollectionFilters({
  collectionHandle,
  collection,
  sort = 'manual',
  availability,
  priceMin,
  priceMax,
  productTypes,
  onApply,
  onReset,
}: CollectionFiltersProps) {
  const { t } = useTranslation('catalog')
  const idPrefix = useId()

  const [draftSort, setDraftSort] = useState<CollectionSortOption>(sort)
  const [draftAvailability, setDraftAvailability] =
    useState<AvailabilityFilter>(availability)
  const [draftPriceMin, setDraftPriceMin] = useState(priceMin)
  const [draftPriceMax, setDraftPriceMax] = useState(priceMax)
  const [draftProductTypes, setDraftProductTypes] = useState<string[]>(productTypes)

  useEffect(() => {
    setDraftSort(sort)
    setDraftAvailability(availability)
    setDraftPriceMin(priceMin)
    setDraftPriceMax(priceMax)
    setDraftProductTypes(productTypes)
  }, [sort, availability, priceMin, priceMax, productTypes])

  const maxPriceBound = useMemo(() => {
    const apiMax = collection?.facets?.price_range?.max
    if (typeof apiMax === 'number' && apiMax > 0) {
      return Math.ceil(apiMax / 100)
    }
    return DEFAULT_MAX_PRICE
  }, [collection?.facets?.price_range?.max])

  const productTypeOptions = useMemo(
    () =>
      resolveProductTypeOptions(collectionHandle, collection, draftProductTypes),
    [collectionHandle, collection, draftProductTypes],
  )

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApply({
      sort: draftSort,
      availability: draftAvailability,
      priceMin: draftPriceMin.trim(),
      priceMax: draftPriceMax.trim(),
      productTypes: draftProductTypes,
    })
  }

  const handleReset = () => {
    setDraftSort('manual')
    setDraftAvailability('')
    setDraftPriceMin('')
    setDraftPriceMax('')
    setDraftProductTypes([])
    onReset()
  }

  const handleToggleDraftProductType = (value: string, checked: boolean) => {
    setDraftProductTypes((prev) =>
      checked ? Array.from(new Set([...prev, value])) : prev.filter((item) => item !== value),
    )
  }

  const switchId = `${idPrefix}-drawer-availability`

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-full flex-col">
      <div className="flex-1">
        <Accordion>
          <AccordionItem title={t('collection.sortBy')}>
            <fieldset className="flex flex-col gap-2.5">
              <legend className="sr-only">{t('collection.sortBy')}</legend>
              {COLLECTION_SORT_OPTIONS.map((optionValue) => (
                <label
                  key={optionValue}
                  className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-black"
                >
                  <input
                    type="radio"
                    name="drawer-sort-by"
                    value={optionValue}
                    checked={draftSort === optionValue}
                    onChange={() => setDraftSort(optionValue)}
                    className="h-4 w-4 accent-black"
                  />
                  <span>{t(`collection.sortOptions.${optionValue}`)}</span>
                </label>
              ))}
            </fieldset>
          </AccordionItem>
        </Accordion>

        {/* In stock only toggle switch */}
        <div className="accordion border-t-0 border-b-0">
          <div className="accordion__toggle">
            <label htmlFor={switchId} className="bold cursor-pointer text-black">
              {t('collection.inStockOnly')}
            </label>
            <input
              id={switchId}
              type="checkbox"
              role="switch"
              checked={draftAvailability === 'in'}
              onChange={(e) =>
                setDraftAvailability(e.target.checked ? 'in' : '')
              }
              className="relative grid h-5 w-10 shrink-0 cursor-pointer appearance-none rounded-full bg-black/15 p-[3px] transition-colors duration-200 checked:bg-[rgb(var(--accent))] after:block after:h-3.5 after:w-3.5 after:rounded-full after:bg-white after:shadow-[0_1px_1px_rgba(0,0,0,0.2)] after:transition-transform after:duration-200 checked:after:translate-x-[calc(var(--transform-logical-flip)*1.25rem)]"
            />
          </div>
        </div>

        <Accordion>
          <AccordionItem title={t('collection.price')} defaultOpen>
            <PriceRangeControl
              priceMin={draftPriceMin}
              priceMax={draftPriceMax}
              maxBound={maxPriceBound}
              onChange={(nextMin, nextMax) => {
                setDraftPriceMin(nextMin)
                setDraftPriceMax(nextMax)
              }}
            />
          </AccordionItem>

          <AccordionItem title={t('collection.productType')} defaultOpen>
            {productTypeOptions.length === 0 ? (
              <p className="text-xs text-subdued">{t('collection.noProductTypes')}</p>
            ) : (
              <div className="flex max-h-60 flex-col gap-2.5 overflow-y-auto pe-1">
                {productTypeOptions.map((option, idx) => (
                  <FilterCheckbox
                    key={option.value}
                    id={`${idPrefix}-drawer-pt-${idx}`}
                    name="drawer.filter.p.product_type"
                    value={option.value}
                    label={option.label ?? option.value}
                    count={option.count}
                    checked={draftProductTypes.includes(option.value)}
                    onChange={(checked) =>
                      handleToggleDraftProductType(option.value, checked)
                    }
                  />
                ))}
              </div>
            )}
          </AccordionItem>
        </Accordion>
      </div>

      <div className="sticky bottom-0 mt-auto flex flex-col gap-2.5 bg-gradient-to-b from-white/0 via-white/95 to-white pb-2 pt-5">
        <Button type="submit" size="xl" className="w-full">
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
