import { useTranslation } from 'react-i18next'
import { LocalizedLink } from '@/lib/locale'
import { Seo } from '@/components/layout/Seo'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { useCollections } from './api'

export default function CollectionsPage() {
  const { t } = useTranslation('catalog')
  const { data: collections, isLoading, isError, refetch } = useCollections()

  return (
    <>
      <Seo
        title={t('collections.seoTitle')}
        description={t('collections.seoDescription')}
      />

      <section className="section">
        <div className="container">
          <div className="section-stack">
            <h1 className="h1 text-center">{t('collections.title')}</h1>

            {isLoading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {Array.from({ length: 6 }, (_, idx) => (
                  <div
                    key={idx}
                    className="skeleton aspect-[4/3] w-full rounded-[var(--rounded-sm)]"
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : isError ? (
              <div className="empty-state">
                <p className="text-base text-black/70">{t('errors.loadingError')}</p>
                <Button variant="secondary" onClick={() => void refetch()}>
                  {t('errors.retry')}
                </Button>
              </div>
            ) : !collections || collections.length === 0 ? (
              <div className="empty-state">
                <p className="text-base text-black/70">{t('collections.empty')}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {collections.map((collection, index) => (
                  <LocalizedLink
                    key={collection.id}
                    to={`/collections/${collection.handle}`}
                    className="group relative block aspect-[4/3] overflow-hidden rounded-[var(--rounded-sm)] bg-black/5"
                  >
                    <ResponsiveImage
                      src={collection.image?.url}
                      alt={collection.image?.alt ?? collection.title}
                      priority={index < 3}
                      sizes="(max-width: 699px) 92vw, (max-width: 1023px) 46vw, 30vw"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    <div
                      className="absolute inset-0 bg-black/35 transition-colors duration-300 group-hover:bg-black/45"
                      aria-hidden="true"
                    />

                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                      <h2 className="h3 text-white">{collection.title}</h2>
                      <p className="text-xs font-semibold uppercase tracking-wider text-white/85">
                        {t('collections.productsCount', {
                          count: collection.products_count,
                        })}
                      </p>
                      <span
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition-transform duration-300 group-hover:scale-105"
                        aria-hidden="true"
                      >
                        <Icon name="chevron-right" size={10} flipRtl />
                      </span>
                    </div>
                  </LocalizedLink>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
