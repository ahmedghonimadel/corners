import { useRef, useState, type CSSProperties, type SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Autoplay, EffectFade } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import type { Swiper as SwiperInstance } from 'swiper'
import 'swiper/css'
import 'swiper/css/effect-fade'
import type { HomeSection } from '@/lib/api/types'
import { useLocale } from '@/lib/locale'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { SmartLink } from '../SmartLink'
import { readLocalizedString, resolveMediaUrl } from '../utils'

type SlideData = {
  image: string
  mobileImage: string
  heading: string
  subheading: string
  buttonText: string
  buttonUrl: string
}

function parseSlides(
  rawSlides: unknown,
  locale: 'en' | 'ar',
): SlideData[] {
  if (!Array.isArray(rawSlides)) return []
  return rawSlides
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const slide = item as Record<string, unknown>
      const image = resolveMediaUrl(slide.image)
      const mobileImage = resolveMediaUrl(slide.mobile_image) || image
      if (!image && !mobileImage) return null
      return {
        image: image || mobileImage,
        mobileImage,
        heading: readLocalizedString(slide.heading, locale),
        subheading: readLocalizedString(slide.subheading, locale),
        buttonText: readLocalizedString(slide.button_text, locale),
        buttonUrl: typeof slide.button_url === 'string' ? slide.button_url : '',
      }
    })
    .filter((slide): slide is SlideData => slide !== null)
}

export function SlideshowSection({ section }: { section: HomeSection }) {
  const { t } = useTranslation('home')
  const { locale, dir } = useLocale()
  const swiperRef = useRef<SwiperInstance | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [ratios, setRatios] = useState<{ desktop?: number; mobile?: number }>({})

  const measureRatio = (key: 'desktop' | 'mobile') => (event: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget
    if (naturalWidth > 0 && naturalHeight > 0) {
      setRatios((prev) => (prev[key] ? prev : { ...prev, [key]: naturalWidth / naturalHeight }))
    }
  }

  const slides = parseSlides(section.settings.slides, locale)
  if (slides.length === 0) return null

  const hasMultiple = slides.length > 1

  const goToSlide = (index: number) => {
    const swiper = swiperRef.current
    if (!swiper) return
    if (hasMultiple) {
      swiper.slideToLoop(index)
    } else {
      swiper.slideTo(index)
    }
  }

  return (
    <section
      className="slideshow"
      style={
        {
          '--slideshow-ratio-desktop': ratios.desktop,
          '--slideshow-ratio-mobile': ratios.mobile,
        } as CSSProperties
      }
      aria-roledescription="carousel"
      aria-label={t('slideshow.regionLabel')}
    >
      <Swiper
        key={dir}
        dir={dir}
        modules={[Autoplay, EffectFade]}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        loop={hasMultiple}
        autoplay={
          hasMultiple
            ? {
                delay: 8000,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }
            : false
        }
        onSwiper={(swiper) => {
          swiperRef.current = swiper
        }}
        onSlideChange={(swiper) => {
          setActiveIndex(swiper.realIndex)
        }}
        className="w-full"
      >
        {slides.map((slide, index) => {
          const isFirst = index === 0
          const hasText = Boolean(slide.subheading || slide.heading || slide.buttonText)

          return (
            <SwiperSlide key={`${slide.image}-${index}`} className="slideshow__slide">
              <div
                className="content-over-media"
                style={{
                  ['--content-over-media-content-max-width' as string]: '780px',
                  ['--content-over-media-overlay' as string]: hasText ? '0 0 0 / 0.3' : '0 0 0 / 0',
                }}
              >
                <ResponsiveImage
                  src={slide.image}
                  alt={slide.heading || slide.subheading || ''}
                  priority={isFirst}
                  sizes="100vw"
                  onLoad={isFirst ? measureRatio('desktop') : undefined}
                  className="slideshow__image hidden sm:block"
                />
                <ResponsiveImage
                  src={slide.mobileImage}
                  alt={slide.heading || slide.subheading || ''}
                  priority={isFirst}
                  sizes="100vw"
                  onLoad={isFirst ? measureRatio('mobile') : undefined}
                  className="slideshow__image sm:hidden"
                />

                {!hasText && slide.buttonUrl ? (
                  <SmartLink
                    to={slide.buttonUrl}
                    ariaLabel={t('actions.viewProduct')}
                    className="absolute inset-0 z-10"
                  >
                    <span className="sr-only">{t('actions.viewAll')}</span>
                  </SmartLink>
                ) : null}

                {hasText ? (
                  <div className="content-over-media__body text-center text-white px-4 pt-12 sm:pt-16">
                    <div className="prose">
                      {slide.subheading ? (
                        <p className="bold text-sm sm:text-base tracking-wide">
                          {slide.subheading}
                        </p>
                      ) : null}
                      {slide.heading ? (
                        <p className="h0 mt-2 text-white">{slide.heading}</p>
                      ) : null}
                      {slide.buttonText && slide.buttonUrl ? (
                        <div className="mt-6">
                          <SmartLink
                            to={slide.buttonUrl}
                            className="button button--xl slideshow__cta"
                          >
                            {slide.buttonText}
                          </SmartLink>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            </SwiperSlide>
          )
        })}
      </Swiper>

      {hasMultiple ? (
        <div className="slideshow__controls">
          {/* The reference shows dots only (no prev/next buttons). */}
          <div
            className="stretching-dots"
            role="tablist"
            aria-label={t('slideshow.paginationLabel')}
          >
            {slides.map((_, index) => (
              <button
                key={index}
                type="button"
                role="tab"
                aria-selected={activeIndex === index}
                aria-current={activeIndex === index ? 'true' : 'false'}
                onClick={() => goToSlide(index)}
                className="tap-area"
              >
                <span className="sr-only">
                  {t('actions.goToItem', { index: index + 1 })}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
