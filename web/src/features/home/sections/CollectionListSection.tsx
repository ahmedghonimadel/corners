import { useTranslation } from 'react-i18next'
import type { HomeSection } from '@/lib/api/types'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { SectionHeader } from '../SectionHeader'
import { readLocalizedString, resolveMediaUrl } from '../utils'

export function CollectionListSection({ section }: { section: HomeSection }) {
  const { t } = useTranslation('home')
  const { locale } = useLocale()

  const collections = section.collections ?? []
  if (collections.length === 0) return null

  const title = readLocalizedString(section.settings.title, locale)
  const viewAllText =
    readLocalizedString(section.settings.view_all_text, locale) || t('actions.viewAll')
  const viewAllUrl =
    typeof section.settings.view_all_url === 'string' && section.settings.view_all_url
      ? section.settings.view_all_url
      : '/collections'

  return (
    <section className="bg-[#f0f0f0]">
      <div className="section section-full">
        <div className="container">
          <div className="section-stack">
            <SectionHeader
              title={title}
              viewAllText={viewAllText}
              viewAllUrl={viewAllUrl}
            />

            <div className="collection-list">
              {collections.map((collection) => (
                <LocalizedLink
                  key={collection.id}
                  to={`/collections/${collection.handle}`}
                  className="collection-card shadow-sm"
                >
                  <div className="collection-card__media">
                    <ResponsiveImage
                      src={resolveMediaUrl(collection.image?.url)}
                      alt={collection.image?.alt ?? collection.title}
                      sizes="(max-width: 699px) 45vw, (max-width: 999px) 45vw, (max-width: 1399px) 30vw, 340px"
                      className="collection-card__image"
                    />
                    <div className="collection-card__content-wrapper">
                      <div className="collection-card__content prose">
                        <p className="h3 collection-card__title text-white">
                          {collection.title}
                        </p>
                      </div>
                      <svg
                        role="presentation"
                        focusable="false"
                        width={40}
                        height={40}
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="collection-card__arrow reverse-icon text-white"
                      >
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M12 24c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12s5.373 12 12 12ZM10.47 9.53 12.94 12l-2.47 2.47 1.06 1.06 3-3 .53-.53-.53-.53-3-3-1.06 1.06Z"
                          fill="currentColor"
                        />
                      </svg>
                    </div>
                  </div>
                </LocalizedLink>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
