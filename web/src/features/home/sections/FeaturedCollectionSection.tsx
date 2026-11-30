import { useTranslation } from 'react-i18next'
import type { HomeSection } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'
import { ProductCarousel } from '@/components/product/ProductCarousel'
import { SectionHeader } from '../SectionHeader'
import { readLocalizedString, readNumber } from '../utils'

export function FeaturedCollectionSection({ section }: { section: HomeSection }) {
  const { t } = useTranslation('home')
  const { locale } = useLocale()

  const rawProducts = section.products ?? []
  if (rawProducts.length === 0) return null

  const limit = readNumber(section.settings.limit, rawProducts.length)
  const products = limit > 0 ? rawProducts.slice(0, limit) : rawProducts

  const title = readLocalizedString(section.settings.title, locale)
  const subheading = readLocalizedString(section.settings.subheading, locale)
  const handle =
    typeof section.settings.collection_handle === 'string'
      ? section.settings.collection_handle
      : ''
  const viewAllText =
    readLocalizedString(section.settings.view_all_text, locale) || t('actions.viewAll')
  const viewAllUrl =
    typeof section.settings.view_all_url === 'string' && section.settings.view_all_url
      ? section.settings.view_all_url
      : handle
        ? `/collections/${handle}`
        : ''

  return (
    <section className="bg-white">
      <div className="section section-full">
        <div className="container">
          <div className="section-stack">
            <SectionHeader
              title={title}
              subheading={subheading}
              viewAllText={viewAllText}
              viewAllUrl={viewAllUrl}
            />
            <ProductCarousel products={products} />
          </div>
        </div>
      </div>
    </section>
  )
}
