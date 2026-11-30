import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigation } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import type { Swiper as SwiperInstance } from 'swiper'
import 'swiper/css'
import type { ProductCard as ProductCardType } from '@/lib/api/types'
import { cn } from '@/lib/cn'
import { useLocale } from '@/lib/locale'
import { Icon } from '@/components/ui/Icon'
import { ProductCard } from './ProductCard'

export type ProductCarouselProps = {
  products: ProductCardType[]
  className?: string
}

export function ProductCarousel({ products, className }: ProductCarouselProps) {
  const { t } = useTranslation('common')
  const { dir } = useLocale()
  const navId = useId().replace(/:/g, '')
  const prevClass = `carousel-prev-${navId}`
  const nextClass = `carousel-next-${navId}`
  const [isBeginning, setIsBeginning] = useState(true)
  const [isEnd, setIsEnd] = useState(false)

  if (products.length === 0) return null

  const syncEdges = (swiper: SwiperInstance) => {
    setIsBeginning(swiper.isBeginning)
    setIsEnd(swiper.isEnd)
  }

  return (
    <div className={cn('relative', className)}>
      <Swiper
        key={dir}
        dir={dir}
        modules={[Navigation]}
        navigation={{
          prevEl: `.${prevClass}`,
          nextEl: `.${nextClass}`,
        }}
        onSwiper={syncEdges}
        onSlideChange={syncEdges}
        spaceBetween={16}
        slidesPerView={1.35}
        breakpoints={{
          640: {
            slidesPerView: 2.3,
            spaceBetween: 20,
          },
          768: {
            slidesPerView: 3,
            spaceBetween: 20,
          },
          1024: {
            slidesPerView: 4,
            spaceBetween: 24,
          },
        }}
      >
        {products.map((product, index) => (
          <SwiperSlide key={product.id}>
            <ProductCard product={product} priority={index < 4} />
          </SwiperSlide>
        ))}
      </Swiper>

      <button
        type="button"
        aria-label={t('a11y.carouselPrev')}
        disabled={isBeginning}
        className={cn(
          prevClass,
          'hidden md:inline-flex absolute start-2 top-[38%] z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-white text-black shadow-[var(--shadow-sm)] transition-opacity hover:bg-black hover:text-white disabled:pointer-events-none disabled:opacity-0',
        )}
      >
        <Icon name="chevron-left" size={8} flipRtl />
      </button>

      <button
        type="button"
        aria-label={t('a11y.carouselNext')}
        disabled={isEnd}
        className={cn(
          nextClass,
          'hidden md:inline-flex absolute end-2 top-[38%] z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/15 bg-white text-black shadow-[var(--shadow-sm)] transition-opacity hover:bg-black hover:text-white disabled:pointer-events-none disabled:opacity-0',
        )}
      >
        <Icon name="chevron-right" size={8} flipRtl />
      </button>
    </div>
  )
}
