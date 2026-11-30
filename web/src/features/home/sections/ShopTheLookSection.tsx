import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { HomeSection, ProductCard as ProductCardType } from '@/lib/api/types'
import { LocalizedLink, useLocale } from '@/lib/locale'
import { useAddToCart } from '@/features/cart/hooks'
import { useCartDrawer } from '@/components/layout/cart-drawer-store'
import { ProductCard } from '@/components/product/ProductCard'
import { Icon } from '@/components/ui/Icon'
import { Price } from '@/components/ui/Price'
import { ResponsiveImage } from '@/components/ui/ResponsiveImage'
import { SectionHeader } from '../SectionHeader'
import { readLocalizedString, readNumber, resolveMediaUrl } from '../utils'

type LookSpot = {
  x: number
  y: number
  product: ProductCardType
}

type LookItem = {
  image: string
  spots: LookSpot[]
}

function parseLooks(rawLooks: unknown, products: ProductCardType[]): LookItem[] {
  if (!Array.isArray(rawLooks)) return []
  const byHandle = new Map(products.map((p) => [p.handle, p]))

  return rawLooks
    .map((rawLook) => {
      if (!rawLook || typeof rawLook !== 'object') return null
      const look = rawLook as Record<string, unknown>
      const image = resolveMediaUrl(look.image)
      const rawSpots = Array.isArray(look.spots) ? look.spots : []
      const spots: LookSpot[] = []

      rawSpots.forEach((rawSpot, idx) => {
        if (!rawSpot || typeof rawSpot !== 'object') return
        const s = rawSpot as Record<string, unknown>
        const handle = typeof s.product_handle === 'string' ? s.product_handle : ''
        const product = (handle ? byHandle.get(handle) : undefined) ?? products[idx]
        if (!product) return
        spots.push({
          x: Math.max(0, Math.min(100, readNumber(s.x, 50))),
          y: Math.max(0, Math.min(100, readNumber(s.y, 50))),
          product,
        })
      })

      if (!image && spots.length === 0) return null
      return { image, spots }
    })
    .filter((item): item is LookItem => item !== null)
}

export function ShopTheLookSection({ section }: { section: HomeSection }) {
  const { t } = useTranslation('home')
  const { locale } = useLocale()
  const addToCart = useAddToCart()
  const { open: openCartDrawer } = useCartDrawer()
  const [lookIndex, setLookIndex] = useState(0)
  const [spotIndex, setSpotIndex] = useState(0)

  const looks = parseLooks(section.settings.looks, section.products ?? [])
  if (looks.length === 0) return null

  const heading = readLocalizedString(section.settings.heading, locale)
  const activeLook = looks[Math.min(lookIndex, looks.length - 1)]
  const spots = activeLook.spots
  const safeSpotIndex = spots.length > 0 ? Math.min(spotIndex, spots.length - 1) : 0
  const activeSpot = spots[safeSpotIndex]

  const handleQuickAdd = (product: ProductCardType) => {
    if (!product.available || addToCart.isPending) return
    addToCart.mutate(
      { product_id: product.id, quantity: 1 },
      {
        onSuccess: () => {
          openCartDrawer()
        },
      },
    )
  }

  const stepSpot = (delta: number) => {
    if (spots.length === 0) return
    setSpotIndex((prev) => (prev + delta + spots.length) % spots.length)
  }

  return (
    <section className="bg-white">
      <div className="section section-full">
        <div className="container">
          <div className="section-stack">
            {heading ? <SectionHeader title={heading} /> : null}

            {looks.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {looks.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setLookIndex(idx)
                      setSpotIndex(0)
                    }}
                    className={
                      idx === lookIndex
                        ? 'button button--sm button--secondary'
                        : 'button button--sm button--subdued'
                    }
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="shop-the-look">
              <div className="relative overflow-hidden rounded">
                <ResponsiveImage
                  src={activeLook.image}
                  alt={heading || activeSpot?.product.title || t('shopTheLook.regionLabel')}
                  sizes="(max-width: 700px) 100vw, min(720px, 50vw)"
                  className="w-full rounded object-cover aspect-square"
                />

                {spots.map((spot, idx) => (
                  <button
                    key={`${spot.product.id}-${idx}`}
                    type="button"
                    aria-current={idx === safeSpotIndex ? 'true' : 'false'}
                    aria-label={t('shopTheLook.selectItem', { index: idx + 1 })}
                    onClick={() => setSpotIndex(idx)}
                    className="shop-the-look__dot"
                    style={{
                      top: `${spot.y}%`,
                      left: `${spot.x}%`,
                    }}
                  />
                ))}
              </div>

              <div className="flex flex-col items-center gap-6">
                {/* Mobile horizontal product list */}
                <div className="min-[700px]:hidden w-full border border-black/12 rounded divide-y divide-black/10">
                  {spots.map((spot, idx) => {
                    const product = spot.product
                    const thumb = product.images[0]
                    const isActive = idx === safeSpotIndex
                    return (
                      <div
                        key={`${product.id}-${idx}`}
                        className={
                          isActive
                            ? 'horizontal-product bg-black/[0.03]'
                            : 'horizontal-product'
                        }
                      >
                        <LocalizedLink
                          to={`/products/${product.handle}`}
                          className="shrink-0 overflow-hidden rounded bg-[#f8f8f8]"
                        >
                          <ResponsiveImage
                            src={resolveMediaUrl(thumb?.url)}
                            alt={thumb?.alt ?? product.title}
                            className="horizontal-product__image rounded"
                          />
                        </LocalizedLink>
                        <div className="min-w-0 flex-1">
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
                        </div>
                        <button
                          type="button"
                          disabled={!product.available || addToCart.isPending}
                          onClick={() => handleQuickAdd(product)}
                          className="button button--sm button--subdued shrink-0"
                        >
                          {product.available ? t('actions.quickAdd') : t('actions.soldOut')}
                        </button>
                      </div>
                    )
                  })}
                </div>

                {/* Desktop spotlight product card + controls */}
                {activeSpot ? (
                  <div className="hidden min-[700px]:flex flex-col items-center gap-6 w-full max-w-[340px]">
                    <ProductCard product={activeSpot.product} className="w-full" />

                    {spots.length > 1 ? (
                      <div className="flex items-center justify-center gap-4">
                        <button
                          type="button"
                          onClick={() => stepSpot(-1)}
                          aria-label={t('actions.previous')}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/15 bg-white text-black transition-colors hover:bg-black hover:text-white"
                        >
                          <Icon name="chevron-left" size={8} flipRtl />
                        </button>

                        <div className="flex items-center gap-2">
                          {spots.map((spot, idx) => (
                            <button
                              key={`${spot.product.id}-${idx}`}
                              type="button"
                              aria-label={t('actions.goToItem', { index: idx + 1 })}
                              aria-current={idx === safeSpotIndex ? 'true' : 'false'}
                              onClick={() => setSpotIndex(idx)}
                              className={
                                idx === safeSpotIndex
                                  ? 'h-2 w-5 rounded-full bg-black transition-all'
                                  : 'h-2 w-2 rounded-full bg-black/25 transition-all'
                              }
                            />
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => stepSpot(1)}
                          aria-label={t('actions.next')}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/15 bg-white text-black transition-colors hover:bg-black hover:text-white"
                        >
                          <Icon name="chevron-right" size={8} flipRtl />
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
