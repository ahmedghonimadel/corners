import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { HomeSection, ProductCard } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { Icon } from '@/components/ui/Icon'
import { Price } from '@/components/ui/Price'
import { Rating } from '@/components/ui/Rating'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { SectionHeader } from '../SectionHeader'
import { readLocalizedString, readNumber, resolveMediaUrl } from '../utils'

type SpotItem = {
  x: number
  y: number
  productHandle: string | null
  title: string
  text: string
  product?: ProductCard
}

function parseSpots(
  rawSpots: unknown,
  products: ProductCard[],
  locale: 'en' | 'ar',
): SpotItem[] {
  if (!Array.isArray(rawSpots)) return []
  const productByHandle = new Map(products.map((p) => [p.handle, p]))

  return rawSpots
    .map((item): SpotItem | null => {
      if (!item || typeof item !== 'object') return null
      const spot = item as Record<string, unknown>
      const productHandle =
        typeof spot.product_handle === 'string' && spot.product_handle
          ? spot.product_handle
          : null
      const product = productHandle ? productByHandle.get(productHandle) : undefined
      return {
        x: Math.max(0, Math.min(100, readNumber(spot.x, 50))),
        y: Math.max(0, Math.min(100, readNumber(spot.y, 50))),
        productHandle,
        title: readLocalizedString(spot.title, locale) || product?.title || '',
        text: readLocalizedString(spot.text, locale),
        product,
      }
    })
    .filter((spot): spot is SpotItem => spot !== null)
}

export function HotSpotsSection({ section }: { section: HomeSection }) {
  const { t } = useTranslation('home')
  const { locale } = useLocale()
  const baseId = useId().replace(/:/g, '')
  const containerRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const image = resolveMediaUrl(section.settings.image)
  const mobileImage = resolveMediaUrl(section.settings.mobile_image) || image
  const heading = readLocalizedString(section.settings.heading, locale)
  const spots = parseSpots(section.settings.spots, section.products ?? [], locale)

  useEffect(() => {
    if (activeIndex === null) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveIndex(null)
      }
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setActiveIndex(null)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [activeIndex])

  if (!image && !mobileImage) return null

  const activeSpot = activeIndex !== null ? spots[activeIndex] : undefined

  return (
    <section className="bg-white">
      <div className="section section-full">
        <div className="container">
          <div className="section-stack">
            {heading ? <SectionHeader title={heading} /> : null}

            <div ref={containerRef} className="hot-spots-canvas">
              <ResponsiveImage
                src={image || mobileImage}
                alt={heading || t('hotSpots.openSpot', { index: 1 })}
                sizes="100vw"
                className="hidden md:block w-full rounded-lg object-cover"
              />
              <ResponsiveImage
                src={mobileImage}
                alt={heading || t('hotSpots.openSpot', { index: 1 })}
                sizes="100vw"
                className="md:hidden w-full rounded-lg object-cover"
              />

              {spots.map((spot, index) => {
                const isOpen = activeIndex === index
                const popoverId = `hotspot-popover-${baseId}-${index}`
                const anchorLeft = spot.x > 55

                return (
                  <div
                    key={index}
                    className={cn('hot-spot', isOpen && 'hot-spot--active')}
                    style={{
                      left: `${spot.x}%`,
                      top: `${spot.y}%`,
                    }}
                  >
                    <button
                      type="button"
                      aria-controls={popoverId}
                      aria-expanded={isOpen}
                      aria-label={spot.title || t('hotSpots.openSpot', { index: index + 1 })}
                      onClick={() => setActiveIndex(isOpen ? null : index)}
                      className="hot-spot__dot tap-area"
                    >
                      <Icon name="plus" size={10} />
                    </button>

                    {isOpen ? (
                      <div
                        id={popoverId}
                        role="dialog"
                        aria-label={spot.title || t('hotSpots.openSpot', { index: index + 1 })}
                        className={cn(
                          'hot-spot-popover hidden md:block absolute top-1/2 -translate-y-1/2 w-[310px] p-6 z-30',
                          anchorLeft ? 'right-[calc(100%+18px)]' : 'left-[calc(100%+18px)]',
                        )}
                      >
                        <SpotPopoverBody spot={spot} onClose={() => setActiveIndex(null)} />
                      </div>
                    ) : null}
                  </div>
                )
              })}

              {activeSpot ? (
                <div
                  role="dialog"
                  aria-label={activeSpot.title}
                  className="hot-spot-popover md:hidden mt-4 p-5 border border-black/10"
                >
                  <SpotPopoverBody spot={activeSpot} onClose={() => setActiveIndex(null)} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function SpotPopoverBody({
  spot,
  onClose,
}: {
  spot: SpotItem
  onClose: () => void
}) {
  const { t } = useTranslation('home')
  const product = spot.product

  if (product) {
    const thumb = product.images[0]
    return (
      <div className="relative flex flex-col gap-3 text-start">
        <button
          type="button"
          onClick={onClose}
          aria-label={t('actions.close')}
          className="absolute -top-2 -end-2 p-1 text-black/55 hover:text-black"
        >
          <Icon name="close" size={14} />
        </button>

        <div className="flex items-start gap-3">
          <LocalizedLink
            to={`/products/${product.handle}`}
            className="w-16 h-16 shrink-0 overflow-hidden rounded bg-[#f8f8f8]"
          >
            <ResponsiveImage
              src={resolveMediaUrl(thumb?.url)}
              alt={thumb?.alt ?? product.title}
              className="w-full h-full object-cover"
            />
          </LocalizedLink>
          <div className="min-w-0 flex-1 pe-4">
            <LocalizedLink
              to={`/products/${product.handle}`}
              className="text-sm font-bold text-black hover:opacity-75 line-clamp-2"
            >
              {product.title}
            </LocalizedLink>
            <Price
              price={product.price}
              compareAtPrice={product.compare_at_price}
              align="start"
              className="mt-1"
            />
            {product.rating.count > 0 ? (
              <Rating
                average={product.rating.average}
                count={product.rating.count}
                size={12}
                className="mt-1"
              />
            ) : null}
          </div>
        </div>

        <LocalizedLink
          to={`/products/${product.handle}`}
          className="button button--sm w-full"
        >
          {t('actions.viewProduct')}
        </LocalizedLink>
      </div>
    )
  }

  return (
    <div className="relative prose text-start">
      <button
        type="button"
        onClick={onClose}
        aria-label={t('actions.close')}
        className="absolute -top-2 -end-2 p-1 text-black/55 hover:text-black"
      >
        <Icon name="close" size={14} />
      </button>
      {spot.title ? <p className="h6 text-black font-bold pe-4">{spot.title}</p> : null}
      {spot.text ? <p className="text-sm text-black/80 mt-2">{spot.text}</p> : null}
    </div>
  )
}
