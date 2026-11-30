import type { HomeSection } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'
import { readLocalizedString } from '../utils'

const REPEAT_COUNT = 8

export function ScrollingTextSection({ section }: { section: HomeSection }) {
  const { locale } = useLocale()
  const rawItems = Array.isArray(section.settings.items) ? section.settings.items : []
  const items = rawItems
    .map((item) => readLocalizedString(item, locale))
    .filter((text) => text.trim().length > 0)

  if (items.length === 0) return null

  const repeatedItems = Array.from(
    { length: Math.max(REPEAT_COUNT, items.length * 4) },
    (_, idx) => items[idx % items.length],
  )

  return (
    <section className="py-5 sm:py-7 bg-white">
      <div className="scrolling-text">
        <div className="scrolling-text__wrapper">
          <div className="scrolling-text__track">
            {repeatedItems.map((text, index) => (
              <span
                key={`primary-${index}`}
                className="scrolling-text__text heading"
                aria-hidden={index > 0 ? 'true' : undefined}
              >
                {text}
              </span>
            ))}
          </div>
          <div className="scrolling-text__track scrolling-text__duplicate" aria-hidden="true">
            {repeatedItems.map((text, index) => (
              <span key={`dup-${index}`} className="scrolling-text__text heading">
                {text}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
