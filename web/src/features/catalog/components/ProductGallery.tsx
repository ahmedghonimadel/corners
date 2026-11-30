import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Image } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { Icon } from '@/components/ui/Icon'
import { Modal } from '@/components/ui/Modal'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'

export type ProductGalleryProps = {
  images: Image[]
  title: string
}

export function ProductGallery({ images, title }: ProductGalleryProps) {
  const { t } = useTranslation('catalog')
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  const safeImages: Image[] =
    images.length > 0 ? images : [{ url: '', alt: title }]

  const clampedIndex = activeIndex < safeImages.length ? activeIndex : 0
  const activeImage = safeImages[clampedIndex]
  const hasMultiple = safeImages.length > 1

  const goPrev = () => {
    setActiveIndex((prev) => (prev <= 0 ? safeImages.length - 1 : prev - 1))
  }

  const goNext = () => {
    setActiveIndex((prev) => (prev >= safeImages.length - 1 ? 0 : prev + 1))
  }

  useEffect(() => {
    if (!lightboxOpen || !hasMultiple) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setActiveIndex((prev) => (prev <= 0 ? safeImages.length - 1 : prev - 1))
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        setActiveIndex((prev) => (prev >= safeImages.length - 1 ? 0 : prev + 1))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxOpen, hasMultiple, safeImages.length])

  return (
    <>
      <div
        className={cn(
          'grid grid-cols-[minmax(0,1fr)] gap-[var(--spacing-5)] min-[1000px]:gap-x-[var(--spacing-12)] min-[1000px]:gap-y-[var(--spacing-6)]',
          hasMultiple && 'min-[1150px]:grid-cols-[auto_minmax(0,1fr)] min-[1150px]:items-start',
        )}
      >
        {/* Main Image */}
        <div className="group relative overflow-hidden rounded-[var(--rounded-sm)] bg-[#f8f8f8] min-[1150px]:order-2">
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={t('product.zoomImage')}
            className="block w-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-black"
          >
            <ResponsiveImage
              src={activeImage.url}
              alt={activeImage.alt ?? title}
              priority
              sizes="(max-width: 999px) 95vw, 50vw"
              className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </button>

          {/* Zoom button matching Impact .product-gallery__zoom > .circle-button */}
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={t('product.zoomImage')}
            className="absolute top-4 end-4 inline-flex h-[2.1875rem] w-[2.1875rem] items-center justify-center rounded-full border border-black/12 bg-white/95 text-black shadow-[var(--shadow-sm)] transition-colors hover:bg-black hover:text-white min-[1000px]:top-auto min-[1000px]:bottom-6 min-[1000px]:end-6 min-[1000px]:h-14 min-[1000px]:w-14"
          >
            <svg
              role="presentation"
              focusable="false"
              width={17}
              height={17}
              viewBox="0 0 22 22"
              fill="none"
              strokeWidth={1.6}
            >
              <circle cx="10" cy="10" r="6.5" stroke="currentColor" />
              <path
                d="M10 7v6M7 10h6M15 15l4 4"
                stroke="currentColor"
                strokeLinecap="round"
              />
            </svg>
          </button>

          {hasMultiple ? (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label={t('product.previousImage')}
                className="absolute start-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-white/90 text-black opacity-0 shadow-[var(--shadow-sm)] transition-opacity hover:bg-black hover:text-white focus:opacity-100 group-hover:opacity-100"
              >
                <Icon name="chevron-left" size={8} flipRtl />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label={t('product.nextImage')}
                className="absolute end-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-white/90 text-black opacity-0 shadow-[var(--shadow-sm)] transition-opacity hover:bg-black hover:text-white focus:opacity-100 group-hover:opacity-100"
              >
                <Icon name="chevron-right" size={8} flipRtl />
              </button>
            </>
          ) : null}
        </div>

        {/* Thumbnails matching Impact .product-gallery--desktop-thumbnails-left */}
        {hasMultiple ? (
          <div className="min-[1150px]:order-1">
            <div className="grid auto-cols-[56px] grid-flow-col items-end gap-2 overflow-x-auto pb-1 min-[700px]:auto-cols-[64px] min-[1000px]:gap-4 min-[1150px]:max-h-[600px] min-[1150px]:grid-flow-row min-[1150px]:gap-2.5 min-[1150px]:overflow-y-auto min-[1150px]:overflow-x-hidden min-[1150px]:pb-0">
              {safeImages.map((image, idx) => {
                const isSelected = idx === clampedIndex
                return (
                  <button
                    key={`${image.url}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-current={isSelected ? 'true' : undefined}
                    aria-label={t('product.thumbnailAlt', { index: idx + 1 })}
                    className={cn(
                      'relative block w-full shrink-0 overflow-hidden transition-opacity after:mt-1 after:block after:h-[2px] after:w-full after:bg-current after:transition-opacity after:duration-150',
                      isSelected
                        ? 'opacity-100 after:opacity-100'
                        : 'opacity-70 hover:opacity-100 after:opacity-0',
                    )}
                  >
                    <ResponsiveImage
                      src={image.url}
                      alt={image.alt ?? title}
                      className="aspect-square w-full rounded-[var(--rounded-xs)] bg-[#f8f8f8] object-cover"
                    />
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}
      </div>

      {/* Lightbox Modal */}
      <Modal
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        size="xl"
        title={title}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="relative flex w-full items-center justify-center bg-[#f8f8f8]">
            <ResponsiveImage
              src={activeImage.url}
              alt={activeImage.alt ?? title}
              priority
              className="max-h-[70vh] w-auto object-contain"
            />

            {hasMultiple ? (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={t('product.previousImage')}
                  className="absolute start-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-white text-black shadow-[var(--shadow-sm)] hover:bg-black hover:text-white"
                >
                  <Icon name="chevron-left" size={9} flipRtl />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={t('product.nextImage')}
                  className="absolute end-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-white text-black shadow-[var(--shadow-sm)] hover:bg-black hover:text-white"
                >
                  <Icon name="chevron-right" size={9} flipRtl />
                </button>
              </>
            ) : null}
          </div>

          {hasMultiple ? (
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-black/65">
                {t('product.imageCounter', {
                  current: clampedIndex + 1,
                  total: safeImages.length,
                })}
              </span>
            </div>
          ) : null}
        </div>
      </Modal>
    </>
  )
}
