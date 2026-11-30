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
      <div className="flex flex-col gap-2.5">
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
                  'rounded-[var(--rounded-button)] border px-4 py-2 text-sm font-semibold transition-colors',
                  isSelected
                    ? 'border-black bg-black text-white'
                    : 'border-black/20 bg-white text-black hover:border-black',
                  !variant.available && !isSelected && 'opacity-50 line-through',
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
    <div className="flex flex-col gap-5">
      {optionGroups.map((group) => {
        const selectedValue = currentOptions[group.name] ?? ''

        return (
          <fieldset key={group.name} className="flex flex-col gap-2.5">
            <legend className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-black/70">{group.name}:</span>
              <span className="font-bold text-black">{selectedValue}</span>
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
                      'rounded-[var(--rounded-button)] border px-4 py-2 text-sm font-semibold transition-colors',
                      isSelected
                        ? 'border-black bg-black text-white'
                        : 'border-black/20 bg-white text-black hover:border-black',
                      !hasAvailable && !isSelected && 'opacity-50 line-through',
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
