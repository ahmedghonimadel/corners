import { useMemo } from 'react'
import type { Variant } from '@/lib/api/types'
import { cn } from '@/lib/cn'

export type VariantPickerProps = {
  variants: Variant[]
  selectedVariant: Variant | null
  onSelectVariant: (variant: Variant) => void
}

type OptionGroup = {
  name: string
  values: string[]
}

function extractOptionGroups(variants: Variant[]): OptionGroup[] {
  const order: string[] = []
  const map = new Map<string, Set<string>>()

  for (const variant of variants) {
    const entries = Object.entries(variant.options ?? {})
    for (const [name, value] of entries) {
      if (!value) continue
      if (!map.has(name)) {
        map.set(name, new Set())
        order.push(name)
      }
      map.get(name)?.add(value)
    }
  }

  return order.map((name) => ({
    name,
    values: Array.from(map.get(name) ?? []),
  }))
}

export function VariantPicker({
  variants,
  selectedVariant,
  onSelectVariant,
}: VariantPickerProps) {
  const optionGroups = useMemo(() => extractOptionGroups(variants), [variants])

  if (variants.length === 0) return null

  // Fallback when variants have no structured options map: select by variant title directly
  if (optionGroups.length === 0) {
    return (
      <div className="grid gap-6">
        <div className="flex flex-wrap gap-2">
          {variants.map((variant) => {
            const isSelected = selectedVariant?.id === variant.id
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => onSelectVariant(variant)}
                aria-pressed={isSelected}
                className={cn(
                  'relative inline-flex h-[var(--input-height)] items-center justify-center whitespace-nowrap rounded-[var(--rounded-button)] border px-5 text-sm transition-all',
                  isSelected
                    ? 'border-transparent bg-white font-semibold text-black ring-2 ring-black'
                    : 'border-black/12 bg-white text-black hover:border-black/45',
                  !variant.available &&
                    'text-black/50 bg-[linear-gradient(to_bottom_right,transparent_50%,currentColor_50%_calc(50%+1.5px),transparent_calc(50%+1.5px))]',
                )}
              >
                {variant.title}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const currentOptions = selectedVariant?.options ?? {}

  const handleSelectOption = (optionName: string, optionValue: string) => {
    const desired = {
      ...currentOptions,
      [optionName]: optionValue,
    }

    const exactMatch = variants.find((variant) =>
      optionGroups.every(
        (group) => variant.options?.[group.name] === desired[group.name],
      ),
    )

    if (exactMatch) {
      onSelectVariant(exactMatch)
      return
    }

    const partialMatch = variants.find(
      (variant) => variant.options?.[optionName] === optionValue,
    )
    if (partialMatch) {
      onSelectVariant(partialMatch)
    }
  }

  return (
    <div className="grid gap-6">
      {optionGroups.map((group) => {
        const selectedValue = currentOptions[group.name] ?? ''

        return (
          <fieldset key={group.name} className="flex flex-col gap-2">
            <legend className="mb-2 flex items-baseline gap-1.5 text-sm">
              <span className="text-subdued">{group.name}:</span>
              <span className="font-semibold text-black">{selectedValue}</span>
            </legend>

            <div className="flex flex-wrap gap-2">
              {group.values.map((value) => {
                const isSelected = selectedValue === value
                const hasAvailable = variants.some(
                  (v) => v.options?.[group.name] === value && v.available,
                )

                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => handleSelectOption(group.name, value)}
                    aria-pressed={isSelected}
                    className={cn(
                      'relative inline-flex h-[var(--input-height)] items-center justify-center whitespace-nowrap rounded-[var(--rounded-button)] border px-5 text-sm transition-all',
                      isSelected
                        ? 'border-transparent bg-white font-semibold text-black ring-2 ring-black'
                        : 'border-black/12 bg-white text-black hover:border-black/45',
                      !hasAvailable &&
                        'text-black/50 bg-[linear-gradient(to_bottom_right,transparent_50%,currentColor_50%_calc(50%+1.5px),transparent_calc(50%+1.5px))]',
                    )}
                  >
                    {value}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )
      })}
    </div>
  )
}
